"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const START_EVENT = "navigation-progress:start";
const MAX_DURATION_MS = 8_000;

/**
 * Panggil sebelum router.push()/router.replace() untuk navigasi programatik.
 */
export function startNavigationProgress() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(START_EVENT));
}

function isInternalNavigation(event: MouseEvent, anchor: HTMLAnchorElement) {
  if (
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey ||
    (anchor.target && anchor.target !== "_self") ||
    anchor.hasAttribute("download") ||
    anchor.origin !== window.location.origin
  ) {
    return false;
  }

  return (
    anchor.pathname !== window.location.pathname ||
    anchor.search !== window.location.search
  );
}

export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentLocation = `${pathname}?${searchParams.toString()}`;

  const currentLocationRef = useRef(currentLocation);
  currentLocationRef.current = currentLocation;

  // Lokasi saat navigasi dimulai. null = tidak sedang navigasi.
  const [startLocation, setStartLocation] = useState<string | null>(null);

  // Masih di lokasi awal = masih loading. Berubah (termasuk redirect) = selesai.
  const isNavigating =
    startLocation !== null && startLocation === currentLocation;

  useEffect(() => {
    if (startLocation !== null && startLocation !== currentLocation) {
      setStartLocation(null);
    }
  }, [currentLocation, startLocation]);

  // Safety net: navigasi batal, atau redirect kembali ke lokasi yang sama.
  useEffect(() => {
    if (startLocation === null) return;

    const timeoutId = window.setTimeout(
      () => setStartLocation(null),
      MAX_DURATION_MS,
    );

    return () => window.clearTimeout(timeoutId);
  }, [startLocation]);

  useEffect(() => {
    function start() {
      setStartLocation((prev) => prev ?? currentLocationRef.current);
    }

    function handleClick(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const anchor = target.closest("a");
      if (
        !(anchor instanceof HTMLAnchorElement) ||
        !isInternalNavigation(event, anchor)
      ) {
        return;
      }

      start();
    }

    document.addEventListener("click", handleClick, true);
    window.addEventListener("popstate", start);
    window.addEventListener(START_EVENT, start);

    return () => {
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener("popstate", start);
      window.removeEventListener(START_EVENT, start);
    };
  }, []);

  if (!isNavigating) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px] overflow-hidden bg-[#175c9c]/15"
      role="status"
      aria-label="Memuat halaman"
      aria-live="polite"
    >
      <div className="h-full w-2/5 bg-[#175c9c] motion-safe:animate-[navigation-progress_1.2s_ease-in-out_infinite]" />
    </div>
  );
}
