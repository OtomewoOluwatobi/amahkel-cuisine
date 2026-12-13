"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const FAVOURITES = [
  "Bole",
  "Suya",
  "Abacha",
  "Nkwobi",
  "Pepper chicken",
  "Pepper turkey",
  "Shawarma",
  "Meat pie",
  "Pepper soup",
  "BBQ turkey/chicken",
  "Jollof rice",
  "Egusi",
  "Porridge",
  "Swallow",
];

export function FavouritesCarousel() {
  const trackRef = useRef<HTMLUListElement>(null);
  const isHovered = useRef(false);
  const isFocused = useRef(false);
  const [canScrollBack, setCanScrollBack] = useState(false);
  const [canScrollForward, setCanScrollForward] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isEngaged, setIsEngaged] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const updateScrollState = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;

    setCanScrollBack(track.scrollLeft > 1);
    setCanScrollForward(track.scrollLeft + track.clientWidth < track.scrollWidth - 1);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    updateScrollState();
    const resizeObserver = new ResizeObserver(updateScrollState);
    resizeObserver.observe(track);
    return () => resizeObserver.disconnect();
  }, [updateScrollState]);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePreference = () => {
      setReducedMotion(preference.matches);
      if (preference.matches) setIsPlaying(false);
    };

    updatePreference();
    preference.addEventListener("change", updatePreference);
    return () => preference.removeEventListener("change", updatePreference);
  }, []);

  useEffect(() => {
    if (!isPlaying || isEngaged || reducedMotion) return;

    const timer = window.setInterval(() => {
      const track = trackRef.current;
      if (!track) return;

      const maxScroll = track.scrollWidth - track.clientWidth;
      if (maxScroll <= 1) return;

      if (track.scrollLeft >= maxScroll - 2) {
        track.scrollTo({ left: 0, behavior: "smooth" });
        return;
      }

      const firstItem = track.querySelector("li");
      const distance = firstItem ? firstItem.getBoundingClientRect().width + 12 : track.clientWidth * 0.8;
      track.scrollBy({ left: Math.min(distance, maxScroll - track.scrollLeft), behavior: "smooth" });
    }, 3600);

    return () => window.clearInterval(timer);
  }, [isEngaged, isPlaying, reducedMotion]);

  const scroll = (direction: -1 | 1) => {
    const track = trackRef.current;
    if (!track) return;

    const firstItem = track.querySelector("li");
    const distance = firstItem ? firstItem.getBoundingClientRect().width + 12 : track.clientWidth * 0.8;
    track.scrollBy({
      left: direction * distance,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  };

  return (
    <section
      className="favourites-carousel border-t border-white/10"
      aria-label="Customer favourites"
      onMouseEnter={() => {
        isHovered.current = true;
        setIsEngaged(true);
      }}
      onMouseLeave={() => {
        isHovered.current = false;
        setIsEngaged(isFocused.current);
      }}
      onFocusCapture={() => {
        isFocused.current = true;
        setIsEngaged(true);
      }}
      onBlurCapture={(event) => {
        if (event.relatedTarget instanceof Node && event.currentTarget.contains(event.relatedTarget)) return;
        isFocused.current = false;
        setIsEngaged(isHovered.current);
      }}
      onPointerDown={() => setIsEngaged(true)}
      onPointerUp={() => setIsEngaged(isHovered.current || isFocused.current)}
    >
      <div className="container-page py-5 md:py-6">
        <div className="mb-3 flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-3">
            <h2 className="text-sm font-semibold text-white md:text-base">A few favourites</h2>
            <span className="hidden text-sm text-brand-200/75 sm:inline">Find something you’ll love</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="mr-1 text-xs text-brand-100/70 sm:hidden">Swipe to explore</span>
            <button
              type="button"
              className="favourites-play"
              aria-label={isPlaying ? "Pause automatic scrolling" : "Resume automatic scrolling"}
              aria-pressed={isPlaying}
              disabled={reducedMotion}
              onClick={() => setIsPlaying((playing) => !playing)}
            >
              {isPlaying ? "Pause" : "Play"}
            </button>
            <button
              type="button"
              className="favourites-arrow"
              aria-label="Scroll favourites backward"
              onClick={() => scroll(-1)}
              disabled={!canScrollBack}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
            </button>
            <button
              type="button"
              className="favourites-arrow"
              aria-label="Scroll favourites forward"
              onClick={() => scroll(1)}
              disabled={!canScrollForward}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
            </button>
          </div>
        </div>
        <ul
          ref={trackRef}
          className="favourites-track"
          onScroll={updateScrollState}
          aria-live="off"
          aria-label="Favourite Nigerian dishes"
        >
          {FAVOURITES.map((favourite) => (
            <li key={favourite} className="favourites-item">
              <span className="favourites-dot" aria-hidden="true" />
              <span>{favourite}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
