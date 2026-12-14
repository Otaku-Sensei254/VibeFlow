import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../../utils/api";
import { useAuth } from "../../context/AuthContext";
import { showToast } from "../../utils/toast";
import MusicPicker from "../../components/MusicPicker";
import { createMusicTrack, formatDuration } from "../../utils/music";
import {
  FiArrowLeft,
  FiImage,
  FiVideo,
  FiMusic,
  FiLink2,
  FiX,
  FiUploadCloud,
  FiPlay,
  FiPause,
  FiMonitor,
  FiSmartphone,
  FiGlobe,
  FiUsers,
  FiLock,
  FiHeart,
  FiMessageCircle,
  FiShare2,
  FiBookmark,
  FiEye,
  FiSave,
  FiChevronLeft,
  FiChevronRight,
  FiPlus,
  FiExternalLink,
  FiVolume2,
  FiVolumeX,
} from "react-icons/fi";

const CATEGORIES = [
  "Tech",
  "Drama",
  "Action",
  "Fiction",
  "Music",
  "Fitness",
  "Sports",
  "Thrills",
  "Science",
  "Fashion",
  "Beauty",
  "Gossip",
  "Food",
  "Politics",
  "Business",
  "Comedy",
  "Nature",
  "Couples",
  "Kids",
];

const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
];
const ACCEPTED_VIDEO_TYPES = [
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "video/x-matroska",
];
const ACCEPTED_AUDIO_TYPES = [
  "audio/mpeg",
  "audio/mp3",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/aac",
  "audio/wav",
  "audio/x-wav",
  "audio/ogg",
  "audio/opus",
  "audio/flac",
  "audio/webm",
];

const MAX_MEDIA_FILES = 20;
const MAX_FILE_BYTES = 100 * 1024 * 1024; // 100 MB backend body limit
const MAX_TAGS = 5;
const MAX_TAG_LENGTH = 20;
const DRAFT_STORAGE_KEY = "vibeflow_create_post_draft";

const VISIBILITY_OPTIONS = [
  { id: "public", label: "Public", icon: FiGlobe },
  { id: "followers", label: "Followers", icon: FiUsers },
  { id: "private", label: "Private", icon: FiLock },
];

const CONTENT_TYPES = [
  { id: "media", label: "Media", icon: FiImage },
  { id: "audio", label: "Audio", icon: FiMusic },
  { id: "link", label: "Link", icon: FiLink2 },
];

