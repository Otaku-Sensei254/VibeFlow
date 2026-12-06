import { createContext, useContext, useState, useCallback, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { joinChannel, onChannel } from "../utils/realtime";

const FollowContext = createContext(null);

export function FollowProvider({ children }) {
  const { user } = useAuth();
  const currentUserId = user?.id;
  const [followedUsers, setFollowedUsers] = useState({});

  const setFollowing = useCallback((userId, following) => {
    setFollowedUsers((prev) => {
      if (following) {
        if (prev[userId]) return prev;
        return { ...prev, [userId]: true };
      }
      if (!prev[userId]) return prev;
      const next = { ...prev };
      delete next[userId];
      return next;
    });
  }, []);

  useEffect(() => {
    // Join relay:user channel (no-op if already joined by AuthContext)
    joinChannel("relay:user", {});

    // Listen for real-time follow events from backend broadcasts
    onChannel("relay:user", "followed_user", (payload) => {
      const { follower_id, following_id } = payload || {};
      if (!currentUserId || follower_id !== currentUserId) return;
      setFollowedUsers((prev) => {
        if (prev[following_id]) return prev;
        return { ...prev, [following_id]: true };
      });
    });

    onChannel("relay:user", "unfollowed_user", (payload) => {
      const { follower_id, following_id } = payload || {};
      if (!currentUserId || follower_id !== currentUserId) return;
      setFollowedUsers((prev) => {
        if (!prev[following_id]) return prev;
        const next = { ...prev };
        delete next[following_id];
        return next;
      });
    });

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUserId]);

  return (
    <FollowContext.Provider value={{ followedUsers, setFollowing }}>
      {children}
    </FollowContext.Provider>
  );
}

export function useFollow() {
  const ctx = useContext(FollowContext);
  if (!ctx) throw new Error("useFollow must be used within FollowProvider");
  return ctx;
}
