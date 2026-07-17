"use client";

import { Expand } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

export function PropertyGallery({
  images,
  alt,
}: {
  images: string[];
  alt: string;
}) {
  const [lightbox, setLightbox] = useState<number | null>(null);

  if (images.length === 0) {
    return (
      <div className="flex aspect-video w-full items-center justify-center rounded-xl bg-muted text-muted-foreground">
        No photos yet
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-xl">
        <button
          type="button"
          className="group relative col-span-4 row-span-2 aspect-video overflow-hidden sm:col-span-2 sm:row-span-2"
          onClick={() => setLightbox(0)}
        >
          <Image
            src={images[0]}
            alt={alt}
            fill
            sizes="(max-width: 640px) 100vw, 50vw"
            priority
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </button>
        {images.slice(1, 5).map((image, i) => (
          <button
            key={image}
            type="button"
            className="group relative hidden aspect-square overflow-hidden sm:block"
            onClick={() => setLightbox(i + 1)}
          >
            <Image
              src={image}
              alt={`${alt} photo ${i + 2}`}
              fill
              sizes="25vw"
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
            {i === 3 && images.length > 5 && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-medium text-white">
                <Expand className="mr-1.5 size-4" />+{images.length - 5} more
              </div>
            )}
          </button>
        ))}
      </div>

      <Dialog
        open={lightbox !== null}
        onOpenChange={(open) => !open && setLightbox(null)}
      >
        <DialogContent className="max-w-4xl border-none bg-transparent p-0 shadow-none">
          <DialogTitle className="sr-only">{alt}</DialogTitle>
          {lightbox !== null && (
            <div className="flex flex-col gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={images[lightbox]}
                alt={alt}
                className="max-h-[80svh] w-full rounded-lg object-contain"
              />
              <div className="flex snap-x gap-2 overflow-x-auto pb-1">
                {images.map((image, i) => (
                  <button
                    key={image}
                    type="button"
                    onClick={() => setLightbox(i)}
                    className={`relative h-16 w-24 shrink-0 snap-start overflow-hidden rounded-md border-2 ${
                      i === lightbox ? "border-primary" : "border-transparent"
                    }`}
                  >
                    <Image src={image} alt="" fill sizes="96px" className="object-cover" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