function formatFileSize(bytes) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function getDisplayDomain(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export default function CreatePost() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const fileInputRef = useRef(null);
  const accompanimentRef = useRef(null);
  const previewSectionRef = useRef(null);
  const isSubmittingRef = useRef(false);
  const blobUrlsRef = useRef(new Set());

  const [form, setForm] = useState({
    title: "",
    content: "",
    category: "",
  });
  const [contentType, setContentType] = useState("media");
  const [linkUrl, setLinkUrl] = useState("");
  const [visibility, setVisibility] = useState("public");
  const [tags, setTags] = useState([]);
  const [tagInput, setTagInput] = useState("");

  const [selectedFiles, setSelectedFiles] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedMusic, setSelectedMusic] = useState(null);
  const [showMusicSearch, setShowMusicSearch] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);

  const [previewMode, setPreviewMode] = useState("desktop"); // desktop | mobile
  const [previewSlide, setPreviewSlide] = useState(0);
  const [previewHighlight, setPreviewHighlight] = useState(false);

  const [error, setError] = useState("");
  const [mediaNotice, setMediaNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [publishStatus, setPublishStatus] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [fileProgress, setFileProgress] = useState({});
  const [savedDraftAvailable, setSavedDraftAvailable] = useState(false);

  // Check if a saved draft exists on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && (parsed.title || parsed.content || parsed.tags?.length || parsed.selectedMusic)) {
          setSavedDraftAvailable(true);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  // Clean up any created blob object URLs on unmount
  useEffect(() => {
    const urls = blobUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  // Audio playback control in composer
  useEffect(() => {
    const audio = accompanimentRef.current;
    if (!audio) return;
    if (selectedMusic?.previewUrl) {
      audio.src = selectedMusic.previewUrl;
      audio.loop = true;
      audio.volume = 0.4;
      audio
        .play()
        .then(() => setMusicPlaying(true))
        .catch(() => setMusicPlaying(false));
    } else {
      audio.pause();
      audio.src = "";
      setMusicPlaying(false);
    }
  }, [selectedMusic]);

  // Keep preview slide index in bounds when attachments change
  useEffect(() => {
    if (previewSlide >= selectedFiles.length && selectedFiles.length > 0) {
      setPreviewSlide(selectedFiles.length - 1);
    } else if (selectedFiles.length === 0) {
      setPreviewSlide(0);
    }
  }, [selectedFiles.length, previewSlide]);

  const registerBlobUrl = useCallback((url) => {
    blobUrlsRef.current.add(url);
    return url;
  }, []);

  const releaseBlobUrl = useCallback((url) => {
    if (!url) return;
    if (blobUrlsRef.current.has(url)) {
      URL.revokeObjectURL(url);
      blobUrlsRef.current.delete(url);
    }
  }, []);

  const toggleMusicPreview = () => {
    const audio = accompanimentRef.current;
    if (!audio || !selectedMusic?.previewUrl) return;
    if (audio.paused) {
      audio
        .play()
        .then(() => setMusicPlaying(true))
        .catch(() => {});
    } else {
      audio.pause();
      setMusicPlaying(false);
    }
  };

  const handleSelectMusic = (track) => {
    if (selectedMusic?.isCustomUpload && selectedMusic.previewUrl !== track?.previewUrl) {
      releaseBlobUrl(selectedMusic.previewUrl);
    }
    if (track?.isCustomUpload && track.previewUrl) {
      registerBlobUrl(track.previewUrl);
    }
    setSelectedMusic(track);
  };

  const handleRemoveMusic = () => {
    if (selectedMusic?.isCustomUpload) {
      releaseBlobUrl(selectedMusic.previewUrl);
    }
    setSelectedMusic(null);
  };

  const classifyFile = (file) => {
    const type = (file.type || "").toLowerCase();
    if (ACCEPTED_IMAGE_TYPES.includes(type)) return "image";
    if (ACCEPTED_VIDEO_TYPES.includes(type)) return "video";
    if (ACCEPTED_AUDIO_TYPES.includes(type)) return "audio";
    if (/\.(jpe?g|png|gif|webp)$/i.test(file.name)) return "image";
    if (/\.(mp4|mov|webm|mkv)$/i.test(file.name)) return "video";
    if (/\.(mp3|m4a|aac|wav|ogg|opus|flac)$/i.test(file.name)) return "audio";
    return null;
  };

  const appendFiles = useCallback(
    (incoming) => {
      setMediaNotice("");
      setError("");
      const files = Array.from(incoming || []);
      if (!files.length) return;

      const rejected = [];
      const accepted = [];

      for (const f of files) {
        const kind = classifyFile(f);
        if (!kind) {
          rejected.push(`${f.name}: unsupported file format`);
          continue;
        }
        if (f.size > MAX_FILE_BYTES) {
          rejected.push(`${f.name}: exceeds 100 MB limit`);
          continue;
        }
        const preview = registerBlobUrl(URL.createObjectURL(f));
        accepted.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
          file: f,
          preview,
          type: kind,
          name: f.name,
          size: f.size,
        });
      }

      setSelectedFiles((prev) => {
        const remainingSlots = MAX_MEDIA_FILES - prev.length;
        if (accepted.length > remainingSlots) {
          rejected.push(`Maximum ${MAX_MEDIA_FILES} media attachments allowed`);
        }
        const toAdd = accepted.slice(0, Math.max(0, remainingSlots));
        accepted.slice(Math.max(0, remainingSlots)).forEach((item) => releaseBlobUrl(item.preview));
        return [...prev, ...toAdd];
      });

      if (rejected.length > 0) {
        setMediaNotice(rejected[0]);
      }
    },
    [registerBlobUrl, releaseBlobUrl]
  );

  const handleFileInput = (e) => {
    appendFiles(e.target.files);
    e.target.value = "";
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    appendFiles(e.dataTransfer?.files);
  };

  const removeFile = (index) => {
    setSelectedFiles((prev) => {
      const target = prev[index];
      if (target) releaseBlobUrl(target.preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const addTag = (raw) => {
    const clean = (raw || "")
      .trim()
      .toLowerCase()
      .replace(/^#+/, "")
      .replace(/\s+/g, "-");
    if (!clean) return;
    if (clean.length > MAX_TAG_LENGTH) {
      setError(`Each tag must be ${MAX_TAG_LENGTH} characters or less.`);
      return;
    }
    setTags((prev) => {
      if (prev.includes(clean)) return prev;
      if (prev.length >= MAX_TAGS) {
        setError(`You can attach up to ${MAX_TAGS} tags per post.`);
        return prev;
      }
      setError("");
      return [...prev, clean];
    });
  };

  const handleTagKeyDown = (e) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      if (tagInput.trim()) {
        addTag(tagInput);
        setTagInput("");
      }
    } else if (e.key === "Backspace" && !tagInput && tags.length > 0) {
      setTags((prev) => prev.slice(0, -1));
    }
  };

  const handleSaveDraft = () => {
    try {
      const draft = {
        title: form.title,
        content: form.content,
        category: form.category,
        contentType,
        linkUrl,
        visibility,
        tags,
        selectedMusic:
          selectedMusic && !selectedMusic.isCustomUpload ? selectedMusic : null,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
      setSavedDraftAvailable(false);
      showToast({
        title: "Draft saved",
        message: "Your text, tags, and library audio are saved on this device.",
        type: "success",
        duration: 3000,
      });
    } catch {
      showToast({
        title: "Could not save draft",
        message: "Browser storage is unavailable.",
        type: "error",
        duration: 3000,
      });
    }
  };

  const handleRestoreDraft = () => {
    try {
      const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      setForm({
        title: d.title || "",
        content: d.content || "",
        category: d.category || "",
      });
      if (d.contentType) setContentType(d.contentType);
      if (d.linkUrl) setLinkUrl(d.linkUrl);
      if (d.visibility) setVisibility(d.visibility);
      if (Array.isArray(d.tags)) setTags(d.tags);
      if (d.selectedMusic) setSelectedMusic(d.selectedMusic);
      setSavedDraftAvailable(false);
      showToast({
        title: "Draft restored",
        message: "Re-attach any local media files if needed.",
        type: "success",
        duration: 3000,
      });
    } catch {
      setSavedDraftAvailable(false);
    }
  };

  const handleDiscardDraft = () => {
    try {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // ignore
    }
    setSavedDraftAvailable(false);
  };

  const handlePreviewAction = () => {
    if (window.innerWidth < 1024 && previewSectionRef.current) {
      previewSectionRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    setPreviewHighlight(true);
    setTimeout(() => setPreviewHighlight(false), 1100);
  };

  const uploadToR2 = async (blob, contentTypeHeader, onPct) => {
    const ct = contentTypeHeader || "application/octet-stream";
    const res = await api.post("/uploads/media", blob, {
      headers: { "Content-Type": ct },
      params: {
        content_type: ct,
        upload_id: `post-${Date.now()}-${Math.random().toString(36).slice(2)}`,
      },
      onUploadProgress: (evt) => {
        if (evt.total && onPct) {
          onPct(Math.round((evt.loaded / evt.total) * 100));
        }
      },
    });
    return res.data.data;
  };

  const buildComposedContent = () => {
    const trimmed = form.content.trim();
    if (contentType === "link" && linkUrl.trim()) {
      const normalizedUrl = /^https?:\/\//i.test(linkUrl.trim())
        ? linkUrl.trim()
        : `https://${linkUrl.trim()}`;
      if (!trimmed.includes(normalizedUrl)) {
        return `${trimmed}\n\n${normalizedUrl}`;
      }
    }
    return trimmed;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmittingRef.current || loading) return;

    setError("");
    const titleTrimmed = form.title.trim();
    const contentTrimmed = form.content.trim();

    if (titleTrimmed.length < 3 || titleTrimmed.length > 200) {
      setError("Post title must be between 3 and 200 characters.");
      return;
    }
    if (!contentTrimmed || contentTrimmed.length > 10000) {
      setError("Post caption must be between 1 and 10,000 characters.");
      return;
    }
    if (!form.category || !CATEGORIES.includes(form.category)) {
      setError("Please select a category for your post.");
      return;
    }
    if (contentType === "link" && !linkUrl.trim()) {
      setError("Please enter a destination URL for your link post.");
      return;
    }

    // Absorb any pending text typed into tags box cleanly if user forgot Enter
    let finalTags = [...tags];
    if (tagInput.trim()) {
      const pending = tagInput
        .trim()
        .toLowerCase()
        .replace(/^#+/, "")
        .replace(/\s+/g, "-");
      if (pending && pending.length <= MAX_TAG_LENGTH && !finalTags.includes(pending) && finalTags.length < MAX_TAGS) {
        finalTags.push(pending);
      }
    }

    isSubmittingRef.current = true;
    setLoading(true);
    setUploadProgress(5);
    setPublishStatus("Preparing upload...");

    try {
      const mediaFiles = [];
      const totalUploads =
        selectedFiles.length + (selectedMusic?.isCustomUpload && selectedMusic?.file ? 1 : 0);
      let completedUploads = 0;

      for (let i = 0; i < selectedFiles.length; i++) {
        const sf = selectedFiles[i];
        const baseCount = i;
        setPublishStatus(`Uploading media ${i + 1} of ${selectedFiles.length}...`);
        const result = await uploadToR2(sf.file, sf.file.type, (pct) => {
          setFileProgress((prev) => ({ ...prev, [sf.id]: pct }));
          if (totalUploads > 0) {
            const overall = Math.round(((baseCount + pct / 100) / totalUploads) * 80);
            setUploadProgress(Math.max(10, overall));
          }
        });
        completedUploads += 1;
        mediaFiles.push({ url: result.url, type: result.resource_type || sf.type });
      }

      let musicTrackId = null;
      if (selectedMusic) {
        setPublishStatus("Attaching audio track...");
        let trackPayload = selectedMusic;
        if (selectedMusic.isCustomUpload && selectedMusic.file) {
          const uploadedAudio = await uploadToR2(
            selectedMusic.file,
            selectedMusic.file.type || "audio/mpeg",
            (pct) => {
              if (totalUploads > 0) {
                const overall = Math.round(((completedUploads + pct / 100) / totalUploads) * 85);
                setUploadProgress(Math.max(15, overall));
              }
            }
          );
          trackPayload = {
            ...selectedMusic,
            previewUrl: uploadedAudio.url,
          };
        }
        musicTrackId = await createMusicTrack(trackPayload);
      }

      setUploadProgress(92);
      setPublishStatus("Publishing to VibeFlow...");

      const res = await api.post("/posts", {
        post: {
          title: titleTrimmed,
          content: buildComposedContent(),
          category: form.category,
          tags: finalTags,
          media_files: mediaFiles,
          ...(musicTrackId ? { music_track_id: musicTrackId } : {}),
        },
      });

      setUploadProgress(100);
      const newPost = res.data.data.post;

      try {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // ignore
      }

      if (accompanimentRef.current) {
        accompanimentRef.current.pause();
      }

      showToast({
        title: "Post published!",
        message: "Your post is now live.",
        link: `/posts/${newPost.uuid}`,
        linkText: "Click to view your post",
        type: "success",
        duration: 8000,
      });

      navigate("/feed", { state: { newPost }, replace: true });
    } catch (err) {
      const apiErrors = err.response?.data?.errors;
      const errMsg = apiErrors
        ? Object.values(apiErrors).flat().join(", ")
        : err.response?.data?.message || "Upload failed. Please check your connection and try again.";
      setError(errMsg);
      setPublishStatus("");
      setUploadProgress(0);
      showToast({
        title: "Publish failed",
        message: errMsg,
        type: "error",
        duration: 6000,
      });
    } finally {
      isSubmittingRef.current = false;
      setLoading(false);
    }
  };

  const authorName = user?.username || "Creator";
  const authorAvatar =
    user?.avatar_url ||
    `https://ui-avatars.com/api/?name=${encodeURIComponent(authorName)}&background=0d9488&color=fff&bold=true`;
  const activeVisibilityMeta =
    VISIBILITY_OPTIONS.find((v) => v.id === visibility) || VISIBILITY_OPTIONS[0];
  const currentSlide = selectedFiles[previewSlide] || null;
  const normalizedLinkPreview = linkUrl.trim()
    ? /^https?:\/\//i.test(linkUrl.trim())
      ? linkUrl.trim()
      : `https://${linkUrl.trim()}`
    : "";

  return (
    <div className="relative min-h-[calc(100vh-3.5rem)] bg-slate-50 dark:bg-[#07070b] text-gray-900 dark:text-gray-100 pb-28 md:pb-12 overflow-x-hidden">
      {/* Ambient studio gradients */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="hidden dark:block absolute -top-28 -left-24 w-[420px] h-[420px] rounded-full bg-cyan-500/10 blur-[120px]" />
        <div className="hidden dark:block absolute top-1/3 -right-24 w-[420px] h-[420px] rounded-full bg-purple-600/12 blur-[130px]" />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-3 sm:px-6 pt-4 sm:pt-7">
        {/* Top bar */}
        <div className="flex items-center justify-between gap-3 mb-5">
          <Link
            to="/feed"
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium bg-white/80 dark:bg-white/[0.05] border border-gray-200 dark:border-white/10 text-gray-700 dark:text-gray-200 hover:border-cyan-400/50 hover:text-cyan-600 dark:hover:text-cyan-300 transition backdrop-blur-md"
          >
            <FiArrowLeft size={15} />
            Back to Feed
          </Link>

          <div className="hidden sm:flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            VibeFlow Creator Studio
          </div>
        </div>

        {/* Saved Draft Banner */}
        {savedDraftAvailable && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-sm">
            <span className="text-cyan-800 dark:text-cyan-200 font-medium">
              You have an unsaved post draft on this device.
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRestoreDraft}
                className="px-3 py-1 rounded-lg text-xs font-semibold bg-cyan-500 text-white hover:bg-cyan-600 transition"
              >
                Restore Draft
              </button>
              <button
                type="button"
                onClick={handleDiscardDraft}
                className="px-3 py-1 rounded-lg text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-black/5 dark:hover:bg-white/10 transition"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Two-column Desktop Studio / Stacked Mobile Studio */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.16fr)_minmax(380px,0.84fr)] gap-6 lg:gap-7 items-start">
          {/* LEFT COLUMN — POST COMPOSER */}
          <form
            onSubmit={handleSubmit}
            className="bg-white/95 dark:bg-[#0B0D14]/90 backdrop-blur-xl rounded-2xl border border-gray-200/80 dark:border-white/10 shadow-xl shadow-black/5 dark:shadow-[0_20px_70px_rgba(0,0,0,0.6)] p-4 sm:p-6 space-y-5"
          >
            <div className="border-b border-gray-100 dark:border-white/10 pb-4">
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-gradient-to-r from-cyan-500/15 to-purple-500/15 text-cyan-600 dark:text-cyan-300 border border-cyan-500/25">
                  Creator Studio
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500 bg-clip-text text-transparent">
                Create Post
              </h1>
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
                Craft visual stories, pair soundtrack attribution, and preview your feed appearance live.
              </p>
            </div>

            {error && (
              <div className="bg-red-50 dark:bg-red-500/10 text-red-600 dark:text-red-300 px-4 py-3 rounded-xl text-xs sm:text-sm border border-red-200 dark:border-red-500/30">
                {error}
              </div>
            )}

            {/* Content Type Selector (Horizontal on Desktop & Mobile) */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2">
                Content Format
              </label>
              <div className="grid grid-cols-3 gap-2">
                {CONTENT_TYPES.map((ct) => {
                  const Icon = ct.icon;
                  const active = contentType === ct.id;
                  return (
                    <button
                      key={ct.id}
                      type="button"
                      onClick={() => setContentType(ct.id)}
                      className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-semibold border transition ${
                        active
                          ? "bg-gradient-to-r from-cyan-500/15 to-purple-500/15 text-cyan-700 dark:text-cyan-300 border-cyan-500/50 shadow-[0_0_20px_rgba(6,182,212,0.12)]"
                          : "bg-gray-50 dark:bg-white/[0.03] text-gray-600 dark:text-gray-400 border-gray-200 dark:border-white/10 hover:text-gray-900 dark:hover:text-white hover:border-gray-300 dark:hover:border-white/20"
                      }`}
                    >
                      <Icon size={15} />
                      <span>{ct.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Title + Caption Editor with Character Counters */}
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="post-title"
                    className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400"
                  >
                    Headline
                  </label>
                  <span
                    className={`text-[11px] tabular-nums ${
                      form.title.trim().length > 0 && form.title.trim().length < 3
                        ? "text-amber-500"
                        : "text-gray-400 dark:text-gray-500"
                    }`}
                  >
                    {form.title.length}/200
                  </span>
                </div>
                <input
                  id="post-title"
                  type="text"
                  maxLength={200}
                  placeholder="Give your post a compelling title..."
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-white/[0.04] border border-gray-200 dark:border-white/10 text-sm text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 outline-none focus:border-cyan-500/70 focus:ring-2 focus:ring-cyan-500/20 transition"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="post-caption"
                    className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400"
                  >
                    Caption
                  </label>
                  <span className="text-[11px] tabular-nums text-gray-400 dark:text-gray-500">
                    {form.content.length}/10000
                  </span>
                </div>
                <textarea
                  id="post-caption"
                  maxLength={10000}
                  rows={4}
                  placeholder="Share the story behind this moment..."
                  value={form.content}
                  onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
                  className="w-full px-4 py-3 rounded-xl bg-gray-50 dark:bg-white/[0.04] border border-gray-200 dark:border-white/10 text-sm text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 outline-none focus:border-cyan-500/70 focus:ring-2 focus:ring-cyan-500/20 resize-y transition"
                  required
                />
              </div>

              {contentType === "link" && (
                <div>
                  <label
                    htmlFor="post-link"
                    className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5"
                  >
                    Destination URL
                  </label>
                  <div className="relative">
                    <FiLink2
                      size={15}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyan-500"
                    />
                    <input
                      id="post-link"
                      type="text"
                      placeholder="https://example.com/article"
                      value={linkUrl}
                      onChange={(e) => setLinkUrl(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-gray-50 dark:bg-white/[0.04] border border-gray-200 dark:border-white/10 text-sm text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 outline-none focus:border-cyan-500/70 focus:ring-2 focus:ring-cyan-500/20 transition"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Media Upload Area */}
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                setIsDragging(false);
              }}
              onDrop={handleDrop}
              className="space-y-2.5"
            >
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  {contentType === "audio" ? "Cover Visuals / Audio Files" : "Media Attachments"}
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500">
                  {selectedFiles.length}/{MAX_MEDIA_FILES} · Max 100 MB each
                </span>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept={
                  contentType === "audio"
                    ? "image/*,video/*,audio/*,.mp3,.m4a,.aac,.wav,.ogg,.flac"
                    : "image/*,video/*"
                }
                multiple
                onChange={handleFileInput}
                className="hidden"
              />

              {/* Full Dropzone ONLY before media is added; afterwards collapse into a compact + Add Strip */}
              {selectedFiles.length === 0 ? (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className={`cursor-pointer rounded-2xl border border-dashed p-6 sm:p-7 text-center transition-all flex flex-col items-center justify-center gap-2 ${
                    isDragging
                      ? "border-cyan-400 bg-cyan-500/10 scale-[1.01]"
                      : "border-gray-300 dark:border-white/15 bg-gray-50/70 dark:bg-white/[0.02] hover:border-cyan-400/60 hover:bg-cyan-500/[0.04]"
                  }`}
                >
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 border border-cyan-400/30 flex items-center justify-center text-cyan-500 dark:text-cyan-300">
                    <FiUploadCloud size={21} />
                  </div>
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-100">
                    Drag & drop images or videos here
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    JPG, PNG, GIF, WEBP, MP4, MOV or WEBM ·{" "}
                    <span className="text-cyan-600 dark:text-cyan-300 font-semibold underline underline-offset-2">
                      Browse files
                    </span>
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-gray-50 dark:bg-white/[0.03] border border-gray-200 dark:border-white/10">
                    <span className="text-xs text-gray-600 dark:text-gray-300">
                      {selectedFiles.length} {selectedFiles.length === 1 ? "file" : "files"} attached (drag more anytime)
                    </span>
                    {selectedFiles.length < MAX_MEDIA_FILES && (
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-600 dark:text-cyan-300 hover:underline"
                      >
                        <FiPlus size={13} /> Add media
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5">
                    {selectedFiles.map((sf, i) => {
                      const pct = fileProgress[sf.id];
                      return (
                        <div
                          key={sf.id}
                          className="relative group aspect-square rounded-xl overflow-hidden bg-gray-100 dark:bg-zinc-900 border border-gray-200 dark:border-white/10"
                        >
                          {sf.type === "video" ? (
                            <video
                              src={sf.preview}
                              className="w-full h-full object-cover"
                              muted
                            />
                          ) : sf.type === "audio" ? (
                            <div className="w-full h-full flex flex-col items-center justify-center p-2 bg-gradient-to-br from-purple-500/20 to-cyan-500/20 text-center">
                              <FiMusic size={22} className="text-cyan-300 mb-1" />
                              <span className="text-[10px] text-white/80 line-clamp-2 break-all">
                                {sf.name}
                              </span>
                            </div>
                          ) : (
                            <img
                              src={sf.preview}
                              alt=""
                              className="w-full h-full object-cover"
                            />
                          )}

                          {sf.type === "video" && (
                            <span className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-medium">
                              <FiVideo size={10} /> Video
                            </span>
                          )}

                          <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-black/65 text-white/85 text-[9px] tabular-nums">
                            {formatFileSize(sf.size)}
                          </span>

                          {typeof pct === "number" && loading && (
                            <div className="absolute inset-0 bg-black/65 flex flex-col items-center justify-center px-2">
                              <span className="text-[11px] font-semibold text-cyan-300 tabular-nums">
                                {pct}%
                              </span>
                              <div className="w-full h-1 bg-white/20 rounded-full mt-1 overflow-hidden">
                                <div
                                  className="h-full bg-cyan-400 transition-all"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => removeFile(i)}
                            disabled={loading}
                            aria-label={`Remove ${sf.name}`}
                            className="absolute top-1.5 right-1.5 p-1.5 bg-black/70 hover:bg-black text-white rounded-full transition sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                          >
                            <FiX size={12} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {mediaNotice && (
                <p className="text-xs text-amber-600 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/25 rounded-xl px-3 py-2">
                  {mediaNotice}
                </p>
              )}
            </div>

            {/* Audio / Music Selector */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Background Audio & Music
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500">
                  Optional · Appears under timestamp
                </span>
              </div>

              {!selectedMusic ? (
                <button
                  type="button"
                  onClick={() => setShowMusicSearch(true)}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-gray-50 dark:bg-white/[0.03] border border-gray-200 dark:border-white/10 hover:border-cyan-400/50 dark:hover:border-cyan-400/50 text-sm text-gray-700 dark:text-gray-200 transition group"
                >
                  <span className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-cyan-500/15 to-purple-500/20 border border-cyan-400/25 flex items-center justify-center text-cyan-500 dark:text-cyan-300">
                      <FiMusic size={15} />
                    </span>
                    <span className="text-left">
                      <span className="block font-medium text-xs sm:text-sm">
                        Choose from VibeFlow Library or Upload Audio
                      </span>
                      <span className="block text-[11px] text-gray-400 dark:text-gray-500">
                        Search real tracks or upload your own soundtrack
                      </span>
                    </span>
                  </span>
                  <span className="text-xs font-semibold text-cyan-600 dark:text-cyan-300 group-hover:translate-x-0.5 transition-transform">
                    Browse
                  </span>
                </button>
              ) : (
                <div className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500/10 via-blue-500/5 to-purple-500/10 border border-cyan-500/30">
                  <button
                    type="button"
                    onClick={toggleMusicPreview}
                    className="relative w-10 h-10 rounded-lg overflow-hidden shrink-0 bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center text-white"
                    aria-label={musicPlaying ? "Pause selected audio" : "Play selected audio"}
                  >
                    {selectedMusic.artworkUrl && (
                      <img
                        src={selectedMusic.artworkUrl}
                        alt=""
                        className="absolute inset-0 w-full h-full object-cover opacity-70"
                      />
                    )}
                    <span className="relative z-10 w-6 h-6 rounded-full bg-black/55 flex items-center justify-center">
                      {musicPlaying ? <FiPause size={12} /> : <FiPlay size={12} className="ml-0.5" />}
                    </span>
                  </button>

                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-gray-900 dark:text-white truncate">
                      {selectedMusic.trackName}
                    </p>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate">
                      {selectedMusic.artistName}
                      {selectedMusic.durationMs
                        ? ` · ${formatDuration(selectedMusic.durationMs)}`
                        : ""}
                      {selectedMusic.isCustomUpload ? " · Uploaded" : ""}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowMusicSearch(true)}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium bg-white/80 dark:bg-white/10 text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-white/20 transition shrink-0"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={handleRemoveMusic}
                    aria-label="Remove selected audio"
                    className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-500/10 transition shrink-0"
                  >
                    <FiX size={15} />
                  </button>
                </div>
              )}

              <MusicPicker
                open={showMusicSearch}
                onClose={() => setShowMusicSearch(false)}
                onSelect={handleSelectMusic}
                selectedTrack={selectedMusic}
                allowUpload
                defaultArtist={authorName}
                defaultArtwork={user?.avatar_url || null}
              />
              <audio
                ref={accompanimentRef}
                onEnded={() => setMusicPlaying(false)}
                className="hidden"
              />
            </div>

            {/* Category & Visibility */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="post-category"
                  className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5"
                >
                  Category *
                </label>
                <select
                  id="post-category"
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-[#121622] border border-gray-200 dark:border-white/10 text-sm text-gray-900 dark:text-white outline-none focus:border-cyan-500/70 focus:ring-2 focus:ring-cyan-500/20 transition"
                  required
                >
                  <option value="">Select a category</option>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-1.5">
                  Visibility
                </label>
                <div className="grid grid-cols-3 gap-1.5 bg-gray-100 dark:bg-white/[0.04] p-1 rounded-xl border border-gray-200 dark:border-white/10">
                  {VISIBILITY_OPTIONS.map((v) => {
                    const Icon = v.icon;
                    const active = visibility === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setVisibility(v.id)}
                        className={`flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-xs font-medium transition ${
                          active
                            ? "bg-white dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 shadow-sm border border-cyan-500/30"
                            : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                        }`}
                      >
                        <Icon size={12} />
                        <span>{v.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Tags Input */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="post-tags"
                  className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400"
                >
                  Tags
                </label>
                <span className="text-[11px] text-gray-400 dark:text-gray-500 tabular-nums">
                  {tags.length}/{MAX_TAGS} · Press Enter or comma
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-50 dark:bg-white/[0.04] border border-gray-200 dark:border-white/10 focus-within:border-cyan-500/70 focus-within:ring-2 focus-within:ring-cyan-500/20 transition">
                {tags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-cyan-500/15 text-cyan-700 dark:text-cyan-300 border border-cyan-500/25"
                  >
                    #{t}
                    <button
                      type="button"
                      onClick={() => setTags((prev) => prev.filter((item) => item !== t))}
                      aria-label={`Remove tag ${t}`}
                      className="hover:text-red-400"
                    >
                      <FiX size={11} />
                    </button>
                  </span>
                ))}
                {tags.length < MAX_TAGS && (
                  <input
                    id="post-tags"
                    type="text"
                    value={tagInput}
                    maxLength={MAX_TAG_LENGTH}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val.endsWith(",")) {
                        addTag(val.slice(0, -1));
                        setTagInput("");
                      } else {
                        setTagInput(val);
                      }
                    }}
                    onKeyDown={handleTagKeyDown}
                    onBlur={() => {
                      if (tagInput.trim()) {
                        addTag(tagInput);
                        setTagInput("");
                      }
                    }}
                    placeholder={tags.length === 0 ? "e.g. synthwave, nightlife, studio" : "Add tag..."}
                    className="flex-1 min-w-[130px] bg-transparent text-sm text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 outline-none py-0.5"
                  />
                )}
              </div>
            </div>

            {/* Upload Progress Bar during publish */}
            {loading && (
              <div className="rounded-xl bg-cyan-500/10 border border-cyan-500/30 p-3 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-medium text-cyan-700 dark:text-cyan-300">
                  <span>{publishStatus || "Publishing..."}</span>
                  <span className="tabular-nums">{uploadProgress}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-gray-200 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 transition-all duration-300"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {/* Composer Action Row */}
            <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  disabled={loading}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium bg-gray-100 dark:bg-white/[0.06] text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-white/10 hover:bg-gray-200/70 dark:hover:bg-white/[0.1] disabled:opacity-50 transition"
                >
                  <FiSave size={14} />
                  Save Draft
                </button>
                <button
                  type="button"
                  onClick={handlePreviewAction}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-medium bg-gray-100 dark:bg-white/[0.06] text-gray-700 dark:text-gray-200 border border-gray-200 dark:border-white/10 hover:border-cyan-400/40 hover:text-cyan-600 dark:hover:text-cyan-300 transition"
                >
                  <FiEye size={14} />
                  Preview Post
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-3 px-6 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 via-blue-600 to-purple-600 hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-cyan-500/20"
              >
                {loading ? publishStatus || "Publishing..." : "Publish Post"}
              </button>
            </div>
          </form>

          {/* RIGHT COLUMN (DESKTOP) / BELOW COMPOSER (MOBILE) — LIVE POST PREVIEW */}
          <section
            ref={previewSectionRef}
            id="live-post-preview"
            className="lg:sticky lg:top-20 space-y-3"
          >
            <div className="flex items-center justify-between px-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Live Post Preview
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/25">
                  Realtime
                </span>
              </div>

              {/* Desktop / Mobile preview viewport toggle (visible on desktop) */}
              <div className="hidden lg:flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-white/[0.04] border border-gray-200 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setPreviewMode("desktop")}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                    previewMode === "desktop"
                      ? "bg-cyan-500/15 text-cyan-600 dark:text-cyan-300"
                      : "text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white"
                  }`}
                >
                  <FiMonitor size={13} />
                  Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode("mobile")}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                    previewMode === "mobile"
                      ? "bg-cyan-500/15 text-cyan-600 dark:text-cyan-300"
                      : "text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-white"
                  }`}
                >
                  <FiSmartphone size={13} />
                  Mobile
                </button>
              </div>
            </div>

            <div
              className={`mx-auto transition-all duration-300 ${
                previewMode === "mobile" ? "lg:max-w-[350px]" : "w-full"
              }`}
            >
              <article
                className={`relative bg-white/95 dark:bg-[#0B0D14]/95 backdrop-blur-xl rounded-2xl border p-4 shadow-xl transition-all duration-300 ${
                  previewHighlight
                    ? "border-cyan-400 ring-2 ring-cyan-400/30"
                    : "border-gray-200/80 dark:border-white/10"
                }`}
              >
                {/* Mute indicator mirrors PostCard when post has attached audio or video */}
                {(selectedMusic || selectedFiles.some((f) => f.type === "video" || f.type === "audio")) && (
                  <button
                    type="button"
                    onClick={toggleMusicPreview}
                    aria-label={musicPlaying ? "Mute preview audio" : "Unmute preview audio"}
                    className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-black/55 hover:bg-black/75 text-white flex items-center justify-center transition z-10"
                  >
                    {musicPlaying ? <FiVolume2 size={14} /> : <FiVolumeX size={14} />}
                  </button>
                )}

                {/* Author Metadata Header */}
                <div className="flex items-start gap-3 pr-10">
                  <img
                    src={authorAvatar}
                    alt={authorName}
                    className="w-10 h-10 rounded-full object-cover ring-2 ring-cyan-500/30 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-sm text-gray-900 dark:text-white truncate">
                        {authorName}
                      </span>
                      {user?.is_verified && (
                        <img
                          src="/images/vibeflow_verified2.png"
                          alt="Verified"
                          className="w-4 h-4 shrink-0"
                        />
                      )}
                      {form.category && (
                        <span className="text-[11px] font-medium text-cyan-600 dark:text-cyan-300 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded-full">
                          {form.category}
                        </span>
                      )}
                    </div>

                    {/* Timestamp + Visibility */}
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                      Just now · {activeVisibilityMeta.label}
                    </p>

                    {/* CRITICAL: Audio metadata DIRECTLY underneath timestamp — never a separate audio card */}
                    {selectedMusic && (
                      <p className="flex items-center gap-1.5 text-xs text-cyan-600 dark:text-cyan-300 font-medium mt-1 truncate">
                        <span aria-hidden="true">♫</span>
                        <span className="truncate">
                          {selectedMusic.trackName} · {selectedMusic.artistName}
                        </span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Post Title & Caption */}
                <div className="mt-3 space-y-1.5">
                  {form.title.trim() && (
                    <h2 className="text-sm sm:text-base font-bold text-gray-900 dark:text-white leading-snug break-words">
                      {form.title.trim()}
                    </h2>
                  )}
                  <p className="text-sm text-gray-700 dark:text-gray-200 whitespace-pre-wrap break-words leading-relaxed">
                    {form.content.trim() ? (
                      form.content
                    ) : (
                      <span className="text-gray-400 dark:text-gray-500 italic">
                        Your post caption will appear here as you write...
                      </span>
                    )}
                  </p>

                  {contentType === "link" && normalizedLinkPreview && (
                    <div className="mt-2 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-gray-100 dark:bg-white/[0.05] border border-gray-200 dark:border-white/10 text-xs">
                      <span className="flex items-center gap-2 text-cyan-600 dark:text-cyan-300 truncate font-medium">
                        <FiLink2 size={13} className="shrink-0" />
                        <span className="truncate">{getDisplayDomain(normalizedLinkPreview)}</span>
                      </span>
                      <FiExternalLink size={13} className="text-gray-400 shrink-0" />
                    </div>
                  )}

                  {tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {tags.map((t) => (
                        <span
                          key={t}
                          className="text-xs font-medium text-cyan-600 dark:text-cyan-400"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* ACTUAL MEDIA PREVIEW ONLY (never contains audio title/card inside or below) */}
                <div className="mt-3">
                  {currentSlide ? (
                    <div className="relative rounded-xl overflow-hidden bg-slate-100/70 dark:bg-zinc-900/50 backdrop-blur-xl border border-gray-200 dark:border-white/10 flex items-center justify-center min-h-[220px]">
                      {currentSlide.type === "video" ? (
                        <>
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-br from-slate-200/80 via-white/55 to-cyan-100/60 dark:from-zinc-900/85 dark:via-slate-900/75 dark:to-cyan-950/60 backdrop-blur-2xl pointer-events-none"
                          />
                          <video
                            key={currentSlide.preview}
                            src={currentSlide.preview}
                            controls
                            playsInline
                            className="relative z-10 w-full max-h-[380px] object-contain mx-auto"
                          />
                        </>
                      ) : currentSlide.type === "audio" ? (
                        <>
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-br from-cyan-500/15 via-slate-900/75 to-purple-500/20 backdrop-blur-2xl pointer-events-none"
                          />
                          <div className="relative z-10 py-10 px-4 flex flex-col items-center justify-center text-center">
                            <FiMusic size={28} className="text-cyan-400 mb-2" />
                            <span className="text-xs text-white/85 truncate max-w-full">
                              {currentSlide.name}
                            </span>
                          </div>
                        </>
                      ) : (
                        <>
                          <img
                            src={currentSlide.preview}
                            alt=""
                            aria-hidden="true"
                            className="absolute inset-0 w-full h-full object-cover scale-125 blur-2xl opacity-75 dark:opacity-55 saturate-150 pointer-events-none select-none"
                          />
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-white/30 dark:bg-zinc-950/40 backdrop-blur-xl pointer-events-none"
                          />
                          <img
                            src={currentSlide.preview}
                            alt="Post media preview"
                            className="relative z-10 w-full max-h-[380px] object-contain mx-auto"
                          />
                        </>
                      )}

                      {selectedFiles.length > 1 && (
                        <>
                          <span className="absolute top-2.5 left-2.5 z-20 px-2 py-0.5 rounded-full bg-black/55 backdrop-blur-md text-white text-[11px] font-medium tabular-nums">
                            {previewSlide + 1} / {selectedFiles.length}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewSlide((s) =>
                                s === 0 ? selectedFiles.length - 1 : s - 1
                              )
                            }
                            aria-label="Previous media"
                            className="absolute left-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition backdrop-blur-md"
                          >
                            <FiChevronLeft size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewSlide((s) =>
                                s === selectedFiles.length - 1 ? 0 : s + 1
                              )
                            }
                            aria-label="Next media"
                            className="absolute right-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition backdrop-blur-md"
                          >
                            <FiChevronRight size={16} />
                          </button>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-gray-200 dark:border-white/10 bg-gray-50/70 dark:bg-white/[0.02] py-8 px-4 text-center">
                      <FiImage size={22} className="mx-auto text-gray-400 dark:text-gray-600 mb-1.5" />
                      <p className="text-xs text-gray-400 dark:text-gray-500">
                        No media attached — add photos or videos to preview them here
                      </p>
                    </div>
                  )}
                </div>

                {/* Engagement Bar */}
                <div className="mt-3.5 pt-3 border-t border-gray-100 dark:border-white/10 flex items-center justify-between text-gray-500 dark:text-gray-400">
                  <div className="flex items-center gap-5">
                    <span className="inline-flex items-center gap-1.5 text-xs">
                      <FiHeart size={16} /> 0
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs">
                      <FiMessageCircle size={16} /> 0
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs">
                      <FiShare2 size={15} />
                    </span>
                  </div>
                  <span className="inline-flex items-center text-xs">
                    <FiBookmark size={16} />
                  </span>
                </div>
              </article>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
