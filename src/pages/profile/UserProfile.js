import { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import api, { authApi } from "../../utils/api";
import { useAuth } from "../../context/AuthContext";
import { useFollow } from "../../context/FollowContext";
import { useTheme } from "../../context/ThemeContext";
import {
  FiGrid, FiHeart, FiMessageCircle, FiPlay, FiBookmark, FiX,
  FiCalendar, FiUsers, FiUserCheck, FiCamera, FiSend, FiShield,
  FiLoader, FiMail, FiStar, FiImage, FiEdit2, FiShoppingBag,
  FiLayers, FiLink, FiMusic
} from "react-icons/fi";
import { GiBigWave } from "react-icons/gi";
import { DARK_USERNAME_STYLES } from "../../constants/usernameStyles";
import { showToast } from "../../utils/toast";
import { getMediaUrl } from "../../utils/media";
import { getPostMusic } from "../../utils/music";

function formatDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr.endsWith("Z") ? dateStr : dateStr + "Z");
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short" });
}

function linkifyText(text) {
  if (!text) return text;
  const urlRegex = /(https?:\/\/[^\s<]+|www\.[^\s<]+)/gi;
  const parts = text.split(urlRegex);
  return parts.map((part, i) => {
    if (part.match(urlRegex)) {
      const href = part.startsWith("http") ? part : "https://" + part;
      return (
        <a
          key={i}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-flow-400 hover:text-flow-300 underline underline-offset-2 transition-colors break-all"
        >
          <FiLink size={12} className="shrink-0" />
          <span>{part}</span>
        </a>
      );
    }
    return part;
  });
}

function SocialIcon({ platform }) {
  const cls = "w-4 h-4";
  switch (platform) {
    case "youtube":
      return <svg viewBox="0 0 24 24" fill="currentColor" className={cls}><path d="M23.5 6.2a3.1 3.1 0 0 0-2.2-2.2C19.3 3.5 12 3.5 12 3.5s-7.3 0-9.3.5A3.1 3.1 0 0 0 .5 6.2 32.7 32.7 0 0 0 0 12a32.7 32.7 0 0 0 .5 5.8 3.1 3.1 0 0 0 2.2 2.2c2 .5 9.3.5 9.3.5s7.3 0 9.3-.5a3.1 3.1 0 0 0 2.2-2.2A32.7 32.7 0 0 0 24 12a32.7 32.7 0 0 0-.5-5.8zM9.6 15.5V8.5l6.4 3.5-6.4 3.5z" /></svg>;
    case "instagram":
      return <svg viewBox="0 0 24 24" fill="currentColor" className={cls}><path d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm10 2H7a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm-5 3.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zm5.3-.8a1 1 0 1 1-2 0 1 1 0 0 1 2 0z" /></svg>;
    case "x":
      return <svg viewBox="0 0 24 24" fill="currentColor" className={cls}><path d="M18.9 2H22l-7.2 8.2L23 22h-6.6l-5.2-6.8L4.7 22H1.6l7.7-8.8L1 2h6.7l4.7 6.2L18.9 2zm-1.2 18h1.8L7.2 4H5.3l12.4 16z" /></svg>;
    case "twitch":
      return <svg viewBox="0 0 24 24" fill="currentColor" className={cls}><path d="M4 3h16v10l-4 4h-4l-2 2H8v-2H4V3zm2 2v10h4v2l2-2h4l2-2V5H6zm5 3h2v4h-2V8zm4 0h2v4h-2V8z" /></svg>;
    case "tiktok":
      return <svg viewBox="0 0 24 24" fill="currentColor" className={cls}><path d="M15 3c.5 2.1 2.1 3.7 4.2 4.1V10a7.1 7.1 0 0 1-4.2-1.5v7.1a5.6 5.6 0 1 1-5.6-5.6c.4 0 .8 0 1.1.1v2.9a2.6 2.6 0 1 0 2.5 2.6V3h2z" /></svg>;
    case "discord":
      return <svg viewBox="0 0 24 24" fill="currentColor" className={cls}><path d="M20 5.3A16 16 0 0 0 15.9 4l-.2.5a14 14 0 0 1 3.5 1.3 13 13 0 0 0-9.4 0A14 14 0 0 1 13.3 4l-.2-.5A16 16 0 0 0 4 5.3a16.9 16.9 0 0 0-2 11.3 16 16 0 0 0 4.9 2.5l1-1.6a10.6 10.6 0 0 1-2.2-1.1c.2.1.4.3.6.4a12.1 12.1 0 0 0 11.4 0l.6-.4c-.7.4-1.4.8-2.2 1.1l1 1.6a16 16 0 0 0 4.9-2.5A16.9 16.9 0 0 0 20 5.3zM9.4 14.3c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2zm5.2 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2z" /></svg>;
    default:
      return <span className="text-xs font-bold uppercase">{platform?.charAt(0) || "?"}</span>;
  }
}

const SOCIAL_PLATFORM_BADGE = {
  youtube: "text-red-400 group-hover:border-red-500/40",
  instagram: "text-pink-400 group-hover:border-pink-500/40",
  x: "text-zinc-200 group-hover:border-zinc-400/40",
  twitch: "text-purple-400 group-hover:border-purple-500/40",
  tiktok: "text-rose-400 group-hover:border-rose-500/40",
  discord: "text-indigo-400 group-hover:border-indigo-500/40",
  default: "text-flow-400 group-hover:border-flow-400/40",
};

