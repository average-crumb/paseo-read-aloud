import type { PluginClientContext } from "@getpaseo/plugin/client";
import { installDictationStop } from "./client/dictation-watch";
import { createReadAloudRow } from "./client/read-aloud-row";
import { ReadAloudSettings } from "./client/settings";
import { READ_ALOUD_KIND, readAloudSchema } from "./shared/speech";

export default function contribute(client: PluginClientContext) {
  const row = createReadAloudRow(client);
  const removeRow = client.addTimelineRenderer({
    kind: READ_ALOUD_KIND,
    version: 1,
    schema: readAloudSchema,
    Component: row.Component,
  });
  // Dictation records the microphone: stop reading first so the spoken reply is not re-recorded.
  const removeDictationStop = installDictationStop(row.stopAll);
  const removeSettings = client.addSettingsScreen({
    id: "settings",
    title: "Read Aloud",
    icon: "Volume2",
    Component: ReadAloudSettings,
  });
  return () => {
    removeDictationStop();
    removeRow();
    removeSettings();
  };
}
