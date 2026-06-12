"use client";

import Image, { type ImageProps } from "next/image";

import { cloudinaryLoader } from "./cloudinaryLoader";

const CLOUDINARY_BASE_URL = "https://res.cloudinary.com";

export type CustomImageProps = ImageProps & {
  disableAutoFormat?: boolean;
  forceDefaultLoader?: boolean;
};

/**
 * Picks the Next.js loader from the source:
 * - static imports → default loader
 * - local paths (/) or already on Cloudinary → default loader
 * - other remote URLs → Cloudinary fetch (media-proxy, S3, etc.)
 */
export function ImageWithCustomLoader({
  disableAutoFormat = false,
  forceDefaultLoader = false,
  ...props
}: CustomImageProps) {
  const defaultSizes = props.width || props.height ? undefined : "100vw";

  if (typeof props.src !== "string") {
    return (
      <Image {...props} sizes={props.fill && !props.sizes ? defaultSizes : props.sizes} />
    );
  }

  const useDefaultLoader =
    props.src.startsWith("/") ||
    forceDefaultLoader ||
    props.src.startsWith(CLOUDINARY_BASE_URL);

  if (useDefaultLoader) {
    return (
      <Image {...props} sizes={props.fill && !props.sizes ? defaultSizes : props.sizes} />
    );
  }

  return (
    <Image
      {...props}
      loader={(loaderProps) =>
        props.loader ? props.loader(loaderProps) : cloudinaryLoader(disableAutoFormat, loaderProps)
      }
      sizes={props.fill && !props.sizes ? defaultSizes : props.sizes}
    />
  );
}
