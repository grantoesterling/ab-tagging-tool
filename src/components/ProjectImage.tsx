"use client";

import Image from "next/image";

type Props = {
  src: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
};

export function ProjectImage({ src, alt, sizes = "200px", priority }: Props) {
  if (!src) return <div className="project-image project-image-empty" aria-hidden />;
  return (
    <div className="project-image">
      <Image src={src} alt={alt} fill sizes={sizes} priority={priority} />
    </div>
  );
}
