import { useState, useRef, useEffect, useCallback } from "react";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";

import CustomVideoPlayer from "./CustomVideoPlayer";

function VideoSlide({ src, isVisible, defaultMuted, muted, onMuteChange }) {
  const playerRef = useRef(null);
  const observerRef = useRef(null);

  useEffect(() => {
    const el = playerRef.current;
    if (!el) return;

    observerRef.current = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && isVisible) {
          el.play().catch((err) => {
            if (err?.name === "NotAllowedError" && !el.muted) {
              el.muted = true;
              el.play().catch(() => {});
            }
          });
        } else {
          el.pause();
        }
      },
      { threshold: 0.5 }
    );
    observerRef.current.observe(el);

    return () => observerRef.current?.disconnect();
  }, [isVisible]);

  if (!src) {
    return (
      <div className="w-full max-h-[32rem] flex items-center justify-center bg-black/5 dark:bg-black/20 rounded-xl">
        <span className="text-xs text-gray-400">No video</span>
      </div>
    );
  }

  return (
    <CustomVideoPlayer
      ref={playerRef}
      src={src}
      autoPlay={false}
      useAutoplay={false}
      initialMuted={defaultMuted}
      muted={muted}
      onMuteChange={onMuteChange}
      className="w-full max-h-[32rem] !bg-transparent"
    />
  );
}

export default function MediaCarousel({ files: allFiles, defaultMuted, muted, onMuteChange }) {
  // Music accompaniment (audio entries carrying music_track_id) is not a
  // slide — it renders via MusicAttachmentPlayer next to the media.
  const files = (allFiles || []).filter((f) => !f.music_track_id);
  const [current, setCurrent] = useState(0);
  const [showArrows, setShowArrows] = useState(false);
  const touchStart = useRef(null);

  const prev = useCallback(() => {
    setCurrent((c) => (c > 0 ? c - 1 : files.length - 1));
  }, [files.length]);

  const next = useCallback(() => {
    setCurrent((c) => (c < files.length - 1 ? c + 1 : 0));
  }, [files.length]);

  const onTouchStart = (e) => {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const onTouchEnd = (e) => {
    if (!touchStart.current) return;
    const dx = e.changedTouches[0].clientX - touchStart.current.x;
    const dy = e.changedTouches[0].clientY - touchStart.current.y;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 50) {
      if (dx > 0) prev();
      else next();
    }
    touchStart.current = null;
  };

  const hasMultiple = files.length > 1;

  if (!files.length) return null;

  return (
    <div
      className="relative rounded-xl overflow-hidden bg-slate-100/70 dark:bg-zinc-900/50 backdrop-blur-xl select-none"
      onMouseEnter={() => setShowArrows(true)}
      onMouseLeave={() => setShowArrows(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <div
        className="flex items-stretch transition-transform duration-300 ease-out"
        style={{ transform: `translateX(-${current * 100}%)` }}
      >
        {files.map((file, i) => {
          const isVideo =
            file.type === "video" ||
            Boolean(file.url?.match(/\.(mp4|mov|webm|m4v)$/i));
          const isAudio = file.type === "audio";
          return (
            <div
              key={i}
              className="relative min-w-0 w-full shrink-0 flex items-center justify-center overflow-hidden"
            >
              {isVideo ? (
                <>
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-br from-slate-200/80 via-white/55 to-cyan-100/60 dark:from-zinc-900/85 dark:via-slate-900/75 dark:to-cyan-950/60 backdrop-blur-2xl pointer-events-none"
                  />
                  <div className="relative z-10 w-full flex items-center justify-center">
                    <VideoSlide
                      src={file.url}
                      isVisible={i === current}
                      defaultMuted={defaultMuted}
                      muted={muted}
                      onMuteChange={onMuteChange}
                    />
                  </div>
                </>
              ) : isAudio ? (
                <>
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-br from-cyan-500/15 via-slate-900/75 to-purple-500/20 backdrop-blur-2xl pointer-events-none"
                  />
                  <div className="relative z-10 p-6 w-full flex items-center justify-center">
                    <audio src={file.url} controls className="w-full max-w-md" />
                  </div>
                </>
              ) : (
                <>
                  {/* Ambient glassified backdrop from the image itself to eliminate flat black gaps */}
                  <img
                    src={file.url}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover scale-125 blur-2xl opacity-75 dark:opacity-55 saturate-150 pointer-events-none select-none"
                    draggable={false}
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-white/30 dark:bg-zinc-950/40 backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] pointer-events-none"
                  />
                  <img
                    src={file.url}
                    alt=""
                    className="relative z-10 w-full max-h-[32rem] object-contain drop-shadow-sm"
                    draggable={false}
                  />
                </>
              )}
            </div>
          );
        })}
      </div>

      {hasMultiple && (
        <>
          <button
            onClick={prev}
            className={`absolute left-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/80 dark:bg-gray-900/80 backdrop-blur-md text-gray-700 dark:text-gray-300 flex items-center justify-center shadow-md hover:bg-white dark:hover:bg-gray-900 transition-all duration-200 ${
              showArrows ? "opacity-100" : "opacity-0"
            }`}
          >
            <FiChevronLeft size={18} />
          </button>
          <button
            onClick={next}
            className={`absolute right-2 top-1/2 -translate-y-1/2 z-20 w-8 h-8 rounded-full bg-white/80 dark:bg-gray-900/80 backdrop-blur-md text-gray-700 dark:text-gray-300 flex items-center justify-center shadow-md hover:bg-white dark:hover:bg-gray-900 transition-all duration-200 ${
              showArrows ? "opacity-100" : "opacity-0"
            }`}
          >
            <FiChevronRight size={18} />
          </button>
        </>
      )}

      {hasMultiple && (
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 flex gap-1.5 px-2 py-1 rounded-full bg-black/25 backdrop-blur-md">
          {files.map((_, i) => (
            <button
              key={i}
              onClick={() => setCurrent(i)}
              className={`w-2 h-2 rounded-full transition-all duration-200 ${
                i === current
                  ? "bg-white w-4 shadow-md"
                  : "bg-white/60 hover:bg-white/80"
              }`}
            />
          ))}
        </div>
      )}

      {hasMultiple && (
        <div className="absolute top-2 right-2 z-20 px-2 py-0.5 rounded-full bg-black/45 backdrop-blur-md text-white text-xs font-medium">
          {current + 1}/{files.length}
        </div>
      )}
    </div>
  );
}
