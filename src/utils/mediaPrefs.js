const MUTE_KEY = "vibeflow_media_muted";
const POST_DETAIL_MUTE_KEY = "vibeflow_post_detail_muted";
const listeners = new Set();

export function getPersistedMuted(defaultMuted = true) {
  try {
    const saved = localStorage.getItem(MUTE_KEY);
    return saved === null ? defaultMuted : saved !== "false";
  } catch {
    return defaultMuted;
  }
}

export function getPostDetailMuteChoice() {
  try {
    const saved = localStorage.getItem(POST_DETAIL_MUTE_KEY);
    return saved === null ? null : saved === "true";
  } catch {
    return null;
  }
}

export function setPostDetailMuteChoice(muted) {
  try {
    localStorage.setItem(POST_DETAIL_MUTE_KEY, String(Boolean(muted)));
  } catch {}
}

export function setPersistedMuted(muted) {
  const next = Boolean(muted);
  try {
    localStorage.setItem(MUTE_KEY, String(next));
  } catch {}
  listeners.forEach((fn) => fn(next));
}

export function subscribeMutedPref(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
