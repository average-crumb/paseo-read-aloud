import assert from "node:assert/strict";
import { test } from "node:test";
import * as jsxRuntimeNs from "react/jsx-runtime";
import { installDictationStop } from "../client/dictation-watch.ts";

type JsxFn = (type: unknown, props: Record<string, unknown>, key?: unknown) => unknown;

/** React's CJS exports live behind the default import under Node. */
function jsxRuntime(): { jsx: JsxFn } {
  const ns = jsxRuntimeNs as unknown as { default?: { jsx: JsxFn }; jsx: JsxFn };
  return ns.default ?? ns;
}

const wait = () => new Promise<void>((resolve) => setTimeout(resolve, 10));

function Overlay() {
  return null;
}

const overlayProps = (isRecording: boolean) => ({
  volume: 0.2,
  duration: 3,
  isRecording,
  isProcessing: false,
  status: { kind: isRecording ? "recording" : "idle" },
  onCancel() {},
  onAccept() {},
  onAcceptAndSend() {},
});

test("starts stopping when the dictation overlay records, not before or for other props", async () => {
  let stops = 0;
  const uninstall = installDictationStop(() => {
    stops += 1;
  });
  try {
    const runtime = jsxRuntime();
    runtime.jsx(Overlay, overlayProps(false));
    runtime.jsx(Overlay, { isRecording: true, unrelated: true });
    await wait();
    assert.equal(stops, 0, "idle or unrelated elements must not stop reading");

    runtime.jsx(Overlay, overlayProps(true));
    await wait();
    assert.equal(stops, 1, "the recording dictation overlay must stop reading");

    // A second render while still recording stops again (idempotent), but only after a tick.
    runtime.jsx(Overlay, overlayProps(true));
    await wait();
    assert.equal(stops, 2);
  } finally {
    uninstall();
  }

  jsxRuntime().jsx(Overlay, overlayProps(true));
  await wait();
  assert.equal(stops, 2, "uninstall restores the runtime");
});
