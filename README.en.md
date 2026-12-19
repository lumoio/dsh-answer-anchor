# dsh-answer-anchor

**Back to the start of the answer.** When an answer finishes, this DeepSeek Harness (DSH) plugin scrolls the Web Chat back to the opening row of the latest turn — normally the question you asked — so the question and its answer are visible together.

[中文](README.md) · [MIT License](LICENSE)

## What it does

- Watches the current Session's running state and acts once when it changes from running to idle.
- Lands on the first row of the latest Turn: the user's message, with its answer directly below.
- Does nothing when there is no Turn row to anchor to.
- Re-checks the landing at 0, 300 and 950 ms because completed process rows fold and change the layout shortly after a Turn settles.

## Installation

**Requirements:** DeepSeek Harness 0.3.0-rc.4 with the Web UI, and Node.js 18 or newer. There are no extra dependencies and no build step.

Run the following in a terminal, replacing `web` with the profile you actually use:

```sh
dsh plugin --profile web add github:lumoio/dsh-answer-anchor
```

The plugin is enabled on installation and has no settings. If the page does not reflect it immediately, refresh the page or restart DSH. DSH Desktop users can install it through the in-app Plugins page or use their own profile name.

## Usage

It is on by default and needs no button press or command. Chat normally in the Web UI; when a Turn completes, the conversation returns to the start of that Turn.

## Known limitations

- Affects the Chat transcript in the Web UI only, not other views.
- Jumps only when a Turn finishes; manually scrolling up during a reply is left alone.
- It does not fight the host's own scroll policy: resizing the window or growing content afterwards can still let the host follow the bottom again.
- The landing relies on current DSH Web DOM attributes and may need an update if a later DSH release changes that structure.

## Privacy and permissions

- Browser-only logic. The Host half is intentionally empty and registers no server route, tool or background job.
- Reads only the current Session's running state and the transcript's layout to set its scroll position.
- **No network requests, no uploaded or stored data, no telemetry.**

## Tuning

The constants are at the top of [client.js](client.js):

| Constant | Purpose |
|---|---|
| `TOP_OFFSET` | Gap in pixels above the landing row |
| `REASSERT_DELAYS` | Milliseconds after settling when the landing is re-applied |
| `QUIET_MS` | Quiet window in milliseconds for the fallback that has no Session props |

Refresh the page after editing `client.js` (or client styles). Changes to Host-side files such as `index.js` or `package.json` require the plugin to be reloaded.

## Development and tests

The project has no third-party dependencies. Run manifest, exported-file and JavaScript syntax checks with:

```sh
npm test
```

## License

[MIT](LICENSE) © 2026 lumoio
