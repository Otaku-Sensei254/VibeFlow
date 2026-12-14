import { useEffect, useRef, useState } from "react";

export default function useVideoAutoplay(videoEl, { threshold = 0.6, enabled = true } = {}) {
  const [isVisible, setIsVisible] = useState(false);
  const observerRef = useRef(null);

  useEffect(() => {
    if (!enabled) return undefined;
    const el = typeof videoEl === "function" ? null : videoEl?.current || videoEl;
    if (!el) return undefined;

    observerRef.current = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
        if (entry.isIntersecting) {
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
      { threshold }
    );

    observerRef.current.observe(el);
    return () => observerRef.current?.disconnect();
  }, [videoEl, threshold, enabled]);

  return isVisible;
}