function PostGridCard({ post, isSaved = false, isCurrent = false }) {
  const firstMedia = post.media_files?.[0];
  const mediaUrl = firstMedia?.url ? getMediaUrl(firstMedia.url) : "";
  const isVideo =
    isCurrent ||
    firstMedia?.type === "video" ||
    Boolean(mediaUrl.match(/\.(mp4|mov|webm|m4v)$/i));
  const mediaCount = post.media_files?.length || 0;

  return (
    <Link
      to={isCurrent ? `/currents/${post.uuid}` : `/posts/${post.uuid}`}
      aria-label={post.title || post.content || "View post"}
      className="group relative block mb-2.5 sm:mb-3.5 break-inside-avoid overflow-hidden rounded-xl sm:rounded-2xl bg-white dark:bg-[#0B0B0F] border border-zinc-200/80 dark:border-white/[0.08] shadow-sm dark:shadow-md dark:shadow-black/40 hover:border-tide-400/70 dark:hover:border-flow-400/50 hover:shadow-lg dark:hover:shadow-cyan-950/40 transition-all duration-300"
    >
      {isSaved && (
        <div className="absolute top-2.5 left-2.5 z-20 w-7 h-7 rounded-full bg-black/60 backdrop-blur-md border border-tide-400/40 flex items-center justify-center shadow-lg">
          <FiBookmark size={12} className="text-flow-300" />
        </div>
      )}
      {getPostMusic(post) && (
        <div className="absolute bottom-2.5 left-2.5 z-20 w-7 h-7 rounded-full bg-black/60 backdrop-blur-md border border-white/15 flex items-center justify-center shadow-lg" title={getPostMusic(post).title}>
          <FiMusic size={12} className="text-white" />
        </div>
      )}

      {mediaUrl ? (
        <div className="relative overflow-hidden bg-zinc-100 dark:bg-[#0B0B0F]">
          {isVideo ? (
            <>
              <video
                src={mediaUrl}
                muted
                playsInline
                preload="metadata"
                className="w-full h-auto block object-cover group-hover:scale-[1.03] transition-transform duration-500"
              />
              <div className="absolute top-2.5 right-2.5 z-10 w-7 h-7 rounded-full bg-black/65 backdrop-blur-md border border-white/15 flex items-center justify-center shadow-lg">
                <FiPlay size={12} className="text-white ml-0.5" />
              </div>
            </>
          ) : (
            <img
              src={mediaUrl}
              alt=""
              loading="lazy"
              className="w-full h-auto block object-cover group-hover:scale-[1.03] transition-transform duration-500"
            />
          )}

          {mediaCount > 1 && (
            <div className="absolute bottom-2.5 right-2.5 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-[10px] font-semibold text-zinc-100">
              <FiLayers size={10} />
              {mediaCount}
            </div>
          )}
        </div>
      ) : (
        <div className="relative min-h-[150px] sm:min-h-[175px] p-4 sm:p-5 flex items-center justify-center bg-gradient-to-br from-slate-50 via-white to-cyan-50/70 dark:from-[#0f1620] dark:via-[#0B0B0F] dark:to-[#170f21]">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(6,182,212,0.12),transparent_55%)] pointer-events-none" />
          <p className="relative z-10 text-xs sm:text-sm font-medium text-zinc-700 dark:text-zinc-200/90 line-clamp-5 leading-relaxed text-center">
            {post.content || post.title || "Post"}
          </p>
        </div>
      )}

      {/* Subtle hover-only desktop overlay */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 hidden sm:flex items-end justify-center pb-3.5 gap-5">
        <span className="flex items-center gap-1.5 text-white text-xs font-semibold drop-shadow">
          <FiHeart size={14} className="text-flow-300" /> {post.likes_count || 0}
        </span>
        <span className="flex items-center gap-1.5 text-white text-xs font-semibold drop-shadow">
          <FiMessageCircle size={14} className="text-zinc-200" /> {post.comments_count || 0}
        </span>
      </div>
    </Link>
  );
}

