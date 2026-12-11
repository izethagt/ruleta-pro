import { invoke as tauriInvoke } from "@tauri-apps/api/core";
import { listen as tauriListen } from "@tauri-apps/api/event";
import { getCurrentWebviewWindow } from "@tauri-apps/api/webviewWindow";
import type { AppState } from "../types";
import {
  handleWebCommand,
  subscribeWebState,
  toggleWebProjectorFullscreen,
} from "../platform/webEngine";

export function isTauriRuntime(): boolean {
  return (
    typeof window !== "undefined" &&
    "__TAURI_INTERNALS__" in window &&
    Boolean((window as unknown as Record<string, unknown>).__TAURI_INTERNALS__)
  );
}

export function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL || "/";
  const cleanBase = base.endsWith("/") ? base : `${base}/`;
  const cleanPath = path.startsWith("/") ? path.slice(1) : path;
  return `${cleanBase}${cleanPath}`;
}

export function isProjectorWindow(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get("view") === "projector") return true;
  if (!isTauriRuntime()) return false;
  try {
    return getCurrentWebviewWindow().label === "projector";
  } catch {
    return false;
  }
}

export async function invokeBackend<T>(
  command: string,
  args?: Record<string, unknown>,
): Promise<T> {
  if (isTauriRuntime()) {
    return tauriInvoke<T>(command, args);
  }
  return handleWebCommand<T>(command, args);
}

export function subscribeStateSynced(
  callback: (state: AppState) => void,
): () => void {
  if (isTauriRuntime()) {
    let active = true;
    const unlistenPromise = tauriListen<AppState>("state-synced", (event) => {
      if (active) callback(event.payload);
    });
    return () => {
      active = false;
      void unlistenPromise.then((unlisten) => unlisten());
    };
  }
  return subscribeWebState(callback);
}

export async function requestProjectorFullscreen(
  fullscreen: boolean,
): Promise<void> {
  if (isTauriRuntime()) {
    await tauriInvoke("toggle_projector_fullscreen", { fullscreen });
    return;
  }
  await toggleWebProjectorFullscreen(fullscreen);
}
