import { forwardRef } from "react";
import VideoPlayer from "./VideoPlayer";
import { getMediaUrl } from "../utils/media";

const CustomVideoPlayer = forwardRef(function CustomVideoPlayer(
  {
    src,
    poster,
    isImage = false,
    muted,
    initialMuted,
    autoPlay = true,
    loop = true,
    playsInline = true,
    useAutoplay = true,
    onMuteChange,
    onLoadedData,
    onError,
    className = "",
  },
  ref
) {
  if (isImage) {
    return (
      <img
        src={getMediaUrl(src || poster)}
        alt=""
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  return (
    <VideoPlayer
      ref={ref}
      src={src}
      poster={poster}
      initialMuted={initialMuted !== undefined ? initialMuted : muted}
      muted={muted}
      autoPlay={autoPlay}
      loop={loop}
      playsInline={playsInline}
      useAutoplay={useAutoplay}
      onMuteChange={onMuteChange}
      onLoadedData={onLoadedData}
      onError={onError}
      className={className}
    />
  );
});

export default CustomVideoPlayer;
