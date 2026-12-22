"use client";
import { useEffect, useRef } from "react";
import { useMediaQuery } from "@/hooks/use-media-query";
export function PreviewVideo({
  src,
  poster,
  label,
  controls = false,
}: {
  src: string;
  poster?: string;
  label: string;
  controls?: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)", true);
  useEffect(() => {
    const video = ref.current!;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) video.pause();
      else if (!reduced && !controls) void video.play().catch(() => {});
    });
    observer.observe(video);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [controls, reduced, src]);
  return (
    <video
      aria-label={label}
      ref={ref}
      className={"size-full " + (controls ? "object-contain" : "object-cover")}
      muted
      playsInline
      loop={!controls}
      controls={controls}
      preload="none"
      poster={poster}
      src={src}
    />
  );
}
