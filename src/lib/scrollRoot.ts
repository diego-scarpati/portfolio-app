const MOBILE_MEDIA_QUERY = "(max-width: 767px)";

export function getScrollRoot(): Window | HTMLElement {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return window;
  }

  const root = document.getElementById("app-scroll-root");
  if (!root) {
    return window;
  }

  return window.matchMedia(MOBILE_MEDIA_QUERY).matches ? root : window;
}

export function getScrollTop(target: Window | HTMLElement) {
  return target instanceof Window ? window.scrollY : target.scrollTop;
}

export function getScrollTotal(target: Window | HTMLElement) {
  if (target instanceof Window) {
    return document.body.scrollHeight - window.innerHeight;
  }

  return target.scrollHeight - target.clientHeight;
}

export function scrollToTop(target: Window | HTMLElement) {
  if (target instanceof Window) {
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }

  target.scrollTo({ top: 0, behavior: "smooth" });
}
