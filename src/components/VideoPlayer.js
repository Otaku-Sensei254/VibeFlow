import { forwardRef, useRef, useEffect, useState, useImperativeHandle } from "react";
import { FiPlay, FiVolume2, FiVolumeX, FiLoader, FiVideoOff } from "react-icons/fi";
import useVideoAutoplay from "../hooks/useVideoAutoplay";
import { getMediaUrl } from "../utils/media";
import { getPersistedMuted, setPersistedMuted, subscribeMutedPref } from "../utils/mediaPrefs";

function formatTime(seconds) {
  if (!seconds || isNaN(seconds)) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

const VideoPlayer = forwardRef(function VideoPlayer(
  {
    src,
    poster,
    initialMuted,
    muted,
    autoPlay = false,
    loop = false,
    playsInline = true,
    useAutoplay = true,
    onMuteChange,
    onLoadedData,
    onError,
    className = "",
  },
  ref
) {
  const videoRef = useRef(null);
  const resolvedSrc = getMediaUrl(src);
  const resolvedPoster = poster ? getMediaUrl(poster) : undefined;
  const effectiveMutedProp =
    muted !== undefined ? muted : getPersistedMuted(initialMuted !== undefined ? initialMuted : true);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(effectiveMutedProp);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [hasVideoTrack, setHasVideoTrack] = useState(true);
  const [hasError, setHasError] = useState(false);

  useImperativeHandle(ref, () => videoRef.current, []);

  // Custom hook for visibility-based autoplay
  useVideoAutoplay(videoRef, { threshold: 0.6, enabled: useAutoplay });

  useEffect(() => {
    setIsLoading(true);
    setHasVideoTrack(true);
    setHasError(false);
    setCurrentTime(0);
    setDuration(0);
  }, [resolvedSrc]);

  useEffect(() => {
    if (muted !== undefined) {
      setIsMuted(muted);
    }
  }, [muted]);

  useEffect(() => {
    if (muted !== undefined) return undefined;
    return subscribeMutedPref((nextMuted) => {
      setIsMuted(nextMuted);
    });
  }, [muted]);

  // Event listeners for video state
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;

    const handlePlay = () => setIsPlaying(true);
    const handlePause = () => setIsPlaying(false);
    const handleLoadedMetadata = () => {
      setDuration(video.duration || 0);
      if (video.videoWidth === 0 || video.videoHeight === 0) {
        setHasVideoTrack(false);
      } else {
        setHasVideoTrack(true);
      }
    };
    const handleLoadedData = (e) => {
      setIsLoading(false);
      if (video.videoWidth > 0 && video.videoHeight > 0) {
        setHasVideoTrack(true);
      }
      onLoadedData?.(e);
    };
    const handleTimeUpdate = () => setCurrentTime(video.currentTime);
    const handleCanPlay = () => setIsLoading(false);
    const handlePlaying = () => setIsLoading(false);
    const handleVolumeChange = () => setIsMuted(video.muted);
    const handleError = (e) => {
      setIsLoading(false);
      setHasError(true);
      onError?.(e);
    };

    video.addEventListener("play", handlePlay);
    video.addEventListener("pause", handlePause);
    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    video.addEventListener("loadeddata", handleLoadedData);
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("canplay", handleCanPlay);
    video.addEventListener("playing", handlePlaying);
    video.addEventListener("volumechange", handleVolumeChange);
    video.addEventListener("error", handleError);

    return () => {
      video.removeEventListener("play", handlePlay);
      video.removeEventListener("pause", handlePause);
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      video.removeEventListener("loadeddata", handleLoadedData);
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("canplay", handleCanPlay);
      video.removeEventListener("playing", handlePlaying);
      video.removeEventListener("volumechange", handleVolumeChange);
      video.removeEventListener("error", handleError);
    };
  }, [onLoadedData, onError]);

  // Keep video.muted in sync with state (handles any external mutations)
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted]);

  const togglePlayPause = (e) => {
    if (e) e.stopPropagation();
    if (!videoRef.current) return;

    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play().catch(() => {});
    }
  };

  const toggleMute = (e) => {
    e.stopPropagation();
    if (videoRef.current) {
      const newMuted = !isMuted;
      videoRef.current.muted = newMuted;
      setIsMuted(newMuted);
      setPersistedMuted(newMuted);
      onMuteChange?.(newMuted);
    }
  };

  const handleProgressClick = (e) => {
    e.stopPropagation();
    if (!videoRef.current || duration === 0) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const percentage = Math.max(0, Math.min(1, clickX / rect.width));
    videoRef.current.currentTime = percentage * duration;
  };

  if (!resolvedSrc) {
    return (
      <div className={`relative w-full min-h-[180px] flex items-center justify-center bg-black/10 dark:bg-black/30 ${className}`}>
        <span className="text-xs text-gray-400">No video source</span>
      </div>
    );
  }

  const fillsHeight = /\bh-full\b|\binset-0\b/.test(className);

  return (
    <div
      className={`relative w-full ${
        fillsHeight ? "h-full" : "min-h-[200px]"
      } flex items-center justify-center bg-black group cursor-pointer overflow-hidden ${className}`}
    >
      {/* Video element */}
      <video
        ref={videoRef}
        src={resolvedSrc}
        poster={resolvedPoster}
        muted={isMuted}
        autoPlay={autoPlay}
        loop={loop}
        playsInline={playsInline}
        preload="metadata"
        className={
          fillsHeight
            ? "w-full h-full object-contain"
            : "w-full h-auto max-h-[32rem] block object-contain"
        }
        onClick={togglePlayPause}
      />

      {/* Fallback when video codec is unsupported / audio-only track */}
      {!isLoading && (!hasVideoTrack || hasError) && (
        <div
          onClick={togglePlayPause}
          className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-zinc-950/90 text-zinc-300 px-4 text-center"
        >
          <FiVideoOff size={26} className="text-zinc-400" />
          <p className="text-xs font-medium">
            {hasError ? "Could not load video" : "Video codec not supported in this browser (audio only)"}
          </p>
        </div>
      )}

      {/* Loading indicator */}
      {isLoading && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
          <FiLoader className="animate-spin text-white" size={24} />
        </div>
      )}

      {/* Play icon overlay (when paused) */}
      {!isPlaying && !isLoading && hasVideoTrack && !hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
          <div className="w-14 h-14 rounded-full bg-black/55 backdrop-blur-sm flex items-center justify-center">
            <FiPlay className="text-white ml-0.5" size={28} />
          </div>
        </div>
      )}

      {/* Mute button */}
      <button
        type="button"
        onClick={toggleMute}
        className="absolute top-3 right-3 z-20 p-2 rounded-full bg-black/50 backdrop-blur-sm text-white hover:bg-black/70 transition-all pointer-events-auto"
        aria-label={isMuted ? "Unmute" : "Mute"}
      >
        {isMuted ? <FiVolumeX size={18} /> : <FiVolume2 size={18} />}
      </button>

      {/* Progress bar */}
      {duration > 0 && (
        <div
          className="absolute bottom-2 left-2 right-2 z-20 h-1.5 bg-white/25 rounded-full cursor-pointer"
          onClick={handleProgressClick}
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-flow-500 to-coral-500"
            style={{ width: `${(currentTime / duration) * 100}%` }}
          />
          <div className="absolute -top-5 left-0 text-white text-[11px] font-medium px-1.5 py-0.5 bg-black/65 rounded pointer-events-none">
            {formatTime(currentTime)}
          </div>
        </div>
      )}
    </div>
  );
});

export default VideoPlayer;
