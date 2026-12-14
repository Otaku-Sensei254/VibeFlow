import { useState, useEffect, useRef, useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../../utils/api";
import { getMediaUrl } from "../../utils/media";
import { getPostMusic } from "../../utils/music";
import waveLogo from "../../components/images/VibeFlow Neon Wave Logo.png";
import {
  FiSearch, FiX, FiLoader, FiUsers, FiGrid, FiImage,
  FiTag, FiFilter, FiPlay, FiHeart, FiMessageCircle,
  FiLayers, FiChevronDown, FiCheck, FiMusic
} from "react-icons/fi";
import { GiBigWave } from "react-icons/gi";

const TABS = [
  { key: "all", label: "All Results", icon: FiGrid, type: "all" },
  { key: "posts", label: "Posts", icon: FiImage, type: "standard" },
  { key: "currents", label: "Currents", icon: GiBigWave, type: "current" },
  { key: "users", label: "Users", icon: FiUsers, type: null },
  { key: "tags", label: "Tags", icon: FiTag, type: null },
];

const CATEGORIES = [
  "Tech", "Drama", "Action", "Music", "Fitness", "Sports",
  "Science", "Fashion", "Food", "Politics", "Comedy", "Nature",
];

const FALLBACK_POPULAR = ["Tech", "Music", "VibeFlow", "Fitness", "Drama"];

const SORT_OPTIONS = [
  { value: "relevant", label: "Most Relevant" },
  { value: "recent", label: "Most Recent" },
  { value: "likes", label: "Most Liked" },
  { value: "views", label: "Most Viewed" },
];

function SearchThumbnailCard({ post, forceCurrent = false }) {
  const firstMedia = post.media_files?.[0];
  const mediaUrl = firstMedia?.url ? getMediaUrl(firstMedia.url) : "";
  const isCurrent = forceCurrent || post.content_type === "current";
  const isVideo =
    isCurrent ||
    firstMedia?.type === "video" ||
    Boolean(mediaUrl.match(/\.(mp4|mov|webm|m4v)$/i));
  const mediaCount = post.media_files?.length || 0;

  return (
    <Link
      to={isCurrent ? `/currents/${post.uuid}` : `/posts/${post.uuid}`}
      aria-label={post.title || post.content || "View post"}
      className="group relative block mb-2.5 sm:mb-3.5 break-inside-avoid overflow-hidden rounded-xl sm:rounded-2xl bg-white dark:bg-[#0B0B0F] border border-zinc-200/80 dark:border-white/[0.08] shadow-sm dark:shadow-lg dark:shadow-black/50 hover:border-cyan-400/70 dark:hover:border-cyan-400/50 hover:shadow-cyan-500/15 transition-all duration-300"
    >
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
              <div className="absolute top-2.5 right-2.5 z-10 w-7 h-7 rounded-full bg-black/65 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-lg">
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

          {isCurrent && (
            <div className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/65 backdrop-blur-md border border-cyan-400/35 text-[10px] font-semibold text-cyan-300">
              <GiBigWave size={10} />
              Current
            </div>
          )}

          {mediaCount > 1 && (
            <div className="absolute bottom-2.5 right-2.5 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-[10px] font-semibold text-zinc-100">
              <FiLayers size={10} />
              {mediaCount}
            </div>
          )}
        </div>
      ) : (
        <div className="relative min-h-[145px] sm:min-h-[170px] p-4 sm:p-5 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-cyan-50/80 via-white to-fuchsia-50/70 dark:from-[#0b1522] dark:via-[#0B0B0F] dark:to-[#1a0b22]">
          <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(circle_at_top_right,rgba(34,211,238,0.14),transparent_55%)]" />
          {isCurrent && (
            <span className="relative z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-[10px] font-semibold text-cyan-600 dark:text-cyan-300">
              <GiBigWave size={10} />
              Current
            </span>
          )}
          <p className="relative z-10 text-xs sm:text-sm font-medium text-zinc-800 dark:text-zinc-200/90 line-clamp-5 leading-relaxed text-center">
            {post.title || post.content || "Post"}
          </p>
        </div>
      )}

      {/* Minimal hover-only desktop overlay */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 hidden sm:flex items-end justify-center pb-3.5 gap-5">
        <span className="flex items-center gap-1.5 text-white text-xs font-semibold drop-shadow">
          <FiHeart size={14} className="text-cyan-300" /> {post.likes_count || 0}
        </span>
        <span className="flex items-center gap-1.5 text-white text-xs font-semibold drop-shadow">
          <FiMessageCircle size={14} className="text-zinc-200" /> {post.comments_count || 0}
        </span>
      </div>
    </Link>
  );
}

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const qParam = searchParams.get("q") || "";
  const [query, setQuery] = useState(qParam);
  const appliedRef = useRef(qParam);
  const [tab, setTab] = useState("all");
  const [category, setCategory] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState("relevant");
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef(null);
  const [posts, setPosts] = useState([]);
  const [users, setUsers] = useState([]);
  const [trendingTags, setTrendingTags] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  // Sync input when q arrives from outside (e.g. Feed search redirect)
  useEffect(() => {
    if (qParam !== appliedRef.current) {
      appliedRef.current = qParam;
      setQuery(qParam);
    }
  }, [qParam]);

  // Debounce typing into URL query params
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed === appliedRef.current) return undefined;
    const timer = setTimeout(() => {
      appliedRef.current = trimmed;
      setSearchParams(trimmed ? { q: trimmed } : {}, { replace: true });
    }, 300);
    return () => clearTimeout(timer);
  }, [query, setSearchParams]);

  // Fetch trending tags for Popular Searches & Tags tab
  useEffect(() => {
    api
      .get("/feed/tags")
      .then((res) => setTrendingTags(res.data.data?.tags || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!sortOpen) return undefined;
    const handlePointerDown = (e) => {
      if (sortRef.current && !sortRef.current.contains(e.target)) {
        setSortOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setSortOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [sortOpen]);

  const activeTabObj = TABS.find((t) => t.key === tab) || TABS[0];
  const activeTabType = activeTabObj.type;

  const fetchPosts = async (pageNum, type, q, cat) => {
    const params = { q, type, page: pageNum, per_page: 20 };
    if (cat) params.category = cat;
    const res = await api.get("/feed/posts/search", { params });
    return res.data.data;
  };

  useEffect(() => {
    let cancelled = false;
    setPage(1);
    setLoading(true);

    const load = async () => {
      try {
        const jobs = [];
        if (tab === "all" || tab === "users") {
          jobs.push(
            api
              .get("/users/search", { params: { q: qParam } })
              .then((res) => {
                if (!cancelled) setUsers(res.data.data?.users || []);
              })
              .catch(() => {
                if (!cancelled) setUsers([]);
              })
          );
        } else {
          setUsers([]);
        }

        if (activeTabType) {
          jobs.push(
            fetchPosts(1, activeTabType, qParam, category)
              .then((data) => {
                if (cancelled) return;
                setPosts(data.posts || []);
                setHasMore(Boolean(data.has_more));
              })
              .catch(() => {
                if (!cancelled) {
                  setPosts([]);
                  setHasMore(false);
                }
              })
          );
        } else {
          setPosts([]);
          setHasMore(false);
        }

        await Promise.all(jobs);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [qParam, tab, activeTabType, category]);

  const loadMore = async () => {
    if (!activeTabType) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const data = await fetchPosts(nextPage, activeTabType, qParam, category);
      setPosts((prev) => [...prev, ...(data.posts || [])]);
      setPage(nextPage);
      setHasMore(Boolean(data.has_more));
    } catch {}
    setLoadingMore(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    appliedRef.current = trimmed;
    setSearchParams(trimmed ? { q: trimmed } : {}, { replace: true });
  };

  const handleQuickSearch = (term) => {
    setQuery(term);
    appliedRef.current = term;
    setSearchParams(term ? { q: term } : {}, { replace: true });
    if (tab === "tags") setTab("all");
  };

  const sortedPosts = useMemo(() => {
    if (sortBy === "relevant") return posts;
    const copy = [...posts];
    if (sortBy === "likes") {
      return copy.sort((a, b) => (b.likes_count || 0) - (a.likes_count || 0));
    }
    if (sortBy === "views") {
      return copy.sort((a, b) => (b.view_count || 0) - (a.view_count || 0));
    }
    return copy.sort(
      (a, b) => new Date(b.inserted_at || 0) - new Date(a.inserted_at || 0)
    );
  }, [posts, sortBy]);

  const popularChips = useMemo(() => {
    if (trendingTags.length > 0) {
      return trendingTags.slice(0, 5).map((t) => t.name);
    }
    return FALLBACK_POPULAR;
  }, [trendingTags]);

  const showUsersSection = tab === "users" || (tab === "all" && Boolean(qParam.trim()) && users.length > 0);
  const showThumbnailGrid = tab === "all" || tab === "posts" || tab === "currents";
  const showTagsView = tab === "tags";
  const nothingFound =
    !loading &&
    !showTagsView &&
    (showThumbnailGrid ? sortedPosts.length === 0 : true) &&
    (tab === "users" ? users.length === 0 : !qParam.trim() || users.length === 0);

  return (
    <div className="min-h-[calc(100dvh-3.5rem)] bg-slate-50 dark:bg-[#07070b] text-zinc-900 dark:text-zinc-100 pb-24 overflow-x-clip">
      {/* Neon Hero Overlay */}
      <section className="relative overflow-hidden border-b border-zinc-200/80 dark:border-white/[0.08] bg-gradient-to-br from-cyan-50 via-white to-fuchsia-50 dark:from-[#04121e] dark:via-[#07070c] dark:to-[#190622]">
        {/* Ambient neon wave glows */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-20 w-72 h-72 sm:w-96 sm:h-96 rounded-full bg-cyan-400/20 dark:bg-cyan-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -right-16 w-72 h-72 sm:w-96 sm:h-96 rounded-full bg-fuchsia-400/20 dark:bg-fuchsia-600/20 blur-3xl"
        />

        {/* Full-Hero Wave Logo Background Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 overflow-hidden"
        >
          <img
            src={waveLogo}
            alt=""
            className="w-full h-full object-cover object-center sm:object-right opacity-25 dark:opacity-40 mix-blend-multiply dark:mix-blend-screen dark:invert dark:hue-rotate-180 scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-white/90 via-white/75 to-white/35 dark:hidden" />
          <div className="hidden dark:block absolute inset-0 bg-gradient-to-r from-[#060711]/90 via-[#060711]/65 to-[#060711]/25" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-50/90 via-transparent to-transparent dark:hidden" />
          <div className="hidden dark:block absolute inset-0 bg-gradient-to-t from-[#07070b] via-transparent to-[#060711]/40" />
        </div>

        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pt-7 sm:pt-10 pb-6">
          <div className="max-w-2xl">
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] text-zinc-900 dark:text-white">
              Search on{" "}
              <span className="bg-gradient-to-r from-cyan-500 via-sky-500 to-fuchsia-500 dark:from-cyan-400 dark:via-sky-400 dark:to-fuchsia-500 bg-clip-text text-transparent">
                VibeFlow
              </span>
            </h1>
            <p className="mt-2 text-xs sm:text-sm text-zinc-600 dark:text-zinc-300/90">
              Find posts, currents, users, tags, and more...
            </p>
          </div>

          {/* Glowing Pill Search Bar */}
          <form onSubmit={handleSubmit} className="mt-5 max-w-3xl">
            <div className="flex items-center gap-2 p-1.5 pl-4 rounded-full bg-white/95 dark:bg-black/55 backdrop-blur-xl border border-cyan-500/40 dark:border-cyan-400/45 shadow-[0_0_26px_-6px_rgba(6,182,212,0.45)] focus-within:border-cyan-400 focus-within:shadow-[0_0_32px_-4px_rgba(34,211,238,0.6)] transition-all">
              <FiSearch className="text-zinc-400 dark:text-zinc-400 shrink-0" size={18} />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search anything..."
                className="flex-1 min-w-0 bg-transparent text-sm sm:text-base text-zinc-900 dark:text-white placeholder-zinc-400 dark:placeholder-zinc-500 focus:outline-none py-1.5"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => handleQuickSearch("")}
                  aria-label="Clear search"
                  className="w-7 h-7 rounded-full bg-zinc-100 dark:bg-white/10 hover:bg-zinc-200 dark:hover:bg-white/20 text-zinc-500 dark:text-zinc-300 flex items-center justify-center shrink-0 transition-colors"
                >
                  <FiX size={14} />
                </button>
              )}
              <button
                type="submit"
                aria-label="Submit search"
                className="w-10 h-10 rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-fuchsia-500 text-white flex items-center justify-center shrink-0 shadow-lg shadow-cyan-500/30 hover:brightness-110 active:scale-95 transition-all"
              >
                <FiSearch size={17} />
              </button>
            </div>
          </form>

          {/* Popular Searches */}
          <div className="mt-4 max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-600 dark:text-zinc-300 mb-2.5">
              <span className="inline-flex w-5 h-5 rounded-full bg-gradient-to-tr from-fuchsia-500 to-cyan-400 items-center justify-center text-white text-[10px]">
                <GiBigWave size={11} />
              </span>
              <span>Popular Searches:</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {popularChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => handleQuickSearch(chip)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all ${
                    qParam.toLowerCase() === chip.toLowerCase()
                      ? "bg-cyan-500/15 border-cyan-400 text-cyan-700 dark:text-cyan-300"
                      : "bg-white/80 dark:bg-white/[0.06] border-zinc-200 dark:border-white/10 text-zinc-700 dark:text-zinc-200 hover:border-cyan-400/60"
                  }`}
                >
                  <FiSearch size={11} className="text-zinc-400 dark:text-zinc-400" />
                  <span>{chip}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Tabs + Filters Bar */}
      <div className="sticky top-14 z-30 bg-white/90 dark:bg-[#07070b]/90 backdrop-blur-xl border-b border-zinc-200/80 dark:border-white/[0.08]">
        <div className="max-w-5xl mx-auto px-3 sm:px-6">
          <div
            className="flex items-center gap-1 overflow-x-auto scrollbar-hide"
            role="tablist"
            aria-label="Search categories"
          >
            {TABS.map((t) => {
              const active = tab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setTab(t.key)}
                  className={`relative shrink-0 inline-flex items-center gap-2 px-3.5 sm:px-4 py-3 text-xs sm:text-sm font-semibold transition-colors ${
                    active
                      ? "text-cyan-600 dark:text-cyan-300"
                      : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
                  }`}
                >
                  <t.icon size={15} />
                  <span>{t.label}</span>
                  {active && (
                    <span className="absolute inset-x-2.5 bottom-0 h-[2px] rounded-full bg-gradient-to-r from-cyan-400 to-teal-400 shadow-[0_0_12px_rgba(34,211,238,0.85)]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-5xl mx-auto px-3 sm:px-6 pt-3.5">
        {/* Filters & Sort Row */}
        {showThumbnailGrid && (
          <div className="mb-4">
            <div className="flex items-center justify-between gap-3 py-2 px-3 rounded-xl bg-white dark:bg-white/[0.03] border border-zinc-200/80 dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className={`inline-flex items-center gap-2 text-xs sm:text-sm font-semibold transition-colors ${
                  showFilters || category
                    ? "text-cyan-600 dark:text-cyan-300"
                    : "text-zinc-700 dark:text-zinc-200 hover:text-cyan-500"
                }`}
              >
                <FiFilter size={14} />
                <span>Filters{category ? `: ${category}` : ""}</span>
              </button>

              <div className="flex items-center gap-2">
                <span className="text-xs text-zinc-500 dark:text-zinc-400 hidden sm:inline">
                  Sort By:
                </span>
                <div className="relative" ref={sortRef}>
                  <button
                    type="button"
                    onClick={() => setSortOpen((v) => !v)}
                    aria-haspopup="listbox"
                    aria-expanded={sortOpen}
                    aria-label="Sort results by"
                    className={`inline-flex items-center gap-2 pl-3.5 pr-3 py-1.5 rounded-full text-xs font-semibold border transition-all ${
                      sortOpen
                        ? "bg-white dark:bg-white/[0.1] border-cyan-400/70 text-cyan-700 dark:text-cyan-300 shadow-[0_0_16px_-4px_rgba(34,211,238,0.5)]"
                        : "bg-zinc-100/90 dark:bg-white/[0.06] hover:bg-zinc-200/70 dark:hover:bg-white/[0.1] border-zinc-200 dark:border-white/15 text-zinc-800 dark:text-zinc-100"
                    }`}
                  >
                    <span>
                      {(SORT_OPTIONS.find((o) => o.value === sortBy) || SORT_OPTIONS[0]).label}
                    </span>
                    <FiChevronDown
                      size={13}
                      className={`text-zinc-400 transition-transform duration-200 ${
                        sortOpen ? "rotate-180 text-cyan-400" : ""
                      }`}
                    />
                  </button>

                  {sortOpen && (
                    <div
                      role="listbox"
                      aria-label="Sort options"
                      className="absolute right-0 mt-2 w-44 z-40 rounded-2xl bg-white/95 dark:bg-[#0c0d14]/95 backdrop-blur-xl border border-zinc-200 dark:border-white/15 shadow-xl dark:shadow-[0_14px_34px_rgba(0,0,0,0.75)] p-1.5"
                    >
                      {SORT_OPTIONS.map((opt) => {
                        const selected = sortBy === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="option"
                            aria-selected={selected}
                            onClick={() => {
                              setSortBy(opt.value);
                              setSortOpen(false);
                            }}
                            className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-left transition-colors ${
                              selected
                                ? "bg-cyan-500/15 text-cyan-700 dark:text-cyan-300"
                                : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.07] hover:text-zinc-900 dark:hover:text-white"
                            }`}
                          >
                            <span>{opt.label}</span>
                            {selected && (
                              <FiCheck size={13} className="text-cyan-500 dark:text-cyan-400 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {showFilters && (
              <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
                <button
                  type="button"
                  onClick={() => setCategory("")}
                  className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                    !category
                      ? "bg-gradient-to-r from-cyan-500 to-teal-500 text-white"
                      : "bg-zinc-200/70 dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-white/10"
                  }`}
                >
                  All Categories
                </button>
                {CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(c === category ? "" : c)}
                    className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                      category === c
                        ? "bg-gradient-to-r from-cyan-500 to-teal-500 text-white"
                        : "bg-zinc-200/70 dark:bg-white/[0.06] text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-white/10"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Users Results (Users tab, or compact horizontal strip on All when searching) */}
        {showUsersSection && users.length > 0 && (
          <div className="mb-5">
            {tab === "all" ? (
              <div className="flex items-center gap-2.5 overflow-x-auto pb-1 scrollbar-hide">
                {users.map((u) => (
                  <Link
                    key={u.id}
                    to={`/profile/${u.username}`}
                    className="shrink-0 inline-flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-white dark:bg-[#0B0B0F] border border-zinc-200/80 dark:border-white/10 hover:border-cyan-400/50 transition-all"
                  >
                    <img
                      src={
                        u.avatar_url
                          ? getMediaUrl(u.avatar_url)
                          : `https://ui-avatars.com/api/?name=${u.username}&background=0d9488&color=fff`
                      }
                      alt=""
                      className="w-8 h-8 rounded-full object-cover ring-1 ring-cyan-400/30"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-zinc-900 dark:text-white truncate max-w-[120px]">
                        {u.username}
                      </p>
                      <p className="text-[10px] text-cyan-600 dark:text-cyan-400">@{u.username}</p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {users.map((u) => (
                  <Link
                    key={u.id}
                    to={`/profile/${u.username}`}
                    className="flex items-center gap-3 p-3.5 rounded-2xl bg-white dark:bg-[#0B0B0F] border border-zinc-200/80 dark:border-white/10 hover:border-cyan-400/50 transition-all"
                  >
                    <img
                      src={
                        u.avatar_url
                          ? getMediaUrl(u.avatar_url)
                          : `https://ui-avatars.com/api/?name=${u.username}&background=0d9488&color=fff`
                      }
                      alt=""
                      className="w-11 h-11 rounded-full object-cover ring-1 ring-cyan-400/30 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-900 dark:text-white truncate">
                        {u.username}
                      </p>
                      {u.bio ? (
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-1">
                          {u.bio}
                        </p>
                      ) : (
                        <p className="text-xs text-cyan-600 dark:text-cyan-400">@{u.username}</p>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tags View */}
        {showTagsView && (
          <div className="py-2">
            {trendingTags.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-200 dark:border-white/10 bg-white/80 dark:bg-[#0B0B0F]/70 py-14 text-center">
                <FiTag className="mx-auto text-zinc-400 mb-2" size={24} />
                <p className="text-sm text-zinc-500 dark:text-zinc-400">No tags available yet</p>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2.5">
                {trendingTags.map((t) => (
                  <button
                    key={t.name}
                    type="button"
                    onClick={() => handleQuickSearch(t.name)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white dark:bg-[#0B0B0F] border border-zinc-200/80 dark:border-white/10 hover:border-cyan-400/60 transition-all"
                  >
                    <span className="text-sm font-semibold text-cyan-600 dark:text-cyan-300">
                      #{t.name}
                    </span>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                      {t.count}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Posts & Currents Thumbnail-Only Masonry Grid */}
        {showThumbnailGrid && (
          <>
            {loading && sortedPosts.length === 0 ? (
              <div className="columns-2 md:columns-3 lg:columns-4 gap-2.5 sm:gap-3.5">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <div
                    key={i}
                    className={`mb-2.5 sm:mb-3.5 break-inside-avoid rounded-xl sm:rounded-2xl bg-zinc-200/70 dark:bg-white/[0.06] animate-pulse ${
                      i % 2 === 0 ? "h-44" : "h-32"
                    }`}
                  />
                ))}
              </div>
            ) : (
              <>
                <div className="columns-2 md:columns-3 lg:columns-4 gap-2.5 sm:gap-3.5">
                  {sortedPosts.map((post) => (
                    <SearchThumbnailCard
                      key={post.uuid}
                      post={post}
                      forceCurrent={tab === "currents"}
                    />
                  ))}
                </div>

                {hasMore && (
                  <div className="text-center pt-5">
                    <button
                      type="button"
                      onClick={loadMore}
                      disabled={loadingMore}
                      className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white dark:bg-white/[0.06] border border-zinc-200 dark:border-white/15 text-xs sm:text-sm font-semibold text-zinc-800 dark:text-zinc-100 hover:border-cyan-400/60 transition-all disabled:opacity-50"
                    >
                      {loadingMore && <FiLoader className="animate-spin" size={15} />}
                      Load more
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}

        {/* Empty State */}
        {nothingFound && (
          <div className="rounded-2xl border border-dashed border-zinc-200 dark:border-white/10 bg-white/80 dark:bg-[#0B0B0F]/70 py-16 px-4 text-center">
            <FiSearch className="mx-auto text-zinc-400 dark:text-zinc-500 mb-3" size={26} />
            <p className="text-zinc-900 dark:text-white text-base sm:text-lg font-bold">
              {qParam ? `No results for "${qParam}"` : "Nothing here yet"}
            </p>
            <p className="text-zinc-500 dark:text-zinc-400 text-xs sm:text-sm mt-1 max-w-sm mx-auto">
              {qParam
                ? "Try another keyword, clear filters, or pick one of the popular searches above."
                : "Posts, Currents, and users will appear here as they are shared."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
