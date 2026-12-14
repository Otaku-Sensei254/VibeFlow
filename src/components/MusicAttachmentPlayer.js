import { useState, useRef, useEffect, useCallback, useId } from "react";
import { FiMusic, FiVolume2, FiVolumeX } from "react-icons/fi";
import { getPersistedMuted, setPersistedMuted, subscribeMutedPref } from "../utils/mediaPrefs";

// --- Autoplay coordination -------------------------------------------------
// Only one music chip may sound at a time: whichever is most visible in the
// viewport (like useVideoAutoplay's threshold, but audible-safe).
const visibleMap = new Map(); // instanceId -> intersection ratio
const listeners = new Set();
let activeId = null;

function recomputeActive() {
  let best = null;
  let bestRatio = 0;
  for (const [id, ratio] of visibleMap) {
    if (ratio > bestRatio) {
      best = id;
      bestRatio = ratio;
    }
  }
  if (best !== activeId) {
    activeId = best;
    listeners.forEach((fn) => fn(activeId));
  }
}

function setVisible(id, ratio) {
  if (ratio >= 0.5) visibleMap.set(id, ratio);
  else visibleMap.delete(id);
  recomputeActive();
}

function subscribeActive(fn) {
  listeners.add(fn);
  fn(activeId);
  return () => listeners.delete(fn);
}

