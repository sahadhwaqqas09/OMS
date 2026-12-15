"use client";

import React, { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ProductCard } from "./ProductCard";
import type { Product } from "@/lib/types";

export function ProductCarouselGrid({
  products,
  perSlide = 4,
}: {
  products: Product[];
  perSlide?: number;
}) {
  const [slideIndex, setSlideIndex] = useState(0);

  const totalSlides = Math.max(1, Math.ceil(products.length / perSlide));

  useEffect(() => {
    if (slideIndex >= totalSlides) {
      setSlideIndex(0);
    }
  }, [totalSlides, slideIndex]);

  const start = slideIndex * perSlide;
  const visible = products.slice(start, start + perSlide);

  return (
    <div>
      {/* Slide Controls Bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border border-[#C5A46D]/45 bg-[#F5EBDD]/55 px-4 py-2.5">
        <span className="text-[11px] uppercase tracking-[0.2em] text-[#21102F]">
          Slide {slideIndex + 1} of {totalSlides} · Showing {visible.length} of {products.length}
        </span>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={totalSlides <= 1}
            onClick={() => setSlideIndex((i) => (i - 1 + totalSlides) % totalSlides)}
            aria-label="Previous 4 perfumes"
            className="inline-flex items-center gap-1 border border-[#35134F] bg-[#FFFDF8] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#35134F] transition-colors hover:bg-[#35134F] hover:text-[#FFFDF8] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Prev
          </button>
          <button
            type="button"
            disabled={totalSlides <= 1}
            onClick={() => setSlideIndex((i) => (i + 1) % totalSlides)}
            aria-label="Next 4 perfumes"
            className="inline-flex items-center gap-1 border border-[#35134F] bg-[#35134F] px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#FFFDF8] transition-colors hover:bg-[#21102F] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* 4 Perfumes per Slide: 2x2 on Mobile, 4x1 on Desktop */}
      <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
        {visible.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      {totalSlides > 1 && (
        <div className="mt-5 flex items-center justify-center gap-2">
          {Array.from({ length: totalSlides }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setSlideIndex(idx)}
              aria-label={`Go to slide ${idx + 1}`}
              className={`h-2.5 border transition-colors ${
                idx === slideIndex
                  ? "w-8 border-[#35134F] bg-[#35134F]"
                  : "w-2.5 border-[#C5A46D] bg-[#FFFDF8] hover:bg-[#C5A46D]"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
