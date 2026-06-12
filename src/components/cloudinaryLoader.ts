import type { ImageLoaderProps } from "next/image";

const normalizeSrc = (src: string): string => {
  const normalized = src[0] === "/" ? src.slice(1) : src;
  return encodeURIComponent(normalized);
};

export function cloudinaryLoader(
  disableAutoFormat: boolean,
  { src, width, quality }: ImageLoaderProps,
): string {
  const params = ["f_auto", "c_limit", `w_${width}`, `q_${quality || "auto"}`];
  if (disableAutoFormat) {
    params.shift();
  }
  const paramsString = `${params.join(",")}/`;
  return `https://res.cloudinary.com/art-blocks/image/fetch/${paramsString}${normalizeSrc(src)}`;
}