// Inline player for the track accompanying a post/current. Playback is
// automatic; the feed's shared mute setting controls its volume.
// With `autoplay`, plays when it becomes the most-visible chip in the
// viewport and pauses when scrolled away (browser autoplay rules may
// defer the first play until the user's first click/keypress).
export default function MusicAttachmentPlayer({ musicTrack, variant = "light", loop = false, autoplay = false, compact = false, defaultMuted = true, muted, showMuteControl = false, alwaysPlay = false, onMuteChange }) {
  const audioRef = useRef(null);
  const rootRef = useRef(null);
  const instanceId = useId();
  const [playing, setPlaying] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [isMuted, setIsMuted] = useState(() => muted !== undefined ? muted : getPersistedMuted(defaultMuted));
  const desiredRef = useRef(false);
  const tryPlayRef = useRef(null);

  const tryPlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.loop = loop;
    audio
      .play()
      .then(() => setPlaying(true))
      .catch((err) => {
        setPlaying(false);
        // NotAllowedError: no user activation yet — retry on first interaction.
        if (err?.name === "NotAllowedError") {
          const retry = () => {
            if (desiredRef.current) tryPlayRef.current?.();
          };
          ["pointerdown", "keydown", "touchstart"].forEach((t) =>
            document.addEventListener(t, retry, { once: true, passive: true })
          );
        }
      });
  }, [loop]);

  useEffect(() => {
    tryPlayRef.current = tryPlay;
  }, [tryPlay]);

  useEffect(() => {
    if (muted !== undefined) {
      setIsMuted(muted);
      return undefined;
    }
    return subscribeMutedPref(setIsMuted);
  }, [muted]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.muted = isMuted;
  }, [isMuted]);

  useEffect(() => {
    setPlaying(false);
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, [musicTrack?.audio_url]);

  useEffect(() => () => audioRef.current?.pause(), []);

  // Track viewport visibility when autoplay is on.
  useEffect(() => {
    if (!autoplay || alwaysPlay) return undefined;
    const el = rootRef.current;
    if (!el) return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setVisible(instanceId, entry.intersectionRatio);
      },
      { threshold: [0, 0.5, 0.75, 1] }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      setVisible(instanceId, 0);
    };
  }, [autoplay, alwaysPlay, instanceId, musicTrack?.audio_url]);

  // Follow the coordinator's active chip.
  useEffect(() => {
    if (!autoplay || alwaysPlay) return undefined;
    return subscribeActive((active) => setIsActive(active === instanceId));
  }, [autoplay, alwaysPlay, instanceId]);

  // Play/pause to match desired state.
  useEffect(() => {
    desiredRef.current = autoplay && (alwaysPlay || isActive);
    if (!autoplay) return;
    const audio = audioRef.current;
    if (!audio) return;
    if (desiredRef.current && !document.hidden) {
      tryPlay();
    } else if (!audio.paused) {
      audio.pause();
    }
  }, [autoplay, alwaysPlay, isActive, tryPlay, musicTrack?.audio_url]);

  // Pause in background tabs, resume on return if still the active chip.
  useEffect(() => {
    if (!autoplay) return undefined;
    const onVisibility = () => {
      const audio = audioRef.current;
      if (!audio) return;
      if (document.hidden) audio.pause();
      else if (desiredRef.current) tryPlay();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [autoplay, tryPlay]);

  if (!musicTrack?.audio_url) return null;

  const dark = variant === "dark";

  if (compact) {
    return (
      <div ref={rootRef} className="flex items-center gap-1.5 min-w-0 text-xs text-tide-600 dark:text-tide-400">
        <FiMusic size={12} className="shrink-0" aria-hidden="true" />
        <span className="font-medium truncate">{musicTrack.title || "Music"}</span>
        {musicTrack.artist && <span className="truncate text-gray-400 dark:text-gray-500">· {musicTrack.artist}</span>}
        {showMuteControl && (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              const nextMuted = !isMuted;
              setPersistedMuted(nextMuted);
              onMuteChange?.(nextMuted);
            }}
            aria-label={isMuted ? "Unmute post audio" : "Mute post audio"}
            title={isMuted ? "Unmute post audio" : "Mute post audio"}
            className="shrink-0 p-1 rounded-full text-gray-400 hover:text-tide-600 dark:hover:text-tide-300 transition-colors"
          >
            {isMuted ? <FiVolumeX size={14} /> : <FiVolume2 size={14} />}
          </button>
        )}
        <audio
          ref={audioRef}
          src={musicTrack.audio_url}
          muted={isMuted}
          loop={loop}
          preload={autoplay ? "metadata" : "none"}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onEnded={() => setPlaying(false)}
        />
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      className={`relative flex items-center gap-3.5 px-3 py-3 rounded-2xl overflow-hidden ${
        dark
          ? "bg-white/10 backdrop-blur-md text-white"
          : "bg-gradient-to-r from-tide-50 via-cyan-50/70 to-flow-50 dark:from-tide-950/70 dark:via-cyan-950/35 dark:to-flow-950/60 border border-tide-200/70 dark:border-tide-800/70 text-gray-900 dark:text-gray-100 shadow-sm"
      }`}
    >
      {musicTrack.cover_art ? (
        <img src={musicTrack.cover_art} alt="" className="w-12 h-12 rounded-xl object-cover shrink-0 shadow-sm ring-1 ring-black/5 dark:ring-white/10" />
      ) : (
        <span className={`w-12 h-12 rounded-xl shrink-0 flex items-center justify-center ${dark ? "bg-white/10" : "bg-tide-100 dark:bg-tide-900/40"}`}>
          <FiMusic size={20} className="text-tide-500" />
        </span>
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-1">
          <FiMusic size={11} className="text-tide-500 shrink-0" />
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-tide-600 dark:text-tide-400">Post sound</span>
        </div>
        <p className="text-sm font-semibold truncate leading-tight">{musicTrack.title || "Music"}</p>
        <p className={`text-xs truncate mt-0.5 ${dark ? "text-white/60" : "text-gray-500 dark:text-gray-400"}`}>{musicTrack.artist || "Audio attached to this post"}</p>
      </div>
      <div className="flex items-center gap-1 shrink-0 pl-2" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={`${playing ? "animate-pulse" : ""} w-1 rounded-full ${dark ? "bg-white/70" : "bg-tide-500/75"}`}
            style={{ height: `${8 + [4, 10, 6, 12, 5][i]}px`, animationDelay: `${i * 0.12}s` }}
          />
        ))}
      </div>
      <button
        type="button"
        onClick={() => {
          const nextMuted = !isMuted;
          setPersistedMuted(nextMuted);
          onMuteChange?.(nextMuted);
        }}
        aria-label={isMuted ? "Unmute this and following posts" : "Mute this and following posts"}
        title={isMuted ? "Unmute this and following posts" : "Mute this and following posts"}
        className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center transition-colors ${dark ? "bg-white/10 text-white hover:bg-white/20" : "bg-white/80 dark:bg-zinc-900/70 text-gray-500 dark:text-gray-300 hover:text-tide-600 dark:hover:text-tide-300 shadow-sm"}`}
      >
        {isMuted ? <FiVolumeX size={16} /> : <FiVolume2 size={16} />}
      </button>
      <audio
        ref={audioRef}
        src={musicTrack.audio_url}
        muted={isMuted}
        loop={loop}
        preload={autoplay ? "metadata" : "none"}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />
    </div>
  );
}
