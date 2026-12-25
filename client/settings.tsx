import { useSettings } from "@getpaseo/plugin/client";
import { SettingsCard, SettingsSection, SettingsSelect } from "@getpaseo/plugin/client/ui";
import { readAloudSettings, SPEED_OPTIONS } from "../shared/settings";

const OPTIONS = SPEED_OPTIONS.map((value) => ({ label: `${value}×`, value }));

/** Settings > Plugins > Read Aloud screen: one speed dropdown. */
export function ReadAloudSettings() {
  const settings = useSettings(readAloudSettings);
  if (settings.status !== "ready") return null;
  return (
    <SettingsSection
      title="Playback"
      info="Applies to every reply you read aloud on this host, whichever device you press it on."
    >
      <SettingsCard>
        <SettingsSelect
          label="Speed"
          hint="Multiplies the speed of the voice chosen in Paseo's voice settings."
          value={settings.values.speed}
          options={OPTIONS}
          disabled={settings.saving}
          onValueChange={(speed) => {
            void settings.save({ ...settings.values, speed }, settings.revision);
          }}
        />
      </SettingsCard>
    </SettingsSection>
  );
}
