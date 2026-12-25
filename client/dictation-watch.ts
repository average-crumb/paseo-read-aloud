import * as jsxRuntimeNs from "react/jsx-runtime";

/**
 * Stops Read Aloud when the user starts dictating into the composer.
 *
 * Paseo has no plugin hook for dictation: its mic state lives in the composer component.
 * The composer renders a `DictationOverlay` element (and the older `DictationControls`) with
 * a distinctive prop set while dictation is active, so we watch the shared JSX runtime for
 * that element and call listeners the moment `isRecording` turns true. If the runtime cannot
 * be wrapped (a future Paseo change), this quietly does nothing and Read Aloud still works.
 */

type JsxFn = (type: unknown, props: Record<string, unknown>, key?: unknown) => unknown;

interface MutableJsxRuntime {
  jsx: JsxFn;
  jsxs: JsxFn;
  jsxDEV?: JsxFn;
  [key: symbol]: unknown;
}

interface DictationWatchState {
  origJsx: JsxFn;
  origJsxs: JsxFn;
  origJsxDEV?: JsxFn;
  listeners: Set<() => void>;
}

const PATCH_STATE_KEY = Symbol.for("paseo.readAloud.dictationWatch.v1");

/**
 * Paseo's DictationOverlay/DictationControls props. Check the handful that only the
 * dictation UI receives, so an unrelated `isRecording` prop elsewhere never triggers.
 */
function isDictationProps(props: Record<string, unknown>): boolean {
  return (
    typeof props.isRecording === "boolean" &&
    typeof props.onCancel === "function" &&
    typeof props.onAccept === "function" &&
    typeof props.onAcceptAndSend === "function" &&
    props.status !== null &&
    typeof props.status === "object"
  );
}

/** Same resolver Paseo plugin patches use: import * wraps CJS exports, so unwrap to the mutable object. */
function resolveMutableJsxRuntime(): MutableJsxRuntime | null {
  const candidates: MutableJsxRuntime[] = [];
  let current: unknown = jsxRuntimeNs;
  for (let depth = 0; depth < 5 && current && typeof current === "object"; depth += 1) {
    const obj = current as MutableJsxRuntime & { default?: unknown };
    if (typeof obj.jsx === "function" && typeof obj.jsxs === "function") candidates.push(obj);
    if (obj.default && obj.default !== current) current = obj.default;
    else break;
  }
  for (let index = candidates.length - 1; index >= 0; index -= 1) {
    const candidate = candidates[index]!;
    const jsx = Object.getOwnPropertyDescriptor(candidate, "jsx");
    const jsxs = Object.getOwnPropertyDescriptor(candidate, "jsxs");
    if (jsx && jsxs && (jsx.writable || jsx.configurable) && (jsxs.writable || jsxs.configurable)) return candidate;
  }
  return null;
}

/**
 * Calls `stop` whenever a dictation overlay is rendered with `isRecording` true.
 * Returns a cleanup that unpatches the runtime when no listeners remain.
 */
export function installDictationStop(stop: () => void): () => void {
  const runtime = resolveMutableJsxRuntime();
  if (!runtime) return () => {};

  let state = runtime[PATCH_STATE_KEY] as DictationWatchState | undefined;
  if (!state) {
    const listeners = new Set<() => void>();
    const origJsx = runtime.jsx;
    const origJsxs = runtime.jsxs;
    const origJsxDEV = typeof runtime.jsxDEV === "function" ? runtime.jsxDEV : undefined;

    // React may be mid-render here, so defer the listener call: a listener can update its own state.
    let pending = false;
    const notify = () => {
      if (pending) return;
      pending = true;
      setTimeout(() => {
        pending = false;
        for (const listener of listeners) {
          try {
            listener();
          } catch {
            // One listener must never break rendering.
          }
        }
      }, 0);
    };

    const wrap = (original: JsxFn): JsxFn =>
      function readAloudJsx(type, props, key) {
        if (props && typeof props === "object" && props.isRecording === true && isDictationProps(props)) {
          notify();
        }
        return original(type, props, key);
      };

    const next: DictationWatchState = { origJsx, origJsxs, origJsxDEV, listeners };
    try {
      runtime.jsx = wrap(origJsx);
      runtime.jsxs = wrap(origJsxs);
      if (origJsxDEV) runtime.jsxDEV = wrap(origJsxDEV);
      runtime[PATCH_STATE_KEY] = next;
      state = next;
    } catch {
      try {
        runtime.jsx = origJsx;
        runtime.jsxs = origJsxs;
        if (origJsxDEV) runtime.jsxDEV = origJsxDEV;
      } catch {
        // Nothing more to restore.
      }
      return () => {};
    }
  }

  const active: DictationWatchState = state;
  active.listeners.add(stop);
  return () => {
    active.listeners.delete(stop);
    if (active.listeners.size === 0 && runtime[PATCH_STATE_KEY] === active) {
      try {
        runtime.jsx = active.origJsx;
        runtime.jsxs = active.origJsxs;
        if (active.origJsxDEV) runtime.jsxDEV = active.origJsxDEV;
        delete runtime[PATCH_STATE_KEY];
      } catch {
        // Paseo reloads the client bundle and resets the runtime on its own.
      }
    }
  };
}
