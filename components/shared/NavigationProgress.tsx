"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import NProgress from "nprogress";
import "nprogress/nprogress.css";

const START_EVENT = "navigation-progress:start";
const MAX_DURATION_MS = 8_000;

export function startNavigationProgress() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(START_EVENT));
  }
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
  const search = searchParams.toString();
  const currentLocation = `${pathname}?${search}`;
  const timeoutRef = useRef<number | null>(null);

  useEffect(() => {
    NProgress.configure({ showSpinner: false, speed: 400 });

    function finish() {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
      NProgress.done();
    }

    function start() {
      if (timeoutRef.current !== null) {
        window.clearTimeout(timeoutRef.current);
      }

      NProgress.start();
      timeoutRef.current = window.setTimeout(finish, MAX_DURATION_MS);
    }

    function handleClick(event: MouseEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;

      const anchor = target.closest("a");
      if (
        anchor instanceof HTMLAnchorElement &&
        isInternalNavigation(event, anchor)
      ) {
        start();
      }
    }

    function handlePopState() {
      const browserLocation = `${window.location.pathname}?${window.location.search}`;
      if (browserLocation !== currentLocation) {
        start();
      }
    }

    document.addEventListener("click", handleClick, true);
    window.addEventListener("popstate", handlePopState);
    window.addEventListener(START_EVENT, start);

    return () => {
      document.removeEventListener("click", handleClick, true);
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener(START_EVENT, start);
      finish();
    };
  }, [currentLocation]);

  useEffect(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    NProgress.done();
  }, [pathname, search]);

  return null;
}
