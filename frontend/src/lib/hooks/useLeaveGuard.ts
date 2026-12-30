import { useEffect } from "react";

type Traversal = Event & {
  navigationType: string;
  destination: { sameDocument: boolean; url: string; index: number };
};

const noop = () => {};

export function useLeaveGuard(
  changed: () => boolean,
  leaveMessage: string,
  save: () => void = noop,
) {
  useEffect(() => {
    function beforeUnload(e: BeforeUnloadEvent) {
      if (!changed()) return;
      save();
      e.preventDefault();
      e.returnValue = "";
    }
    const path = location.pathname;
    // A same-document history traversal bypasses both Link and beforeunload.
    const navigation = (
      window as Window & {
        navigation?: EventTarget & { currentEntry: { index: number } };
      }
    ).navigation;
    function navigate(event: Event) {
      const { navigationType, destination } = event as Traversal;
      if (
        !changed() ||
        navigationType !== "traverse" ||
        !destination.sameDocument ||
        new URL(destination.url).pathname === path
      )
        return;
      save();
      if (window.confirm(leaveMessage)) return;
      if (event.cancelable) event.preventDefault();
      else {
        const delta = navigation!.currentEntry.index - destination.index;
        setTimeout(() => history.go(delta), 0);
      }
    }
    function popstate(e: PopStateEvent) {
      if (!changed() || path === location.pathname) return;
      save();
      if (!window.confirm(leaveMessage)) {
        e.stopImmediatePropagation();
        history.forward();
      }
    }
    window.addEventListener("pagehide", save);
    window.addEventListener("beforeunload", beforeUnload);
    if (navigation) navigation.addEventListener("navigate", navigate);
    else window.addEventListener("popstate", popstate, true);
    return () => {
      window.removeEventListener("pagehide", save);
      window.removeEventListener("beforeunload", beforeUnload);
      navigation?.removeEventListener("navigate", navigate);
      window.removeEventListener("popstate", popstate, true);
    };
  }, [changed, save, leaveMessage]);
}
