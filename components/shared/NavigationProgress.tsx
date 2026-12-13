"use client";

import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

function isInternalNavigation(event: MouseEvent, anchor: HTMLAnchorElement) {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey &&
    !anchor.target &&
    !anchor.hasAttribute("download") &&
    anchor.origin === window.location.origin &&
    anchor.pathname !== window.location.pathname
  );
}

export function NavigationProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentLocation = `${pathname}?${searchParams.toString()}`.replace(
    /\?$/,
    "",
  );
  const [navigationTarget, setNavigationTarget] = useState<string | null>(null);
  const isNavigating =
    navigationTarget !== null && navigationTarget !== currentLocation;

  useEffect(() => {
    if (navigationTarget === null || navigationTarget === currentLocation) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setNavigationTarget(null);
    }, 10_000);

    return () => window.clearTimeout(timeoutId);
  }, [currentLocation, navigationTarget]);

  useEffect(() => {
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

      setNavigationTarget(`${anchor.pathname}${anchor.search}`);
    }

    function handlePopState() {
      setNavigationTarget(
        `${window.location.pathname}${window.location.search}`,
      );
    }

    document.addEventListener("click", handleClick, true);
    window.addEventListener("popstate", handlePopState);

    return () => {
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  if (!isNavigating) return null;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-0.75 overflow-hidden bg-[#175c9c]/15"
      role="status"
      aria-label="Memuat halaman"
      aria-live="polite"
    >
      <div className="h-full w-2/5 bg-[#175c9c] motion-safe:animate-[navigation-progress_1.2s_ease-in-out_infinite]" />
    </div>
  );
}
