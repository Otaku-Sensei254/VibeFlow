import { useState, useEffect, useCallback, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import api from "../../utils/api";
import { useAuth } from "../../context/AuthContext";
import { useFollow } from "../../context/FollowContext";
import { showToast } from "../../utils/toast";
import { joinChannel, onChannel } from "../../utils/realtime";
import { getMediaUrl } from "../../utils/media";
import {
  FiHeart, FiRepeat, FiBookmark, FiSend, FiArrowLeft,
  FiSearch, FiX, FiLink, FiCheck, FiEye, FiClock,
  FiTrash2, FiLoader
} from "react-icons/fi";
import MediaCarousel from "../../components/MediaCarousel";
import MusicAttachmentPlayer from "../../components/MusicAttachmentPlayer";
import { getPostMusic, stripMusicMediaFiles } from "../../utils/music";
import { getPostLikeState, setPostLikeState } from "../../utils/postLikeState";
import { getPostDetailMuteChoice, setPostDetailMuteChoice } from "../../utils/mediaPrefs";
import CommentSection from "../../components/comments/CommentSection";

function formatTime(dateStr) {
  if (!dateStr) return "";
  const normalized = dateStr.endsWith("Z") || dateStr.includes("+") ? dateStr : dateStr + "Z";
  const d = new Date(normalized);
  const now = new Date();
  const diff = (now - d) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function estimateReadingTime(text) {
  if (!text) return null;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (words < 45) return null;
  const mins = Math.max(1, Math.round(words / 200));
  return `${mins} min read`;
}

function linkifyContent(text) {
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
          className="inline-flex items-center gap-1 text-tide-600 dark:text-flow-400 hover:underline underline-offset-2 break-all"
        >
          <FiLink size={12} className="shrink-0" />
          <span>{part}</span>
        </a>
      );
    }
    return part;
  });
}

