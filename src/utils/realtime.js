import { Socket } from "phoenix";
import { transformRelativeUrls } from "./media";

// Determine the correct WebSocket URL based on the environment
const getSocketUrl = () => {
  if (process.env.REACT_APP_WS_URL) {
    return process.env.REACT_APP_WS_URL;
  }
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  if (process.env.NODE_ENV === "development") {
    // Explicitly connect to Phoenix backend port 4000
    // (The dev server proxy for /socket may not work reliably for WebSockets)
    return `${protocol}//localhost:4000/socket`;
  }
  // Default production: assume same-origin (change via REACT_APP_WS_URL)
  return `${protocol}//${window.location.host}/socket`;
};

const SOCKET_URL = getSocketUrl();

let socket = null;
let socketToken = null;
const channels = {}; // topic -> phoenix channel
const joinedTopics = new Set();
// topic -> { event: { handlers: Set<fn> } } — one phoenix binding per topic+event
const handlerRegistry = {};
// Topics/handlers registered before the socket exists; flushed on connect.
const pendingJoins = new Set();
let isSocketReady = false;
let statusChangeCallback = null;

const PHOENIX_STATE_MAP = {
  open: "connected",
  opening: "connecting",
  connecting: "connecting",
  closing: "disconnecting",
  closed: "disconnected",
  error: "disconnected",
};

export function setStatusChangeCallback(cb) {
  statusChangeCallback = cb;
}

function normalizeConnectionState(state) {
  if (!state) return "disconnected";
  return PHOENIX_STATE_MAP[state] || state;
}

function notifyStatus(label = "") {
  if (!statusChangeCallback) return;

  if (!socket) {
    statusChangeCallback("disconnected");
    return;
  }

  const rawState = typeof socket.connectionState === "function"
    ? socket.connectionState()
    : socket.isConnected?.() ? "open" : "closed";

  const state = normalizeConnectionState(rawState);
  statusChangeCallback(state);
}

function ensureBinding(topic, event) {
  const channel = channels[topic];
  if (!channel) return;
  handlerRegistry[topic] = handlerRegistry[topic] || {};
  const entry = handlerRegistry[topic][event];
  if (!entry || entry.bound) return;
  entry.bound = true;
  entry.ref = channel.on(event, (payload) => {
    const transformed = transformRelativeUrls(payload);
    entry.handlers.forEach((handler) => {
      try { handler(transformed); } catch (e) { console.error("realtime handler error", topic, event, e); }
    });
  });
}

function setHandler(topic, event, handler, replace) {
  handlerRegistry[topic] = handlerRegistry[topic] || {};
  if (!handlerRegistry[topic][event]) {
    handlerRegistry[topic][event] = { handlers: new Set() };
  }
  const entry = handlerRegistry[topic][event];
  if (replace) entry.handlers.clear();
  entry.handlers.add(handler);
  if (channels[topic]) ensureBinding(topic, event);
}

function flushPendingJoins() {
  if (!socket) return;
  const topics = [...pendingJoins];
  pendingJoins.clear();
  topics.forEach((topic) => joinChannel(topic, {}));
}

export function connectSocket(onReady) {
  // Get the auth token for Phoenix socket authentication
  const authToken = localStorage.getItem("token");

  // Never reuse a socket authenticated with a different (stale) token:
  // its channels would be subscribed to the previous user's topics.
  if (socket && socketToken !== authToken) {
    disconnectSocket();
  }

  if (socket) {
    if (isSocketReady) {
      flushPendingJoins();
      if (onReady) onReady();
    } else if (onReady) {
      socket.onOpen(() => {
        flushPendingJoins();
        onReady();
      });
    }
    return;
  }

  socketToken = authToken;
  socket = new Socket(SOCKET_URL, {
    params: {
      token: authToken  // Send bearer token for cross-origin WebSocket auth (matches UserSocket.connect/2)
    },
    heartbeatIntervalMs: 15000,
  });

  socket.onOpen(() => {
    isSocketReady = true;
    flushPendingJoins();
    if (onReady) onReady();
    notifyStatus("open");
  });
  socket.onClose(() => {
    isSocketReady = false;
    joinedTopics.clear();
    notifyStatus("close");
  });
  socket.onError(() => {
    isSocketReady = false;
    notifyStatus("error");
  });

  socket.connect();
  notifyStatus("after connect() call");
}

export function disconnectSocket() {
  Object.keys(channels).forEach((t) => {
    try { channels[t].leave(); } catch {}
    delete channels[t];
  });
  joinedTopics.clear();
  pendingJoins.clear();
  Object.keys(handlerRegistry).forEach((t) => { delete handlerRegistry[t]; });
  isSocketReady = false;
  socketToken = null;
  if (socket) {
    try { socket.disconnect(); } catch {}
    socket = null;
  }
  notifyStatus("after disconnect");
}

export function joinChannel(topic, callbacks = {}) {
  if (!socket) {
    // Socket not created yet (e.g. auth still resolving): queue the join
    // instead of silently dropping it, and flush on connect.
    pendingJoins.add(topic);
    Object.entries(callbacks).forEach(([event, handler]) => setHandler(topic, event, handler, true));
    return;
  }

  // If the channel was left (e.g. after a reconnect) but the instance is
  // still cached, recreate it so join() is only ever called once per instance.
  if (channels[topic] && !joinedTopics.has(topic)) {
    try { channels[topic].leave(); } catch {}
    delete channels[topic];
  }
  if (!channels[topic]) {
    channels[topic] = socket.channel(topic);
  }
  const channel = channels[topic];

  Object.entries(callbacks).forEach(([event, handler]) => setHandler(topic, event, handler, true));
  // Flush any onChannel handlers registered before this join
  if (handlerRegistry[topic]) {
    Object.keys(handlerRegistry[topic]).forEach((event) => ensureBinding(topic, event));
  }

  if (!joinedTopics.has(topic)) {
    joinedTopics.add(topic);
    channel.join()
      .receive("ok", () => {})
      .receive("error", (resp) => {
        joinedTopics.delete(topic);
        console.error("channel join error", topic, resp);
      });
  }
}

export function leaveChannel(topic) {
  pendingJoins.delete(topic);
  if (channels[topic] && handlerRegistry[topic]) {
    Object.entries(handlerRegistry[topic]).forEach(([event, entry]) => {
      if (entry.ref) {
        try { channels[topic].off(event, entry.ref); } catch {}
      }
    });
  }
  delete handlerRegistry[topic];
  joinedTopics.delete(topic);
  if (!channels[topic]) return;
  try { channels[topic].leave(); } catch {}
  delete channels[topic];
}

export function pushToChannel(topic, event, payload) {
  if (!channels[topic]) return Promise.resolve();
  return channels[topic].push(event, payload);
}

export function onChannel(topic, event, handler) {
  setHandler(topic, event, handler, false);
  if (channels[topic]) {
    ensureBinding(topic, event);
  } else if (socket) {
    joinChannel(topic, {});
  } else {
    // No socket yet: queue so the handler is bound once connected/joined
    pendingJoins.add(topic);
  }
}

export function offChannel(topic, event) {
  if (handlerRegistry[topic]) {
    if (event) {
      delete handlerRegistry[topic][event];
    } else {
      delete handlerRegistry[topic];
    }
  }
}

export function getSocket() {
  return socket;
}
