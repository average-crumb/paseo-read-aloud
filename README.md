# Read Aloud for Paseo

A [Paseo](https://paseo.sh) plugin that adds a speaker button under each finished agent reply.
Press it to hear the reply; press again to stop. It speaks with whatever voice Paseo's own voice
mode uses: a local voice Paseo has downloaded (Kokoro, Kitten, Piper) or OpenAI TTS.

![Read Aloud button under a reply](assets/screenshot.png)

## What it does

- **Speaker button under every finished reply** — press to hear it, press again to stop.
- **Speed dropdown** — Settings > Plugins > Read Aloud: 0.75× to 3×, multiplying the voice speed
  set in Paseo's voice settings. Shared by every device on the host.
- **Stops when you start dictating** — clicking the composer's microphone while a reply is
  reading stops the reading, so spoken replies are not fed back into the dictation microphone.
- **Quick stop** — replies are spoken in short pieces (up to about 60 characters), so Stop takes
  effect within a couple of seconds instead of finishing a long sentence.

## Install

```sh
paseo plugin add average-crumb/read-aloud
```

For local speech, download a voice first in Paseo **Settings > Voice**. See [OVERVIEW.md](OVERVIEW.md)
for how it works, what data it touches and its limits.

## Layout

| Path | What it does |
| --- | --- |
| `index.server.ts`, `server/` | Adds the button row after each turn; generates speech (local sherpa-onnx or OpenAI); applies the saved speed |
| `index.client.tsx`, `client/` | The button, the player that queues clips gaplessly, the settings screen, and the dictation watcher |
| `shared/speech.ts` | RPC contracts between client and server |
| `shared/settings.ts` | The speed setting definition |
| `shared/text.ts` | Markdown-to-speech cleanup and chunking (no dependencies) |
| `test/` | Tests for the text handling and the player, run against a fake Paseo |

## Develop

```sh
npm install
npm run typecheck
npm test
paseo plugin add /absolute/path/to/paseo-read-aloud
```

Requires Paseo 0.15.4 or later. Tests need Node 22.6+ (they use Node's built-in TypeScript
support and test runner).

## License

MIT
