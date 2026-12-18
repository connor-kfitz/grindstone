import { useSyncExternalStore } from "react";

function subscribeToNothing() {
  return () => undefined;
}

function readModifierKey() {
  return /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) ? "⌘" : "Ctrl";
}

function serverModifierKey() {
  return "Ctrl";
}

export function useModifierKey() {
  return useSyncExternalStore(subscribeToNothing, readModifierKey, serverModifierKey);
}
