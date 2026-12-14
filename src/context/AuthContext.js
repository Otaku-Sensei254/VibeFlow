import { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import api from "../utils/api";
import { connectSocket, disconnectSocket, joinChannel, setStatusChangeCallback } from "../utils/realtime";
import { showToast } from "../utils/toast";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const stored = localStorage.getItem("user");
    return stored ? JSON.parse(stored) : null;
  });
  const userRef = useRef(user);
  userRef.current = user;
  const [loading, setLoading] = useState(true);
  const [notificationCount, setNotificationCount] = useState(0);
  const [chatUnreadCount, setChatUnreadCount] = useState(0);
  const [onlineUsers, setOnlineUsers] = useState({});
  const [connectionStatus, setConnectionStatus] = useState(() => {
    return localStorage.getItem("token") ? "connecting" : "disconnected";
  });
  const [sidebarRefresh, setSidebarRefresh] = useState(0);
  const [showPresence, setShowPresenceState] = useState(() => {
    return localStorage.getItem("vibeflow_show_presence") !== "false";
  });
  const [streak, setStreak] = useState(() => {
    const stored = localStorage.getItem("vibeflow_streak");
    return stored ? JSON.parse(stored) : { current: 0, longest: 0 };
  });

  const setShowPresence = (val) => {
    localStorage.setItem("vibeflow_show_presence", String(val));
    setShowPresenceState(val);
  };

  useEffect(() => {
    if (!user) return;
    const today = new Date().toDateString();
    const lastPing = localStorage.getItem("vibeflow_last_ping");
    const needsPing = lastPing !== today;

    if (needsPing) {
      api.post("/users/ping").then(() => {
        localStorage.setItem("vibeflow_last_ping", today);
      }).catch(() => {});
    }

    api.get("/users/streak").then((res) => {
      if (res.data.data) {
        const s = { current: res.data.data.current_streak || 0, longest: res.data.data.longest_streak || 0 };
        setStreak(s);
        localStorage.setItem("vibeflow_streak", JSON.stringify(s));
        if (needsPing && s.current >= 3) {
          showToast({
            title: "Daily ping",
            message: "Keep your streak alive 🔥",
            duration: 10000,
            action: "streak-ping",
            actionText: "Ping now"
          });
        }
      }
    }).catch(() => {});
  }, [user]);

  const fetchCounts = useCallback(async () => {
    try {
      const [notifRes, chatRes] = await Promise.all([
        api.get("/notifications").catch(() => null),
        api.get("/chat/unread-count").catch(() => null),
      ]);
      if (notifRes?.data?.data?.unread_count !== undefined) {
        setNotificationCount(notifRes.data.data.unread_count);
      }
      if (chatRes?.data?.data?.unread_count !== undefined) {
        setChatUnreadCount(chatRes.data.data.unread_count);
      }
    } catch {}
  }, []);

  const setupRealtime = useCallback(() => {
    setStatusChangeCallback(setConnectionStatus);
    setConnectionStatus("connecting");

    connectSocket(() => {
      joinChannel("relay:user", {
        new_notification: () => {
          setNotificationCount((c) => c + 1);
        },
        update_notifications: () => {
          fetchCounts();
        },
        new_sidebar_message: (payload) => {
          fetchCounts();
          setSidebarRefresh((c) => c + 1);
          if (
            payload?.user &&
            payload?.content &&
            payload.user_id !== userRef.current?.id &&
            !window.location.pathname.startsWith(`/chat/${payload.conversation_uuid}`)
          ) {
            showToast({
              title: payload.user.username,
              message: payload.content,
              link: `/chat/${payload.conversation_uuid}`,
              linkText: "Open chat",
              duration: 8000,
            });
          }
        },
        update_sidebar: () => {
          fetchCounts();
          setSidebarRefresh((c) => c + 1);
        },
        points_awarded: (payload) => {
          if (!payload || !payload.amount) return;
          setUser((prev) => {
            if (!prev) return prev;
            const updated = { ...prev, points: (prev.points || 0) + payload.amount };
            localStorage.setItem("user", JSON.stringify(updated));
            return updated;
          });
          const amount = payload.amount;
          showToast({
            type: "success",
            title: `+${amount} pts`,
            message: `You earned ${amount} point${amount !== 1 ? "s" : ""}!`,
            duration: 4000,
          });
        },
        presence_state: (state) => {
          if (!state) return;
          const ids = {};
          Object.keys(state).forEach((id) => (ids[id] = true));
          setOnlineUsers(ids);
        },
      });
      fetchCounts();
    });
  }, [fetchCounts]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    const initAuth = async () => {
      if (token) {
        try {
          const res = await api.get("/auth/me", { validateStatus: (s) => s < 500 });
          if (res.status !== 200) throw new Error("no session");
          const u = res.data.data.user;
          setUser(u);
          localStorage.setItem("user", JSON.stringify(u));
          setupRealtime();
        } catch (e) {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          setUser(null);
        } finally {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    };
    initAuth();
    // No disconnectSocket cleanup here: this provider lives at the app root,
    // and tearing the socket down on (StrictMode) remount races with
    // setupRealtime and can leave relay:user unjoined. Logout disconnects.
  }, [setupRealtime]);

  const login = async (email, password) => {
    const res = await api.post("/auth/login", { email, password });
    const { token, user: u } = res.data.data;
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(u));
    setUser(u);
    setupRealtime();
    return u;
  };

  const register = async (userData) => {
    const res = await api.post("/auth/register", { user: userData });
    const { token, user: u } = res.data.data;
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(u));
    setUser(u);
    setupRealtime();
    return u;
  };

  const loginWithNeon = useCallback(async (neonToken) => {
    console.log('loginWithNeon token:', neonToken, typeof neonToken);
    let t = neonToken;
    if (t && typeof t === 'object') t = t.token || t.jwt || t.value || JSON.stringify(t);
    if (!t) throw new Error('Google sign-in did not provide an API token.');
    const res = await api.post('/auth/neon', { token: String(t) });
    const { token, user: u } = res.data.data;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(u));
    setUser(u);
    setupRealtime();
    return u;
  }, [setupRealtime]);

  const loginWithGoogle = useCallback(async (credential) => {
    if (!credential) throw new Error('Google sign-in did not provide a credential.');
    const res = await api.post('/auth/google', { credential });
    const { token, user: u } = res.data.data;
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(u));
    setUser(u);
    setupRealtime();
    return u;
  }, [setupRealtime]);

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {}
    try {
      const { signOutNeon } = await import('../utils/neonAuth');
      await signOutNeon();
    } catch {}
    disconnectSocket();
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setUser(null);
    setNotificationCount(0);
    setChatUnreadCount(0);
  };

  const updateUser = (u) => {
    setUser(u);
    localStorage.setItem("user", JSON.stringify(u));
  };

  const pingUser = useCallback(async () => {
    try {
      await api.post("/users/ping");
      localStorage.setItem("vibeflow_last_ping", new Date().toDateString());
    } catch {}
  }, []);

  useEffect(() => {
    if (!user) return;
    const handler = (e) => {
      if (e.detail?.action === "streak-ping") {
        pingUser();
      }
    };
    window.addEventListener("app:toast-action", handler);
    return () => window.removeEventListener("app:toast-action", handler);
  }, [user, pingUser]);

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, updateUser, loginWithNeon, loginWithGoogle, notificationCount, chatUnreadCount, fetchCounts, onlineUsers, connectionStatus, sidebarRefresh, showPresence, setShowPresence, streak, pingUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
