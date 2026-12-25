import type { PluginServerContext } from "@getpaseo/plugin/server";
import { cancelSpeech, synthesizeSpeech, voiceStatus } from "./shared/speech";
import { readAloudSettings, speedMultiplier } from "./shared/settings";
import { addReadAloudRow } from "./server/reply-row";
import { cancel, checkVoice, disposeEngine, synthesize } from "./server/tts";

export default function contribute(server: PluginServerContext) {
  const settings = server.registerSettings(readAloudSettings);
  server.handle(synthesizeSpeech, async (input) => {
    const current = await settings.read();
    const speed = current.status === "ready" ? speedMultiplier(current.values.speed) : 1;
    return synthesize({ ...input, speed });
  });
  server.handle(cancelSpeech, cancel);
  server.handle(voiceStatus, checkVoice);
  const removeHook = server.addHook("agent.turn.after", addReadAloudRow);
  return async () => {
    if (typeof removeHook === "function") await removeHook();
    disposeEngine();
  };
}
