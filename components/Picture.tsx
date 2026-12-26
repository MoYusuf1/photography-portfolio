import type { Photo } from "@/lib/content";

export const Picture = ({ photo, sizes, eager, className, crop }: { photo: Photo; sizes: string; eager?: boolean; className?: string; crop?: boolean }) => (
  // The sizes come ready from Sanity, so the image service of Next.js has nothing to do.
  // eslint-disable-next-line @next/next/no-img-element
  <img
    className={className}
    src={photo.src}
    srcSet={photo.srcSet}
    sizes={sizes}
    width={photo.w}
    height={photo.h}
    alt={photo.alt}
    loading={eager ? "eager" : "lazy"}
    decoding="async"
    style={crop ? { objectPosition: photo.at } : undefined}
  />
);
