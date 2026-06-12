"use client";

import { cn } from "../lib/cn";
import { ImageWithCustomLoader } from "./ImageWithCustomLoader";

type Props = {
  src: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
};

export function ProjectImage({ src, alt, sizes = "200px", priority, className }: Props) {
  if (!src) {
    return (
      <div
        className={cn(
          "relative w-full shrink-0 aspect-square overflow-hidden border border-dashed border-line bg-bg",
          className,
        )}
        aria-hidden
      />
    );
  }

  return (
    <div
      className={cn(
        "relative w-full shrink-0 aspect-square overflow-hidden bg-panel [&_img]:object-cover",
        className,
      )}
    >
      <ImageWithCustomLoader src={src} alt={alt} fill sizes={sizes} priority={priority} />
    </div>
  );
}
