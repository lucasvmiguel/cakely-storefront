import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "~/i18n";
import { productImage, productSrcSet, stopSkeleton } from "~/lib/images";

export function ProductGallery({ images, title }: { images: string[]; title: string }) {
  const { m } = useI18n();
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(false);
  const touchX = useRef<number | null>(null);
  const count = images.length;
  const go = (d: number) => setActive((i) => (i + d + count) % count);

  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoom(false);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  });

  if (!count) return <div className="aspect-[4/5] w-full rounded-[2rem] bg-muted" />;

  return (
    <div className="flex gap-4">
      {count > 1 && (
        <div className="hidden flex-col gap-3 md:flex">
          {images.map((src, i) => (
            <button
              key={src}
              type="button"
              onClick={() => setActive(i)}
              aria-label={m.gallery.show(i + 1)}
              className={`skeleton size-20 overflow-hidden rounded-2xl border-2 ${i === active ? "border-primary" : "border-transparent opacity-70 hover:opacity-100"}`}
            >
              <img ref={stopSkeleton} src={productImage(src, 160)} alt="" width={80} height={80} className="size-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}

      <div className="group relative flex-1">
        <div
          className="skeleton w-full cursor-zoom-in overflow-hidden rounded-[2rem]"
          style={{ paddingBottom: "125%" }}
          onClick={() => setZoom(true)}
          onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX.current == null) return;
            const dx = e.changedTouches[0].clientX - touchX.current;
            if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
            touchX.current = null;
          }}
        >
          {images.map((src, i) => (
            <img
              key={src}
              ref={stopSkeleton}
              src={productImage(src, 960)}
              srcSet={productSrcSet(src, [480, 640, 960, 1280])}
              sizes="(min-width: 768px) 50vw, 100vw"
              alt={i === 0 ? title : `${title} — ${m.gallery.image(i + 1)}`}
              loading={i === 0 ? "eager" : "lazy"}
              className={`absolute inset-0 size-full object-cover transition-opacity duration-300 ${i === active ? "opacity-100" : "opacity-0"}`}
            />
          ))}
        </div>
        {count > 1 && (
          <>
            <button
              type="button"
              aria-label={m.gallery.next}
              onClick={() => go(1)}
              className="absolute right-3 top-1/2 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full border bg-white/90 opacity-0 transition-opacity group-hover:opacity-100 md:flex"
            >
              <ChevronRight className="size-5" />
            </button>
            <span className="absolute bottom-3 left-3 rounded-full bg-white px-2.5 py-1 text-xs font-medium">
              {active + 1} / {count}
            </span>
            <div className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-muted md:hidden">
              <div className="h-full bg-primary transition-all" style={{ width: `${((active + 1) / count) * 100}%` }} />
            </div>
          </>
        )}
      </div>

      {/* Rendered on <body>: the gallery column is sticky, which would otherwise
          trap the viewer underneath the header and the product details. */}
      {zoom &&
        createPortal(
          <div role="dialog" aria-modal="true" aria-label={title} className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90" onClick={() => setZoom(false)}>
            {/* Fixed 4:5 box (the gallery's ratio) so the viewer doesn't resize as the photo loads. */}
            <div
              key={images[active]}
              className="skeleton aspect-[4/5] w-[min(92vw,72vh)] overflow-hidden rounded-[2rem] [&[data-loaded]]:bg-transparent"
              onClick={(e) => e.stopPropagation()}
            >
              <img ref={stopSkeleton} src={productImage(images[active], 1600)} alt={title} className="absolute inset-0 size-full object-contain" />
            </div>
            <button type="button" aria-label={m.gallery.close} className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20">
              <X className="size-5" />
            </button>
            {count > 1 && (
              <>
                <button type="button" aria-label={m.gallery.previous} onClick={(e) => { e.stopPropagation(); go(-1); }} className="absolute left-4 flex size-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20">
                  <ChevronLeft className="size-5" />
                </button>
                <button type="button" aria-label={m.gallery.next} onClick={(e) => { e.stopPropagation(); go(1); }} className="absolute right-4 flex size-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20">
                  <ChevronRight className="size-5" />
                </button>
              </>
            )}
          </div>,
          document.body,
        )}
    </div>
  );
}