export default function PostDetail() {
  const { uuid } = useParams();
  const { user, onlineUsers, showPresence } = useAuth();
  const { followedUsers, setFollowing: setFollowState } = useFollow();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [detailMuted, setDetailMuted] = useState(() => getPostDetailMuteChoice() ?? false);
  const [loading, setLoading] = useState(true);
  const [errorType, setErrorType] = useState(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareRecipients, setShareRecipients] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [following, setFollowing] = useState([]);
  const [sharing, setSharing] = useState(false);
  const [followLoading, setFollowLoading] = useState(false);
  const [followHovered, setFollowHovered] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const likeInFlightRef = useRef(false);

  const authorId = post?.user?.id;
  const isOwner = Boolean(user && authorId && user.id === authorId);
  const isFollowing = authorId
    ? followedUsers[authorId] !== undefined
      ? followedUsers[authorId]
      : false
    : false;

  const handleDetailMuteChange = (muted) => {
    setDetailMuted(muted);
    setPostDetailMuteChoice(muted);
  };

  const loadPost = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/posts/${uuid}`);
      const fetchedPost = res.data.data.post;
      const rememberedLike = getPostLikeState(user?.id, uuid);
      const p = rememberedLike
        ? {
            ...fetchedPost,
            is_liked: rememberedLike.isLiked,
            likes_count: rememberedLike.likesCount ?? fetchedPost.likes_count,
          }
        : fetchedPost;
      if (p?.content_type === "current") {
        navigate(`/currents/${uuid}`, { replace: true });
        return;
      }
      setPost(p);
      if (p.user?.id) {
        setFollowState(p.user.id, p.is_following || false);
      }
      api.post(`/posts/${uuid}/view`).catch(() => {});
    } catch (err) {
      if (err.response?.status === 401) setErrorType("auth");
      else setErrorType("not_found");
    }
    setLoading(false);
  }, [uuid, user?.id, setFollowState, navigate]);

  useEffect(() => {
    loadPost();
  }, [loadPost]);

  useEffect(() => {
    setDetailMuted(getPostDetailMuteChoice() ?? false);
  }, [uuid]);

  const postId = post?.id;

  useEffect(() => {
    if (!postId) return undefined;
    joinChannel(`relay:post:${uuid}`, {});

    const onLike = (p) => {
      if (user?.id != null && String(p.user_id) === String(user.id)) return;
      setPost((prev) => (prev ? { ...prev, likes_count: (prev.likes_count || 0) + 1 } : prev));
    };
    const onUnlike = (p) => {
      if (user?.id != null && String(p.user_id) === String(user.id)) return;
      setPost((prev) =>
        prev ? { ...prev, likes_count: Math.max(0, (prev.likes_count || 0) - 1) } : prev
      );
    };
    const onRepost = (p) => {
      if (p.user_id === user?.id) return;
      setPost((prev) => (prev ? { ...prev, reposts_count: (prev.reposts_count || 0) + 1 } : prev));
    };
    const onUnrepost = (p) => {
      if (p.user_id === user?.id) return;
      setPost((prev) =>
        prev ? { ...prev, reposts_count: Math.max(0, (prev.reposts_count || 0) - 1) } : prev
      );
    };
    const onSave = (p) => {
      if (p.user_id === user?.id) return;
      setPost((prev) => (prev ? { ...prev, saves_count: (prev.saves_count || 0) + 1 } : prev));
    };
    const onUnsave = (p) => {
      if (p.user_id === user?.id) return;
      setPost((prev) =>
        prev ? { ...prev, saves_count: Math.max(0, (prev.saves_count || 0) - 1) } : prev
      );
    };

    onChannel(`relay:post:${uuid}`, "post_liked", onLike);
    onChannel(`relay:post:${uuid}`, "post_unliked", onUnlike);
    onChannel(`relay:post:${uuid}`, "repost_added", onRepost);
    onChannel(`relay:post:${uuid}`, "unreposted", onUnrepost);
    onChannel(`relay:post:${uuid}`, "post_saved", onSave);
    onChannel(`relay:post:${uuid}`, "post_unsaved", onUnsave);
  }, [uuid, user?.id, postId]);

  useEffect(() => {
    if (!showShareModal && !showDeleteModal) return undefined;
    const onKeyDown = (e) => {
      if (e.key === "Escape") {
        setShowShareModal(false);
        if (!deleting) setShowDeleteModal(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showShareModal, showDeleteModal, deleting]);

  const toggleLike = async () => {
    if (!user) {
      navigate("/login");
      return;
    }
    if (likeInFlightRef.current) return;
    likeInFlightRef.current = true;
    const was = post.is_liked;
    setPost((prev) => ({
      ...prev,
      is_liked: !was,
      likes_count: was ? Math.max(0, prev.likes_count - 1) : prev.likes_count + 1,
    }));
    try {
      const res = await api.post(`/posts/${uuid}/like`);
      const responseData = res.data?.data || {};
      const nextLiked = responseData.liked ?? responseData.is_liked ?? !was;
      const nextCount = Number.isFinite(responseData.likes_count)
        ? responseData.likes_count
        : Math.max(0, (post.likes_count || 0) + (was ? -1 : 1));
      setPost((prev) => ({ ...prev, is_liked: nextLiked, likes_count: nextCount }));
      setPostLikeState(user.id, uuid, nextLiked, nextCount);
    } catch {
      setPost((prev) => ({
        ...prev,
        is_liked: was,
        likes_count: was ? prev.likes_count + 1 : Math.max(0, prev.likes_count - 1),
      }));
    } finally {
      likeInFlightRef.current = false;
    }
  };

  const toggleRepost = async () => {
    if (!user) {
      navigate("/login");
      return;
    }
    const was = post.is_reposted;
    setPost((prev) => ({
      ...prev,
      is_reposted: !was,
      reposts_count: was ? Math.max(0, prev.reposts_count - 1) : prev.reposts_count + 1,
    }));
    try {
      const res = await api.post(`/posts/${uuid}/repost`);
      const isReposted = res.data?.data?.reposted;
      if (isReposted !== undefined && isReposted !== !was) {
        setPost((prev) => ({
          ...prev,
          is_reposted: isReposted,
          reposts_count: isReposted
            ? prev.reposts_count + 1
            : Math.max(0, prev.reposts_count - 1),
        }));
      }
    } catch {
      setPost((prev) => ({
        ...prev,
        is_reposted: was,
        reposts_count: was ? prev.reposts_count + 1 : Math.max(0, prev.reposts_count - 1),
      }));
    }
  };

  const toggleSave = async () => {
    if (!user) {
      navigate("/login");
      return;
    }
    const was = post.is_saved;
    setPost((prev) => ({
      ...prev,
      is_saved: !was,
      saves_count: was ? Math.max(0, prev.saves_count - 1) : prev.saves_count + 1,
    }));
    try {
      const res = await api.post(`/posts/${uuid}/save`);
      const isSaved = res.data?.data?.saved;
      if (isSaved !== undefined && isSaved !== !was) {
        setPost((prev) => ({
          ...prev,
          is_saved: isSaved,
          saves_count: isSaved ? prev.saves_count + 1 : Math.max(0, prev.saves_count - 1),
        }));
      }
    } catch {
      setPost((prev) => ({
        ...prev,
        is_saved: was,
        saves_count: was ? prev.saves_count + 1 : Math.max(0, prev.saves_count - 1),
      }));
    }
  };

  const handleFollow = async () => {
    if (!user) {
      showToast({
        type: "error",
        title: "Login Required",
        message: `You need to be logged in to follow @${post.user?.username}`,
      });
      navigate("/login");
      return;
    }
    if (followLoading) return;
    setFollowLoading(true);
    const targetUsername = post.user?.username;
    try {
      if (isFollowing) {
        await api.delete(`/users/${targetUsername}/follow`);
        setFollowState(authorId, false);
      } else {
        await api.post(`/users/${targetUsername}/follow`);
        setFollowState(authorId, true);
      }
    } catch {}
    setFollowLoading(false);
  };

  const handleCopyLink = async () => {
    const url = window.location.href;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url);
      }
      setCopiedLink(true);
      showToast({ type: "success", title: "Link copied", message: "Post URL copied to clipboard." });
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      showToast({ type: "error", title: "Copy failed", message: "Could not copy link." });
    }
  };

  const handleDeletePost = async () => {
    setDeleting(true);
    try {
      await api.delete(`/posts/${uuid}`);
      showToast({ type: "success", title: "Post deleted", message: "Your post has been removed." });
      setShowDeleteModal(false);
      navigate("/feed", { replace: true });
    } catch {
      showToast({ type: "error", title: "Delete failed", message: "Could not delete this post." });
      setDeleting(false);
    }
  };

  const openShareModal = async () => {
    if (!user) {
      navigate("/login");
      return;
    }
    setShowShareModal(true);
    setSearchQuery("");
    setShareRecipients([]);
    setSearchResults([]);
    try {
      const res = await api.get(`/users/${user.username}/following`);
      setFollowing((res.data.data?.users || []).filter((u) => u.id !== user?.id));
    } catch {
      setFollowing([]);
    }
  };

  const handleShareSearch = async (q) => {
    setSearchQuery(q);
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }
    try {
      const res = await api.get("/users/search", { params: { q: q.trim() } });
      setSearchResults((res.data.data?.users || []).filter((u) => u.id !== user?.id));
    } catch {
      setSearchResults([]);
    }
  };

  const toggleRecipient = (u) => {
    setShareRecipients((prev) =>
      prev.some((r) => r.id === u.id) ? prev.filter((r) => r.id !== u.id) : [...prev, u]
    );
  };

  const closeShareModal = () => {
    setShowShareModal(false);
    setShareRecipients([]);
    setSearchQuery("");
    setFollowing([]);
  };

  const handleShare = async () => {
    if (shareRecipients.length === 0) return;
    setSharing(true);
    try {
      await api.post(`/posts/${uuid}/share`, {
        recipient_ids: shareRecipients.map((r) => r.id),
      });
      showToast({
        type: "success",
        title: "Shared!",
        message: `Sent post to ${shareRecipients.length} friend${shareRecipients.length !== 1 ? "s" : ""}.`,
      });
      closeShareModal();
    } catch {
      showToast({ type: "error", title: "Share failed", message: "Could not share this post." });
    }
    setSharing(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#07070b]">
        <div className="lg:hidden bg-white/90 dark:bg-[#07070b]/90 px-4 py-3 flex items-center border-b border-zinc-200 dark:border-white/10 sticky top-14 z-20 animate-pulse">
          <div className="w-5 h-5 bg-zinc-200 dark:bg-white/10 rounded mr-3" />
          <div className="h-4 w-28 bg-zinc-200 dark:bg-white/10 rounded-full" />
        </div>
        <div className="max-w-3xl lg:max-w-7xl mx-auto px-0 lg:px-6 py-0 lg:py-8 animate-pulse">
          <div className="lg:grid lg:grid-cols-[minmax(0,1.25fr)_minmax(360px,0.75fr)] lg:gap-6">
            <div className="bg-white dark:bg-[#0B0B0F] lg:rounded-3xl border border-zinc-200/80 dark:border-white/[0.08] overflow-hidden">
              <div className="h-64 sm:h-80 bg-zinc-200/70 dark:bg-white/[0.05]" />
              <div className="p-5 sm:p-8 space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-zinc-200 dark:bg-white/10" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 bg-zinc-200 dark:bg-white/10 rounded-full w-32" />
                    <div className="h-3 bg-zinc-100 dark:bg-white/[0.06] rounded-full w-20" />
                  </div>
                </div>
                <div className="h-7 bg-zinc-200 dark:bg-white/10 rounded-full w-3/4" />
                <div className="space-y-2 pt-2">
                  <div className="h-3.5 bg-zinc-100 dark:bg-white/[0.06] rounded-full w-full" />
                  <div className="h-3.5 bg-zinc-100 dark:bg-white/[0.06] rounded-full w-5/6" />
                </div>
              </div>
            </div>
            <div className="mt-3 lg:mt-0 bg-white dark:bg-[#0B0B0F] lg:rounded-3xl border border-zinc-200/80 dark:border-white/[0.08] p-5 space-y-4">
              <div className="h-4 bg-zinc-200 dark:bg-white/10 rounded-full w-24" />
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-start gap-3 py-2">
                  <div className="w-8 h-8 rounded-full bg-zinc-200 dark:bg-white/10 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-zinc-200 dark:bg-white/10 rounded-full w-1/3" />
                    <div className="h-3 bg-zinc-100 dark:bg-white/[0.06] rounded-full w-4/5" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-[calc(100dvh-3.5rem)] bg-slate-50 dark:bg-[#07070b] flex flex-col items-center justify-center text-center py-16 px-4">
        {errorType === "auth" ? (
          <>
            <p className="text-zinc-600 dark:text-zinc-300 text-lg font-semibold mb-2">
              Please log in to view this post
            </p>
            <button
              type="button"
              onClick={() => navigate("/login")}
              className="px-5 py-2 rounded-full bg-gradient-to-r from-tide-600 to-flow-600 text-white text-sm font-semibold"
            >
              Log in
            </button>
          </>
        ) : (
          <>
            <p className="text-zinc-600 dark:text-zinc-300 text-lg font-semibold mb-2">
              Post not found
            </p>
            <Link to="/feed" className="text-tide-600 dark:text-flow-400 hover:underline text-sm font-medium">
              Back to feed
            </Link>
          </>
        )}
      </div>
    );
  }

  const readTime = estimateReadingTime(post.content);
  const authorAvatar = post.user?.avatar_url
    ? getMediaUrl(post.user.avatar_url)
    : `https://ui-avatars.com/api/?name=${post.user?.username || "?"}&background=0d9488&color=fff&bold=true`;
  const hasStats =
    post.likes_count > 0 ||
    post.reposts_count > 0 ||
    post.saves_count > 0 ||
    post.comments_count > 0 ||
    post.view_count > 0;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#07070b] pb-24 lg:pb-12">
      {/* Mobile sticky header */}
      <div className="lg:hidden bg-white/90 dark:bg-[#07070b]/90 backdrop-blur-xl px-3 py-2.5 flex items-center gap-2.5 border-b border-zinc-200/80 dark:border-white/[0.08] sticky top-14 z-20">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Go back"
          className="p-2 rounded-xl text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/10 transition"
        >
          <FiArrowLeft size={19} />
        </button>
        <span className="text-sm font-bold text-zinc-900 dark:text-white truncate flex-1">
          {post.title}
        </span>
        <button
          type="button"
          onClick={handleCopyLink}
          aria-label="Copy post link"
          className="p-2 rounded-xl text-zinc-500 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/10 transition"
        >
          {copiedLink ? <FiCheck size={17} className="text-emerald-500" /> : <FiLink size={17} />}
        </button>
      </div>

      <div className="max-w-3xl lg:max-w-7xl mx-auto px-0 lg:px-6 py-0 lg:py-7">
        {/* Desktop top bar */}
        <div className="hidden lg:flex items-center justify-between mb-5">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white dark:bg-white/[0.05] border border-zinc-200 dark:border-white/10 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:border-cyan-400/60 hover:text-tide-600 dark:hover:text-flow-300 transition-all group"
          >
            <FiArrowLeft size={14} className="group-hover:-translate-x-0.5 transition-transform" />
            Back
          </button>

          <div className="flex items-center gap-2">
            {post.category && (
              <Link
                to={`/search?q=${encodeURIComponent(post.category)}`}
                className="px-3 py-1 rounded-full bg-tide-50 dark:bg-flow-500/15 border border-tide-200/70 dark:border-flow-400/30 text-xs font-semibold text-tide-700 dark:text-flow-300 hover:brightness-110 transition"
              >
                {post.category}
              </Link>
            )}
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white dark:bg-white/[0.05] border border-zinc-200 dark:border-white/10 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:border-cyan-400/60 transition"
            >
              {copiedLink ? (
                <>
                  <FiCheck size={13} className="text-emerald-500" />
                  Copied
                </>
              ) : (
                <>
                  <FiLink size={13} />
                  Copy link
                </>
              )}
            </button>
          </div>
        </div>

        <div className="lg:grid lg:grid-cols-[minmax(0,1.25fr)_minmax(360px,0.75fr)] lg:items-start lg:gap-6">
          {/* Main Post Card */}
          <article className="bg-white dark:bg-[#0B0B0F] lg:rounded-3xl shadow-sm dark:shadow-xl dark:shadow-black/40 border-y lg:border border-zinc-200/80 dark:border-white/[0.08] overflow-hidden">
            {/* Media Frame */}
            {stripMusicMediaFiles(post.media_files).length > 0 && (
              <div className="bg-black border-b border-zinc-200/60 dark:border-white/[0.06]">
                <MediaCarousel
                  files={post.media_files}
                  defaultMuted={false}
                  muted={detailMuted}
                  onMuteChange={handleDetailMuteChange}
                />
              </div>
            )}
            <div className="p-5 sm:p-7 lg:p-8">
              {/* Author Row */}
              <div className="flex items-center justify-between gap-3 mb-5">
                <div className="min-w-0 flex-1">
                  <Link
                    to={`/profile/${post.user?.username}`}
                    className="flex items-center gap-3 group min-w-0"
                  >
                  <div className="relative shrink-0 p-[2px] rounded-full bg-gradient-to-tr from-tide-500 to-flow-400">
                    <img
                      src={authorAvatar}
                      alt={post.user?.username}
                      className="w-11 h-11 rounded-full object-cover ring-2 ring-white dark:ring-[#0B0B0F]"
                    />
                    {post.user?.id !== user?.id && showPresence && onlineUsers[String(post.user?.id)] && (
                      <span
                        title="Online"
                        className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-[#0B0B0F]"
                      />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-zinc-900 dark:text-white group-hover:text-tide-600 dark:group-hover:text-flow-400 transition-colors truncate">
                        {post.user?.username}
                      </span>
                      {post.user?.is_verified && (
                        <img
                          src="/images/vibeflow_verified2.png"
                          alt="Verified"
                          className="w-4 h-4 shrink-0"
                        />
                      )}
                      {post.category && (
                        <span className="lg:hidden text-[11px] font-semibold text-tide-600 dark:text-flow-300 bg-tide-50 dark:bg-flow-500/15 px-2 py-0.5 rounded-full">
                          {post.category}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      <span title={post.inserted_at}>{formatTime(post.inserted_at)}</span>
                      {readTime && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <FiClock size={11} />
                            {readTime}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                  </Link>
                  {getPostMusic(post) && (
                    <MusicAttachmentPlayer
                      musicTrack={getPostMusic(post)}
                      autoplay
                      loop={post.content_type === "current"}
                      compact
                      muted={detailMuted}
                      showMuteControl
                      alwaysPlay
                      onMuteChange={handleDetailMuteChange}
                    />
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!isOwner && (
                    <button
                      type="button"
                      onClick={handleFollow}
                      disabled={followLoading}
                      onMouseEnter={() => setFollowHovered(true)}
                      onMouseLeave={() => setFollowHovered(false)}
                      className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold transition-all border ${
                        isFollowing
                          ? "bg-transparent border-zinc-200 dark:border-white/15 text-zinc-700 dark:text-zinc-300 hover:border-rose-400/60 hover:text-rose-500 dark:hover:text-rose-400"
                          : "bg-gradient-to-r from-tide-600 to-flow-500 border-transparent text-white shadow-md shadow-cyan-500/20 hover:brightness-110"
                      }`}
                    >
                      {isFollowing ? (followHovered ? "Unfollow" : "Following") : "Follow"}
                    </button>
                  )}

                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => setShowDeleteModal(true)}
                      aria-label="Delete post"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-zinc-200 dark:border-white/10 text-xs font-semibold text-zinc-500 dark:text-zinc-400 hover:text-rose-500 hover:border-rose-400/50 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all"
                    >
                      <FiTrash2 size={13} />
                      <span className="hidden sm:inline">Delete</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Title */}
              <h1 className="text-2xl sm:text-3xl font-extrabold mb-3.5 leading-tight text-zinc-900 dark:text-white tracking-tight">
                {post.title}
              </h1>

              {/* Tags */}
              {post.tags?.length > 0 && (
                <div className="flex gap-2 flex-wrap mb-5">
                  {post.tags.map((tag) => (
                    <Link
                      key={tag}
                      to={`/tags/${tag}`}
                      className="text-xs font-semibold text-tide-700 dark:text-flow-300 bg-tide-50 dark:bg-flow-500/10 border border-tide-200/60 dark:border-flow-400/20 hover:border-flow-400/60 px-3 py-1 rounded-full transition-colors"
                    >
                      #{tag}
                    </Link>
                  ))}
                </div>
              )}

              {/* Content */}
              {post.content && (
                <div className="text-zinc-700 dark:text-zinc-200/90 leading-relaxed text-sm sm:text-[15px] whitespace-pre-wrap mb-6 border-l-2 border-tide-500/40 dark:border-flow-400/40 pl-4">
                  {linkifyContent(post.content)}
                </div>
              )}

              {/* Engagement Stats Bar */}
              {hasStats && (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 border-y border-zinc-200/70 dark:border-white/[0.08] mb-4 text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
                  {post.likes_count > 0 && (
                    <span className="font-semibold text-zinc-800 dark:text-zinc-100 tabular-nums">
                      {post.likes_count.toLocaleString()}{" "}
                      <span className="font-normal text-zinc-400 dark:text-zinc-500">
                        like{post.likes_count !== 1 ? "s" : ""}
                      </span>
                    </span>
                  )}
                  {post.reposts_count > 0 && (
                    <span className="font-semibold text-zinc-800 dark:text-zinc-100 tabular-nums">
                      {post.reposts_count.toLocaleString()}{" "}
                      <span className="font-normal text-zinc-400 dark:text-zinc-500">
                        repost{post.reposts_count !== 1 ? "s" : ""}
                      </span>
                    </span>
                  )}
                  {post.saves_count > 0 && (
                    <span className="font-semibold text-zinc-800 dark:text-zinc-100 tabular-nums">
                      {post.saves_count.toLocaleString()}{" "}
                      <span className="font-normal text-zinc-400 dark:text-zinc-500">
                        save{post.saves_count !== 1 ? "s" : ""}
                      </span>
                    </span>
                  )}
                  {post.comments_count > 0 && (
                    <span className="font-semibold text-zinc-800 dark:text-zinc-100 tabular-nums">
                      {post.comments_count.toLocaleString()}{" "}
                      <span className="font-normal text-zinc-400 dark:text-zinc-500">
                        comment{post.comments_count !== 1 ? "s" : ""}
                      </span>
                    </span>
                  )}
                  {post.view_count > 0 && (
                    <span className="ml-auto inline-flex items-center gap-1.5 text-xs text-zinc-400 dark:text-zinc-500 tabular-nums">
                      <FiEye size={13} />
                      {post.view_count.toLocaleString()} views
                    </span>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={toggleLike}
                  disabled={likeInFlightRef.current}
                  aria-pressed={Boolean(post.is_liked)}
                  aria-label={post.is_liked ? "Unlike post" : "Like post"}
                  className={`flex items-center gap-1.5 text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl transition-all ${
                    post.is_liked
                      ? "text-coral-500 bg-coral-50 dark:bg-coral-500/15 ring-1 ring-coral-500/25"
                      : "text-zinc-600 dark:text-zinc-300 bg-zinc-100/70 dark:bg-white/[0.04] hover:text-coral-500 hover:bg-coral-50 dark:hover:bg-coral-500/10"
                  }`}
                >
                  <FiHeart className={post.is_liked ? "fill-current" : ""} size={17} />
                  <span>{post.is_liked ? "Liked" : "Like"}</span>
                </button>

                <button
                  type="button"
                  onClick={toggleRepost}
                  className={`flex items-center gap-1.5 text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl transition-all ${
                    post.is_reposted
                      ? "text-tide-600 dark:text-tide-400 bg-tide-50 dark:bg-tide-500/15 ring-1 ring-tide-500/25"
                      : "text-zinc-600 dark:text-zinc-300 bg-zinc-100/70 dark:bg-white/[0.04] hover:text-tide-500 hover:bg-tide-50 dark:hover:bg-tide-500/10"
                  }`}
                >
                  <FiRepeat size={17} />
                  <span className="hidden sm:inline">{post.is_reposted ? "Reposted" : "Repost"}</span>
                </button>

                <button
                  type="button"
                  onClick={openShareModal}
                  className="flex items-center gap-1.5 text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl text-zinc-600 dark:text-zinc-300 bg-zinc-100/70 dark:bg-white/[0.04] hover:text-flow-500 hover:bg-flow-50 dark:hover:bg-flow-500/10 transition-all"
                >
                  <FiSend size={17} />
                  <span className="hidden sm:inline">Share</span>
                </button>

                <button
                  type="button"
                  onClick={toggleSave}
                  className={`flex items-center gap-1.5 text-xs sm:text-sm font-semibold px-3.5 py-2 rounded-xl transition-all ml-auto ${
                    post.is_saved
                      ? "text-amber-600 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/15 ring-1 ring-amber-400/30"
                      : "text-zinc-600 dark:text-zinc-300 bg-zinc-100/70 dark:bg-white/[0.04] hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-500/10"
                  }`}
                >
                  <FiBookmark size={17} className={post.is_saved ? "fill-current" : ""} />
                  <span className="hidden sm:inline">{post.is_saved ? "Saved" : "Save"}</span>
                </button>
              </div>
            </div>
          </article>

          {/* Comments Column */}
          <aside className="bg-white dark:bg-[#0B0B0F] lg:rounded-3xl shadow-sm dark:shadow-xl dark:shadow-black/40 border-y lg:border border-zinc-200/80 dark:border-white/[0.08] overflow-hidden mt-3 lg:mt-0 lg:sticky lg:top-20 lg:h-[calc(100vh-6rem)]">
            <CommentSection uuid={uuid} user={user} />
          </aside>
        </div>
      </div>

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 py-10 text-center">
            <div
              className="fixed inset-0 bg-black/60 dark:bg-black/75 backdrop-blur-sm"
              onClick={closeShareModal}
            />
            <div className="relative bg-white dark:bg-[#0B0B0F] border border-zinc-200 dark:border-white/10 rounded-2xl shadow-2xl w-full max-w-md p-6 text-left">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-zinc-900 dark:text-white">Share Post</h3>
                <button
                  type="button"
                  onClick={closeShareModal}
                  className="text-zinc-400 hover:text-zinc-700 dark:hover:text-white"
                  aria-label="Close share modal"
                >
                  <FiX size={20} />
                </button>
              </div>

              <div className="relative mb-4">
                <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" size={16} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => handleShareSearch(e.target.value)}
                  placeholder="Search users to share with..."
                  className="w-full pl-10 pr-4 py-2.5 bg-zinc-100 dark:bg-white/[0.05] border border-zinc-200 dark:border-white/10 rounded-xl text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-flow-500/50 placeholder-zinc-400"
                />
              </div>

              {shareRecipients.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-4">
                  {shareRecipients.map((r) => (
                    <span
                      key={r.id}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-tide-100 dark:bg-flow-500/15 text-tide-700 dark:text-flow-300 rounded-full text-xs font-semibold"
                    >
                      {r.username}
                      <button
                        type="button"
                        onClick={() => toggleRecipient(r)}
                        className="hover:text-tide-900 dark:hover:text-white"
                      >
                        <FiX size={13} />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              <div className="max-h-52 overflow-y-auto space-y-1 mb-4">
                {!searchQuery.trim() && following.length > 0 && (
                  <p className="px-3 py-1.5 text-xs font-semibold text-zinc-400 uppercase tracking-wider">
                    Following
                  </p>
                )}
                {(searchQuery.trim() ? searchResults : following).map((u) => {
                  const selected = shareRecipients.some((r) => r.id === u.id);
                  return (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => toggleRecipient(u)}
                      className={`flex items-center gap-3 w-full px-3 py-2.5 rounded-xl text-left transition ${
                        selected
                          ? "bg-tide-50 dark:bg-flow-500/15 ring-1 ring-tide-400/50 dark:ring-flow-400/40"
                          : "hover:bg-zinc-50 dark:hover:bg-white/[0.05]"
                      }`}
                    >
                      <img
                        src={
                          u.avatar_url
                            ? getMediaUrl(u.avatar_url)
                            : `https://ui-avatars.com/api/?name=${u.username}&background=0d9488&color=fff`
                        }
                        alt=""
                        className="w-9 h-9 rounded-full object-cover"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                          {u.username}
                        </p>
                        {u.bio && (
                          <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-1">
                            {u.bio}
                          </p>
                        )}
                      </div>
                      {selected && <FiCheck size={16} className="text-tide-600 dark:text-flow-400 shrink-0" />}
                    </button>
                  );
                })}
                {!searchQuery.trim() && following.length === 0 && (
                  <p className="text-sm text-zinc-400 text-center py-4">
                    You are not following anyone yet
                  </p>
                )}
                {searchQuery.trim() && searchResults.length === 0 && (
                  <p className="text-sm text-zinc-400 text-center py-4">No users found</p>
                )}
              </div>

              <button
                type="button"
                onClick={handleShare}
                disabled={shareRecipients.length === 0 || sharing}
                className="w-full py-3 rounded-xl bg-gradient-to-r from-tide-600 to-flow-500 text-white text-sm font-bold uppercase tracking-wide shadow-lg shadow-cyan-500/25 hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed transition"
              >
                {sharing
                  ? "Sharing..."
                  : `Share with ${shareRecipients.length} friend${shareRecipients.length !== 1 ? "s" : ""}`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-center justify-center min-h-screen px-4 py-10 text-center">
            <div
              className="fixed inset-0 bg-black/60 dark:bg-black/75 backdrop-blur-sm"
              onClick={() => !deleting && setShowDeleteModal(false)}
            />
            <div className="relative bg-white dark:bg-[#0B0B0F] border border-zinc-200 dark:border-white/10 rounded-2xl shadow-2xl w-full max-w-sm p-6 text-left">
              <h3 className="text-lg font-bold text-zinc-900 dark:text-white">Delete this post?</h3>
              <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1.5">
                This action cannot be undone. All comments and engagement on this post will be permanently removed.
              </p>
              <div className="flex items-center gap-3 mt-5">
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(false)}
                  disabled={deleting}
                  className="flex-1 py-2.5 rounded-xl border border-zinc-200 dark:border-white/15 text-sm font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-white/[0.05] transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleDeletePost}
                  disabled={deleting}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-sm font-semibold disabled:opacity-50 transition"
                >
                  {deleting && <FiLoader size={14} className="animate-spin" />}
                  {deleting ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
