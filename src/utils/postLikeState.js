const postLikeStates = new Map();
const listeners = new Set();
const CACHE_TTL_MS = 5 * 60 * 1000;

function keyFor(userId, postUuid) {
  if (userId == null || !postUuid) return null;
  return `${userId}:${postUuid}`;
}

export function getPostLikeState(userId, postUuid) {
  const key = keyFor(userId, postUuid);
  if (!key) return null;
  const entry = postLikeStates.get(key);
  if (!entry) return null;
  if (Date.now() - entry.updatedAt > CACHE_TTL_MS) {
    postLikeStates.delete(key);
    return null;
  }
  return entry;
}

export function setPostLikeState(userId, postUuid, isLiked, likesCount) {
  const key = keyFor(userId, postUuid);
  if (!key) return;
  const update = {
    userId: String(userId),
    postUuid,
    isLiked: Boolean(isLiked),
    likesCount: Number.isFinite(likesCount) ? likesCount : null,
    updatedAt: Date.now(),
  };
  postLikeStates.set(key, update);
  listeners.forEach((listener) => listener(update));
}

export function subscribePostLikeState(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