export default function UserProfile() {
  const { username } = useParams();
  const { user: currentUser, onlineUsers, showPresence } = useAuth();
  const isOwnProfile = currentUser?.username?.toLowerCase() === username?.toLowerCase();
  const { followedUsers, setFollowing: setFollowState } = useFollow();
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [currents, setCurrents] = useState([]);
  const [savedPosts, setSavedPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("posts");
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  const [socialPlatform, setSocialPlatform] = useState("youtube");
  const [socialUsername, setSocialUsername] = useState("");
  const [pendingVerification, setPendingVerification] = useState(false);
  const [socialAccounts, setSocialAccounts] = useState([]);
  const [hasWaves, setHasWaves] = useState(false);
  const [showFollowersModal, setShowFollowersModal] = useState(false);
  const [showFollowingModal, setShowFollowingModal] = useState(false);
  const [followers, setFollowers] = useState([]);
  const [following, setFollowing] = useState([]);
  const [messaging, setMessaging] = useState(false);
  const [resendingConfirmation, setResendingConfirmation] = useState(false);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [scrollY, setScrollY] = useState(0);

  const navigate = useNavigate();

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/users/${username}`);
      setProfile(res.data.data);
      setSocialAccounts(res.data.data.user.social_accounts || []);
      setPosts(res.data.data.posts || []);
      setCurrents(res.data.data.currents || []);
      if (isOwnProfile) {
        const [saved, ver] = await Promise.all([
          api.get("/users/saved-posts"),
          api.get("/users/verification-status"),
        ]);
        setSavedPosts(saved.data.data.posts || []);
        setPendingVerification(ver.data.data.pending);
      } else {
        setSavedPosts([]);
      }
      const wavesRes = await api.get(`/waves/${username}`);
      setHasWaves((wavesRes.data.data?.waves || []).length > 0);
    } catch {}
    setLoading(false);
  }, [username, isOwnProfile]);

  useEffect(() => {
    setActiveTab("posts");
    loadProfile();
  }, [loadProfile]);

  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        setScrollY(window.scrollY || 0);
        rafId = 0;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    if (!showAvatarModal) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setShowAvatarModal(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showAvatarModal]);

  const currentUuidSet = useMemo(
    () => new Set(currents.map((c) => c.uuid)),
    [currents]
  );

  const mediaPosts = useMemo(() => {
    const combined = [...posts, ...currents].filter(
      (item) => Array.isArray(item.media_files) && item.media_files.length > 0
    );
    const seen = new Set();
    return combined
      .filter((item) => {
        if (seen.has(item.uuid)) return false;
        seen.add(item.uuid);
        return true;
      })
      .sort((a, b) => new Date(b.inserted_at || 0) - new Date(a.inserted_at || 0));
  }, [posts, currents]);

  const loadFollowModal = async (type) => {
    try {
      const res = await api.get(`/users/${username}/${type}`);
      if (type === "followers") {
        setFollowers(res.data.data.users || []);
        setShowFollowersModal(true);
      } else {
        setFollowing(res.data.data.users || []);
        setShowFollowingModal(true);
      }
    } catch {}
  };

  const openVerificationModal = async () => {
    setShowVerificationModal(true);
    try {
      const res = await api.get("/users/social-accounts");
      setSocialAccounts(res.data.data?.accounts || []);
    } catch {}
  };

  const handleResendConfirmation = async (email) => {
    if (!email) return;
    setResendingConfirmation(true);
    try {
      await authApi.resendConfirmation(email);
      showToast({
        type: "success",
        title: "Email Sent!",
        message: "Confirmation email sent! Check your inbox.",
      });
    } catch {
      showToast({
        type: "error",
        title: "Failed",
        message: "Could not send confirmation email. Please try again.",
      });
    }
    setResendingConfirmation(false);
  };

  const profileUserId = profile?.user?.id;
  const profileIsFollowing = profileUserId
    ? followedUsers[profileUserId] !== undefined
      ? followedUsers[profileUserId]
      : profile?.is_following || false
    : false;

  const handleFollow = async () => {
    if (!currentUser) {
      showToast({
        type: "error",
        title: "Login Required",
        message: `You need to be logged in to follow @${username}`,
      });
      navigate("/login");
      return;
    }
    if (!profileUserId) return;

    const nextFollowing = !profileIsFollowing;
    const applyState = (following) => {
      setFollowState(profileUserId, following);
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              is_following: following,
              user: {
                ...prev.user,
                followers_count: Math.max(
                  0,
                  (prev.user?.followers_count || 0) + (following ? 1 : -1)
                ),
              },
            }
          : prev
      );
    };

    applyState(nextFollowing);
    try {
      if (nextFollowing) {
        await api.post(`/users/${username}/follow`);
      } else {
        await api.delete(`/users/${username}/follow`);
      }
    } catch {
      applyState(!nextFollowing);
    }
  };

  const handleMessage = async () => {
    setMessaging(true);
    try {
      const res = await api.post(`/chat/start/${username}`);
      const conv = res.data?.data?.conversation;
      if (conv?.uuid) {
        navigate(`/chat/${conv.uuid}`);
      }
    } catch {
      showToast({ type: "error", title: "Error", message: "Could not start conversation" });
    }
    setMessaging(false);
  };

  if (loading) {
    return (
      <div className="min-h-[calc(100dvh-3.5rem)] bg-slate-50 dark:bg-[#070709] flex items-center justify-center py-24">
        <div className="relative w-11 h-11">
          <div className="absolute inset-0 rounded-full border-[3px] border-tide-500/20 dark:border-flow-500/20" />
          <div className="absolute inset-0 rounded-full border-[3px] border-tide-500 dark:border-flow-400 border-t-transparent animate-spin" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-[calc(100dvh-3.5rem)] bg-slate-50 dark:bg-[#070709] text-zinc-900 dark:text-zinc-100 flex flex-col items-center justify-center text-center px-4 py-24">
        <div className="w-16 h-16 rounded-2xl bg-zinc-200/70 dark:bg-white/[0.06] border border-zinc-300/70 dark:border-white/10 flex items-center justify-center mb-4">
          <FiUsers size={26} className="text-zinc-500 dark:text-zinc-400" />
        </div>
        <h2 className="text-xl font-bold text-zinc-900 dark:text-white">User not found</h2>
        <p className="text-zinc-500 dark:text-zinc-400 text-sm mt-1">
          The profile @{username} doesn&apos;t exist or may have changed.
        </p>
      </div>
    );
  }

  const u = profile.user;
  const isOwn = isOwnProfile;
  // Hero foreground sits over a dark cinematic overlay on the avatar in both light & dark modes
  const currentStyle = u.glow
    ? DARK_USERNAME_STYLES[u.username_style || "neon-green"] || DARK_USERNAME_STYLES["none"]
    : DARK_USERNAME_STYLES["none"];

  const avatarBgUrl = u.avatar_url ? getMediaUrl(u.avatar_url) : "";
  const scrollProgress = Math.min(1, scrollY / 220);
  const isCollapsed = scrollY > 180;
  const isAdmin = currentUser?.roles?.some((r) => r.name === "admin");
  const isModerator = currentUser?.roles?.some((r) => r.name === "moderator");
  const isSalesExec = currentUser?.roles?.some((r) => r.name === "sales_executive");
  const backendOrigin =
    process.env.REACT_APP_API_URL?.replace("/api/v1", "") || "http://localhost:4000";

  const tabs = [
    { key: "posts", icon: FiGrid, label: "Posts", count: posts.length },
    { key: "currents", icon: GiBigWave, label: "Currents", count: currents.length },
    ...(isOwn ? [{ key: "saved", icon: FiBookmark, label: "Saved", count: savedPosts.length }] : []),
    { key: "media", icon: FiImage, label: "Media", count: mediaPosts.length },
  ];

  const activeItems =
    activeTab === "posts"
      ? posts
      : activeTab === "currents"
      ? currents
      : activeTab === "saved"
      ? savedPosts
      : mediaPosts;

  const bottomEdgeColor = isDark ? "#070709" : "rgba(7,7,9,0.92)";

  return (
    <div className="min-h-[calc(100dvh-3.5rem)] bg-slate-50 dark:bg-[#070709] text-zinc-900 dark:text-zinc-100 pb-8 overflow-x-clip">
      {/* Immersive Hero with Avatar as Full Background */}
      <section className="relative w-full overflow-hidden border-b border-zinc-200 dark:border-white/[0.08] bg-[#070709]">
        {/* Background Layer: User's Actual Avatar or Moody Fallback */}
        <div
          aria-hidden="true"
          className="absolute inset-0 transition-transform duration-200 ease-out will-change-transform"
          style={
            avatarBgUrl
              ? {
                  backgroundImage: `
                    linear-gradient(90deg, rgba(7,7,9,0.90) 0%, rgba(7,7,9,0.65) 48%, rgba(7,7,9,0.24) 100%),
                    linear-gradient(0deg, ${bottomEdgeColor} 0%, rgba(7,7,9,0.68) 34%, rgba(7,7,9,0.16) 72%, rgba(7,7,9,0.42) 100%),
                    url("${avatarBgUrl}")
                  `,
                  backgroundSize: "cover",
                  backgroundPosition: "center 22%",
                  transform: `scale(${1 + scrollProgress * 0.045})`,
                }
              : {
                  backgroundImage:
                    "radial-gradient(ellipse at 78% 24%, rgba(6,182,212,0.24), transparent 55%), radial-gradient(ellipse at 18% 82%, rgba(168,85,247,0.2), transparent 52%), linear-gradient(180deg, #0B0B0F 0%, #070709 100%)",
                }
          }
        />

        {/* Subtle atmospheric vignette & ambient glow */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_82%_18%,rgba(34,211,238,0.12),transparent_42%)]"
        />

        {!avatarBgUrl && (
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute right-6 sm:right-14 top-1/2 -translate-y-1/2 text-[9rem] sm:text-[14rem] font-black tracking-tighter text-white/[0.05]"
          >
            {u.username?.charAt(0).toUpperCase() || "V"}
          </div>
        )}

        {/* Foreground Content Layered Directly Over Avatar Background */}
        <div
          className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-28 pb-7 sm:pb-10 transition-opacity duration-150"
          style={{
            opacity: Math.max(0.35, 1 - scrollProgress * 0.55),
            transform: `translateY(${-scrollProgress * 12}px)`,
          }}
        >
          {/* Meta Badges Row: Join Date, Roles, Presence, Active Wave */}
          <div className="flex flex-wrap items-center gap-2 mb-3.5">
            {u.inserted_at && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-black/45 backdrop-blur-md border border-white/10 text-zinc-200">
                <FiCalendar size={11} className="text-flow-400" />
                Joined {formatDate(u.inserted_at)}
              </span>
            )}

            {u.roles?.map((r, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-purple-500/20 backdrop-blur-md border border-purple-400/30 text-purple-200"
              >
                <FiShield size={10} />
                {r.name.replace(/_/g, " ")}
              </span>
            ))}

            {u.id !== currentUser?.id && showPresence && (
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold backdrop-blur-md border ${
                  onlineUsers[String(u.id)]
                    ? "bg-emerald-500/15 border-emerald-400/30 text-emerald-300"
                    : "bg-black/40 border-white/10 text-zinc-400"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    onlineUsers[String(u.id)] ? "bg-emerald-400 animate-pulse" : "bg-zinc-500"
                  }`}
                />
                {onlineUsers[String(u.id)] ? "Online" : "Offline"}
              </span>
            )}

            {hasWaves && (
              <Link
                to={`/waves/view/${u.username}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-flow-500/20 hover:bg-flow-500/30 backdrop-blur-md border border-flow-400/40 text-flow-200 transition-colors"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-flow-400 animate-ping" />
                Active Wave
              </Link>
            )}
          </div>

          {/* Identity Block with Circular Avatar + Edit Profile on Username Line */}
          <div className="max-w-3xl">
            <div className="flex items-center gap-3.5 sm:gap-5">
              {/* Clickable Circular Avatar (with Wave ring when user has active waves) */}
              <button
                type="button"
                onClick={() => setShowAvatarModal(true)}
                aria-label={`View ${u.username}'s profile photo`}
                className="relative shrink-0 group focus:outline-none"
              >
                <div
                  className={`w-16 h-16 sm:w-20 sm:h-20 rounded-full p-[3px] transition-transform duration-300 group-hover:scale-105 ${
                    hasWaves
                      ? "bg-gradient-to-tr from-flow-400 via-tide-400 to-fuchsia-500 shadow-[0_0_22px_rgba(34,211,238,0.6)]"
                      : "bg-white/25"
                  }`}
                >
                  <div className="w-full h-full rounded-full overflow-hidden bg-zinc-900 ring-2 ring-[#070709]">
                    {avatarBgUrl ? (
                      <img
                        src={avatarBgUrl}
                        alt={u.username}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-tide-700 to-flow-800 flex items-center justify-center text-white font-bold text-xl sm:text-2xl">
                        {u.username?.charAt(0).toUpperCase() || "?"}
                      </div>
                    )}
                  </div>
                </div>
                {hasWaves && (
                  <span
                    title="Posted a Wave"
                    className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-gradient-to-br from-flow-400 to-purple-500 flex items-center justify-center ring-2 ring-[#070709] shadow-lg shadow-flow-500/40"
                  >
                    <GiBigWave size={12} className="text-white" />
                  </span>
                )}
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                  <h1
                    className="text-2xl sm:text-5xl font-extrabold tracking-tight text-white drop-shadow-[0_4px_20px_rgba(0,0,0,0.85)]"
                    style={currentStyle}
                  >
                    {u.username}
                  </h1>
                  {u.is_verified && (
                    <img
                      src="/images/vibeflow_verified2.png"
                      alt="Verified"
                      className="h-6 w-6 sm:h-8 sm:w-8 drop-shadow-[0_2px_10px_rgba(34,211,238,0.45)] shrink-0"
                    />
                  )}
                  {isOwn && (
                    <Link
                      to="/settings"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/15 text-white text-xs font-semibold transition-all"
                    >
                      <FiEdit2 size={13} />
                      Edit Profile
                    </Link>
                  )}
                </div>

                <p className="mt-1 text-sm sm:text-base font-medium text-flow-300/90 tracking-wide">
                  @{u.username}
                </p>
              </div>
            </div>

            {/* Bio / Website Links */}
            {u.bio ? (
              <p className="mt-3.5 text-sm sm:text-[15px] text-zinc-200/95 leading-relaxed whitespace-pre-line drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]">
                {linkifyText(u.bio)}
              </p>
            ) : isOwn ? (
              <div className="mt-3.5 inline-flex items-center gap-3 px-3.5 py-2 rounded-xl bg-black/45 backdrop-blur-md border border-white/10">
                <FiCamera size={14} className="text-amber-300 shrink-0" />
                <span className="text-xs sm:text-sm text-zinc-300">No bio yet</span>
                <Link
                  to="/settings"
                  className="text-xs font-semibold text-flow-400 hover:text-flow-300 transition-colors"
                >
                  Add one →
                </Link>
              </div>
            ) : null}

            {u.website && (
              <a
                href={u.website.startsWith("http") ? u.website : `https://${u.website}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2.5 inline-flex items-center gap-1.5 text-xs sm:text-sm text-flow-400 hover:text-flow-300 underline underline-offset-2 transition-colors"
              >
                <FiLink size={13} />
                {u.website.replace(/^https?:\/\//, "")}
              </a>
            )}
          </div>

          {/* Social Accounts */}
          {socialAccounts.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {socialAccounts.map((sa) => {
                const badgeColor = SOCIAL_PLATFORM_BADGE[sa.platform] || SOCIAL_PLATFORM_BADGE.default;
                return (
                  <a
                    key={sa.id}
                    href={sa.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`group inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/45 hover:bg-white/10 backdrop-blur-md border border-white/10 transition-all ${badgeColor}`}
                  >
                    <SocialIcon platform={sa.platform} />
                    <span className="text-xs font-medium text-zinc-200 group-hover:text-white max-w-[110px] truncate">
                      {sa.username}
                    </span>
                  </a>
                );
              })}
            </div>
          )}

          {/* Email Confirmation Prompt (Owner Only, Unconfirmed) */}
          {isOwn && !u.confirmed_at && u.email && (
            <div className="mt-4 max-w-xl p-3.5 rounded-2xl bg-black/55 backdrop-blur-md border border-flow-500/30 flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-flow-500/20 flex items-center justify-center shrink-0 mt-0.5">
                <FiMail size={14} className="text-flow-300" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-white font-semibold">Confirm your email</p>
                <p className="text-xs text-zinc-300 mt-0.5">
                  Get VibeFlow updates and announcements in your inbox
                </p>
                <button
                  type="button"
                  onClick={() => handleResendConfirmation(u.email)}
                  disabled={resendingConfirmation}
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-flow-500 hover:bg-flow-400 text-zinc-950 text-xs font-bold rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {resendingConfirmation ? (
                    <>
                      <FiLoader size={13} className="animate-spin" />
                      Sending...
                    </>
                  ) : (
                    "Resend Confirmation Email"
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Stats + Action Buttons Row */}
          <div className="mt-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            {/* Statistics */}
            <div className="flex flex-col gap-2.5">
              {/* Followers | Following (borderless with people icons) */}
              <div className="flex flex-wrap items-center gap-2.5 text-sm">
                <button
                  type="button"
                  onClick={() => loadFollowModal("followers")}
                  className="inline-flex items-center gap-1.5 text-zinc-200 hover:text-white transition-colors"
                >
                  <FiUsers size={15} className="text-flow-400 shrink-0" />
                  <span className="font-bold text-white tabular-nums">
                    {(u.followers_count || 0).toLocaleString()}
                  </span>
                  <span className="text-zinc-300">Followers</span>
                </button>

                <span className="text-white/30 select-none" aria-hidden="true">
                  |
                </span>

                <button
                  type="button"
                  onClick={() => loadFollowModal("following")}
                  className="inline-flex items-center gap-1.5 text-zinc-200 hover:text-white transition-colors"
                >
                  <FiUserCheck size={15} className="text-flow-400 shrink-0" />
                  <span className="font-bold text-white tabular-nums">
                    {(u.following_count || 0).toLocaleString()}
                  </span>
                  <span className="text-zinc-300">Following</span>
                </button>
              </div>

              {/* Posts and Points on the same line */}
              <div className="flex items-center gap-2.5 flex-nowrap">
                <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-black/45 backdrop-blur-md border border-white/10 whitespace-nowrap">
                  <span className="text-sm sm:text-base font-bold text-white tabular-nums">
                    {posts.length.toLocaleString()}
                  </span>
                  <span className="text-xs text-zinc-300">Posts</span>
                </div>

                {isOwn && (
                  <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/20 to-yellow-500/15 backdrop-blur-md border border-amber-400/35 shadow-lg shadow-amber-950/30 whitespace-nowrap">
                    <FiStar size={13} className="text-amber-300 fill-amber-300 shrink-0" />
                    <span className="text-sm sm:text-base font-bold text-amber-200 tabular-nums">
                      {(u.points || 0).toLocaleString()}
                    </span>
                    <span className="text-xs font-medium text-amber-300/90">pts</span>
                  </div>
                )}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              {isOwn ? (
                <>
                  <Link
                    to="/wave-store"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-flow-500 to-tide-500 hover:from-flow-400 hover:to-tide-400 text-zinc-950 text-xs sm:text-sm font-bold shadow-lg shadow-cyan-500/25 hover:-translate-y-0.5 active:scale-[0.98] transition-all"
                  >
                    <FiShoppingBag size={15} />
                    Wave Store
                  </Link>

                  <Link
                    to={`/users/${u.username}/creator-hub`}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-fuchsia-600 to-pink-500 hover:brightness-110 text-white text-xs sm:text-sm font-semibold shadow-lg shadow-fuchsia-600/25 hover:-translate-y-0.5 active:scale-[0.98] transition-all"
                  >
                    <FiLayers size={15} />
                    Creators Hub
                  </Link>

                  {!u.is_verified &&
                    (pendingVerification ? (
                      <span className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black/40 backdrop-blur-md border border-white/10 text-zinc-400 text-xs sm:text-sm font-semibold cursor-not-allowed">
                        <FiLoader size={14} className="animate-spin" />
                        Pending
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={openVerificationModal}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black/45 hover:bg-white/10 backdrop-blur-md border border-flow-400/35 text-flow-300 text-xs sm:text-sm font-semibold hover:-translate-y-0.5 active:scale-[0.98] transition-all"
                      >
                        <FiShield size={14} />
                        Get Verified
                      </button>
                    ))}

                  {isAdmin && (
                    <Link
                      to="/admin/dashboard"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black/45 hover:bg-black/65 backdrop-blur-md border border-white/15 text-zinc-100 text-xs sm:text-sm font-semibold hover:-translate-y-0.5 active:scale-[0.98] transition-all"
                    >
                      <FiShield size={14} className="text-flow-400" />
                      Admin Dashboard
                    </Link>
                  )}

                  {isModerator && (
                    <a
                      href={`${backendOrigin}/moderator/dashboard`}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black/45 hover:bg-black/65 backdrop-blur-md border border-white/15 text-zinc-100 text-xs sm:text-sm font-semibold transition-all"
                    >
                      <FiShield size={14} className="text-blue-400" />
                      Mod Dashboard
                    </a>
                  )}

                  {isSalesExec && (
                    <a
                      href={`${backendOrigin}/sales-executive/dashboard`}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black/45 hover:bg-black/65 backdrop-blur-md border border-white/15 text-zinc-100 text-xs sm:text-sm font-semibold transition-all"
                    >
                      <FiShield size={14} className="text-emerald-400" />
                      Sales Dashboard
                    </a>
                  )}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handleFollow}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                      profileIsFollowing
                        ? "bg-white/10 hover:bg-rose-500/20 backdrop-blur-md border border-white/15 hover:border-rose-400/40 text-white hover:text-rose-200"
                        : "bg-gradient-to-r from-flow-500 to-tide-500 hover:from-flow-400 hover:to-tide-400 text-zinc-950 font-bold shadow-lg shadow-cyan-500/25 hover:-translate-y-0.5 active:scale-[0.98]"
                    }`}
                  >
                    <FiUserCheck size={15} />
                    {profileIsFollowing ? "Following" : "Follow"}
                  </button>

                  {currentUser && (
                    <button
                      type="button"
                      onClick={handleMessage}
                      disabled={messaging}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/15 text-white text-xs sm:text-sm font-semibold transition-all disabled:opacity-50"
                    >
                      {messaging ? (
                        <FiLoader size={14} className="animate-spin" />
                      ) : (
                        <FiSend size={14} />
                      )}
                      {messaging ? "Opening..." : "Message"}
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Sticky Profile Navigation Tabs */}
      <div className="sticky top-14 z-30 bg-white/85 dark:bg-[#070709]/85 backdrop-blur-xl border-b border-zinc-200/80 dark:border-white/[0.08]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div
            className="flex items-center gap-1 overflow-x-auto scrollbar-hide -mx-1 px-1"
            role="tablist"
            aria-label="Profile sections"
          >
            {tabs.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.key)}
                  className={`relative shrink-0 inline-flex items-center gap-2 px-4 sm:px-5 py-3.5 text-xs sm:text-sm font-semibold transition-colors ${
                    active
                      ? "text-zinc-950 dark:text-white"
                      : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                  }`}
                >
                  <tab.icon
                    size={15}
                    className={active ? "text-tide-600 dark:text-flow-400" : ""}
                  />
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                      active
                        ? "bg-flow-500/15 text-tide-700 dark:bg-flow-500/20 dark:text-flow-300"
                        : "bg-zinc-100 text-zinc-500 dark:bg-white/[0.06] dark:text-zinc-400"
                    }`}
                  >
                    {tab.count}
                  </span>
                  {active && (
                    <span className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-gradient-to-r from-flow-500 to-tide-500 dark:from-flow-400 dark:to-tide-400 shadow-[0_0_12px_rgba(6,182,212,0.7)]" />
                  )}
                </button>
              );
            })}
          </div>

          {isCollapsed && (
            <div className="hidden sm:flex items-center gap-2 shrink-0 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              <span className="truncate max-w-[140px]">@{u.username}</span>
              {u.is_verified && (
                <img
                  src="/images/vibeflow_verified2.png"
                  alt="Verified"
                  className="h-4 w-4 shrink-0"
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Thumbnail-Only Gallery Content */}
      <div className="max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pt-5 sm:pt-7">
        {activeItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-200 dark:border-white/10 bg-white/80 dark:bg-[#0B0B0F]/70 py-16 sm:py-20 px-4 flex flex-col items-center justify-center text-center">
            <div className="w-14 h-14 rounded-2xl bg-zinc-100 dark:bg-white/[0.05] border border-zinc-200 dark:border-white/10 flex items-center justify-center mb-4">
              {activeTab === "currents" ? (
                <GiBigWave size={24} className="text-tide-600 dark:text-flow-400/80" />
              ) : activeTab === "saved" ? (
                <FiBookmark size={22} className="text-tide-600 dark:text-flow-400/80" />
              ) : activeTab === "media" ? (
                <FiImage size={22} className="text-tide-600 dark:text-flow-400/80" />
              ) : (
                <FiCamera size={22} className="text-tide-600 dark:text-flow-400/80" />
              )}
            </div>
            <h3 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-white">
              {activeTab === "posts"
                ? "No Posts Yet"
                : activeTab === "currents"
                ? "No Currents Yet"
                : activeTab === "saved"
                ? "No Saved Posts"
                : "No Media Yet"}
            </h3>
            <p className="text-zinc-500 dark:text-zinc-400 text-xs sm:text-sm mt-1 max-w-sm">
              {activeTab === "posts"
                ? "Visual posts and moments shared here will appear in this gallery."
                : activeTab === "currents"
                ? "Short videos posted as Currents will appear here."
                : activeTab === "saved"
                ? "Posts you bookmark are kept privately here."
                : "Photos and videos from posts and Currents will appear here."}
            </p>
          </div>
        ) : (
          <div className="columns-2 md:columns-3 lg:columns-4 gap-2.5 sm:gap-3.5">
            {activeItems.map((item) => (
              <PostGridCard
                key={item.uuid}
                post={item}
                isSaved={activeTab === "saved"}
                isCurrent={
                  activeTab === "currents" ||
                  item.content_type === "current" ||
                  currentUuidSet.has(item.uuid)
                }
              />
            ))}
          </div>
        )}
      </div>

      {/* Verification Modal */}
      {showVerificationModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 py-10 text-center">
            <div
              className="fixed inset-0 bg-black/60 dark:bg-black/75 backdrop-blur-sm"
              onClick={() => setShowVerificationModal(false)}
            />
            <div className="relative inline-block align-middle text-left w-full max-w-3xl">
              <div className="rounded-3xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#0B0B0F] shadow-2xl dark:shadow-cyan-950/30 overflow-hidden">
                <div className="absolute inset-0 opacity-30 pointer-events-none">
                  <div className="absolute -top-32 -left-32 h-72 w-72 rounded-full bg-flow-500/20 blur-3xl" />
                  <div className="absolute -bottom-40 -right-32 h-80 w-80 rounded-full bg-purple-500/20 blur-3xl" />
                </div>
                <div className="relative px-6 sm:px-8 py-7">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h3 className="text-xs tracking-[0.28em] text-tide-600 dark:text-flow-300 font-semibold uppercase">
                        Verification Request
                      </h3>
                      <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
                        Link your social accounts and submit for verification.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowVerificationModal(false)}
                      className="text-zinc-400 hover:text-zinc-700 dark:hover:text-white transition-colors"
                      aria-label="Close verification modal"
                    >
                      <FiX className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="mt-7 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="text-xs font-semibold text-tide-600 dark:text-flow-300 tracking-wider uppercase">
                        Add Social Account
                      </h4>
                      <div className="mt-3 grid grid-cols-3 gap-2.5">
                        {["youtube", "instagram", "x", "twitch", "tiktok", "discord"].map((p) => (
                          <button
                            key={p}
                            type="button"
                            onClick={() => setSocialPlatform(p)}
                            className={`h-16 rounded-xl border text-xs font-semibold uppercase tracking-wide transition-all ${
                              socialPlatform === p
                                ? "border-flow-500 bg-flow-500/10 text-tide-700 dark:border-flow-400/80 dark:bg-flow-500/15 dark:text-flow-200 shadow-[0_0_18px_-6px_rgba(34,211,238,0.6)]"
                                : "border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.03] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 hover:border-zinc-300 dark:hover:border-white/20"
                            }`}
                          >
                            <span className="flex flex-col items-center justify-center gap-1">
                              <span
                                className={`w-4 h-4 flex items-center justify-center ${
                                  socialPlatform === p
                                    ? "text-tide-600 dark:text-flow-300"
                                    : "text-zinc-400"
                                }`}
                              >
                                <SocialIcon platform={p} />
                              </span>
                              <span className="block text-[10px]">{p.toUpperCase()}</span>
                            </span>
                          </button>
                        ))}
                      </div>
                      <div className="mt-5">
                        <label className="block text-xs font-semibold text-zinc-500 dark:text-zinc-400 tracking-wider uppercase mb-2">
                          Username
                        </label>
                        <div className="flex items-center rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-black/50 overflow-hidden">
                          <span className="px-3 py-2.5 text-xs text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-white/[0.04] border-r border-zinc-200 dark:border-white/10">
                            @{socialPlatform}/
                          </span>
                          <input
                            type="text"
                            value={socialUsername}
                            onChange={(e) => setSocialUsername(e.target.value)}
                            placeholder="username"
                            className="w-full px-3 py-2.5 text-sm bg-transparent text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 dark:placeholder-zinc-600 focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="mt-5">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await api.post("/users/social-accounts", {
                                platform: socialPlatform,
                                username: socialUsername,
                              });
                              setSocialUsername("");
                              openVerificationModal();
                            } catch {}
                          }}
                          className="w-full py-3 rounded-xl bg-gradient-to-r from-flow-500 to-tide-500 text-zinc-950 text-xs font-bold uppercase tracking-wider shadow-lg shadow-cyan-500/20 hover:brightness-110 transition"
                        >
                          + Add Link
                        </button>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xs font-semibold text-tide-600 dark:text-flow-300 tracking-wider uppercase">
                        Linked Accounts
                      </h4>
                      <div className="mt-3 rounded-2xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.03] p-4 min-h-[230px]">
                        {socialAccounts.length === 0 ? (
                          <div className="h-full min-h-[190px] flex flex-col items-center justify-center text-zinc-400 dark:text-zinc-500 text-sm">
                            No accounts linked yet
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            {socialAccounts.map((s) => (
                              <div
                                key={s.id}
                                className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-black/50 px-3 py-2"
                              >
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold uppercase tracking-wide text-zinc-800 dark:text-zinc-200">
                                    {s.platform}
                                  </p>
                                  <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">{s.url}</p>
                                </div>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await api.delete(`/users/social-accounts/${s.id}`);
                                      openVerificationModal();
                                    } catch {}
                                  }}
                                  className="text-xs text-rose-500 dark:text-rose-400 hover:text-rose-600 dark:hover:text-rose-300 font-semibold"
                                >
                                  Remove
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="mt-4">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await api.post("/users/verify");
                              setShowVerificationModal(false);
                              setPendingVerification(true);
                            } catch {}
                          }}
                          className="w-full py-3 rounded-xl bg-zinc-900 dark:bg-white/10 hover:bg-zinc-800 dark:hover:bg-white/15 text-white text-xs font-bold uppercase tracking-wider border border-zinc-800 dark:border-white/15 transition"
                        >
                          Submit Request
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Followers Modal */}
      {showFollowersModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 py-10 text-center">
            <div
              className="fixed inset-0 bg-black/55 dark:bg-black/75 backdrop-blur-sm"
              onClick={() => setShowFollowersModal(false)}
            />
            <div className="relative bg-white dark:bg-[#0B0B0F] border border-zinc-200 dark:border-white/10 rounded-2xl shadow-2xl w-full max-w-md p-6 text-left">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-zinc-100 dark:border-white/10">
                <h3 className="text-lg font-bold text-zinc-900 dark:text-white">Followers</h3>
                <button
                  type="button"
                  onClick={() => setShowFollowersModal(false)}
                  className="text-zinc-400 hover:text-zinc-700 dark:hover:text-white transition-colors"
                  aria-label="Close followers modal"
                >
                  <FiX size={20} />
                </button>
              </div>
              {followers.length === 0 ? (
                <p className="text-zinc-500 dark:text-zinc-400 text-center py-8 text-sm">
                  No followers yet
                </p>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {followers.map((f) => (
                    <Link
                      key={f.id}
                      to={`/profile/${f.username}`}
                      onClick={() => setShowFollowersModal(false)}
                      className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-zinc-50 dark:hover:bg-white/[0.06] transition"
                    >
                      <img
                        src={
                          f.avatar_url
                            ? getMediaUrl(f.avatar_url)
                            : `https://ui-avatars.com/api/?name=${f.username}&background=0d9488&color=fff&bold=true`
                        }
                        alt=""
                        className="w-10 h-10 rounded-full object-cover ring-1 ring-zinc-200 dark:ring-white/15"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-zinc-900 dark:text-white truncate">
                          {f.username}
                        </p>
                        {f.bio && (
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate max-w-[250px]">
                            {f.bio}
                          </p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Following Modal */}
      {showFollowingModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 py-10 text-center">
            <div
              className="fixed inset-0 bg-black/55 dark:bg-black/75 backdrop-blur-sm"
              onClick={() => setShowFollowingModal(false)}
            />
            <div className="relative bg-white dark:bg-[#0B0B0F] border border-zinc-200 dark:border-white/10 rounded-2xl shadow-2xl w-full max-w-md p-6 text-left">
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-zinc-100 dark:border-white/10">
                <h3 className="text-lg font-bold text-zinc-900 dark:text-white">Following</h3>
                <button
                  type="button"
                  onClick={() => setShowFollowingModal(false)}
                  className="text-zinc-400 hover:text-zinc-700 dark:hover:text-white transition-colors"
                  aria-label="Close following modal"
                >
                  <FiX size={20} />
                </button>
              </div>
              {following.length === 0 ? (
                <p className="text-zinc-500 dark:text-zinc-400 text-center py-8 text-sm">
                  Not following anyone yet
                </p>
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {following.map((f) => (
                    <Link
                      key={f.id}
                      to={`/profile/${f.username}`}
                      onClick={() => setShowFollowingModal(false)}
                      className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-zinc-50 dark:hover:bg-white/[0.06] transition"
                    >
                      <img
                        src={
                          f.avatar_url
                            ? getMediaUrl(f.avatar_url)
                            : `https://ui-avatars.com/api/?name=${f.username}&background=0d9488&color=fff&bold=true`
                        }
                        alt=""
                        className="w-10 h-10 rounded-full object-cover ring-1 ring-zinc-200 dark:ring-white/15"
                      />
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-zinc-900 dark:text-white truncate">
                          {f.username}
                        </p>
                        {f.bio && (
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate max-w-[250px]">
                            {f.bio}
                          </p>
                        )}
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Avatar Lightbox Modal */}
      {showAvatarModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
          onClick={() => setShowAvatarModal(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`${u.username}'s profile photo`}
        >
          <button
            type="button"
            onClick={() => setShowAvatarModal(false)}
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors"
            aria-label="Close photo"
          >
            <FiX size={20} />
          </button>
          <div
            className="relative max-w-lg w-full flex flex-col items-center gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            {avatarBgUrl ? (
              <img
                src={avatarBgUrl}
                alt={u.username}
                className="max-h-[78vh] w-auto max-w-full rounded-2xl object-contain shadow-2xl ring-1 ring-white/15"
              />
            ) : (
              <div className="w-56 h-56 rounded-full bg-gradient-to-br from-tide-700 to-flow-800 flex items-center justify-center text-white font-bold text-6xl shadow-2xl ring-2 ring-white/20">
                {u.username?.charAt(0).toUpperCase() || "?"}
              </div>
            )}
            <p className="text-sm font-semibold text-zinc-200">@{u.username}</p>
          </div>
        </div>
      )}
    </div>
  );
}
