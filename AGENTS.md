# Tonic

Rules for changing this repository. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains how the app works and why; read the section about the part you change. Comments in the code give the reasons for single lines.

Tonic is a personal fork of [Sidra](https://github.com/wimpysworld/sidra) for Arch Linux and distributions based on it. It runs Apple's web player in castLabs' Electron and connects it to the desktop.

## Commands

| Command | What it does |
|---|---|
| `just install` | Installs the dependencies |
| `just run` | Builds and starts the app. An installed Tonic has to be closed first. |
| `just run-devtools`, `just run-cdp` | The same, with the developer tools or with the Chrome DevTools Protocol on port 9222 |
| `just test` | Runs the tests. For a single file: `npx vitest run test/tray.test.ts` |
| `just lint` | Checks the types of the app and the tests, and the workflows |
| `just validate` | Checks the build settings and looks for known vulnerabilities |
| `just package` | Builds the pacman package in `release/` |

Before a pull request, run `just lint`, `just test`, and `just validate`. GitHub runs the same checks.

## This repository is public

- Keep personal details out of files, comments, commit messages, pull requests, and pictures: names, email addresses, home folders, host names, someone's hardware or setup, and other projects.
- Take screenshots signed out, with a fresh settings folder.
- Never commit `assets/lastfm-credentials.json`. It contains a secret.
- Use GitHub's own runners only. On a self-hosted runner, a stranger's pull request could run code on that machine.

## Scope

- Support Arch Linux and distributions based on it, and nothing else. Don't add code, packages, or checks for other systems.
- Keep the app small. Don't add a dependency for something that Electron or Node.js can do.

## Style

- Write American English, in comments and names too. Sidra uses British spelling, so adapt what you take over from it. Leave names that belong to others, such as `AnalyserNode` and GitHub's `cancelled`.
- Keep the internal names that say `sidra`: the `__sidra` objects, `sidra:command`, the `SIDRA_*` variables, `persist:sidra`, and the file names. The [overview](docs/ARCHITECTURE.md#overview) says why.
- Use comments to explain why, not what.
- TypeScript is `strict`. Don't use `any`, `@ts-ignore`, or `@ts-expect-error` in `src/`. Declare what castLabs' types leave out in `src/types/electron.d.ts` instead of casting.
- [CONTRIBUTING.md](CONTRIBUTING.md) covers branches, commits, the changelog, and versions. Add the changelog entry in the same pull request as the change.

## Rules for the code

**The page**

- Don't trust anything that comes from the page. Check it in `src/player.ts` or in the handler of its channel.
- A new channel needs an entry in `src/types/hook.d.ts` and `src/preload.ts`. From page to app, it also needs a handler in the tables in `src/main.ts`. From app to page, it needs an entry in `COMMANDS` in `assets/musicKitHook.js`.
- Expect that a script is added twice, that `window.AMWrapper` is missing, and that Apple replaces any element at any time.
- Don't use the hashes in Apple's class names (`svelte-…`) in selectors. They change with every update of the page.
- Never add a `wheel` listener to `window` that isn't passive. It slows down scrolling everywhere.
- Never send the sound through an `AudioContext`. The visualizer only reads a copy.
- Don't add the themes to one service only. They work on both.
- Nothing in the `did-finish-load` handler may throw, or the splash screen stays until its time limit.

**The app**

- In a handler for `playbackTimeDidChange`, only store the position. It arrives too often for anything else.
- Call the stall detector's `reset()` before a reload or a change of service.
- Send playback commands from menus with `sendCommand()`, inside the click handler.
- Open links with `openExternalUrl()`.
- Create notifications with `createNotification()` and expect `null`. A direct `new Notification()` can freeze the window for 100 seconds. `Notification.isSupported()` always says `false` here.
- Add and remove theme stylesheets only through `enqueueThemeCssOp()` and `insertAndTrack()`.
- Read and write settings only through `src/config.ts`. Put defaults into its functions, not into the store.
- Don't add timers that repeat failed Last.fm requests, and don't send a play again that Last.fm has refused.
- Remove listeners and timers on `will-quit`. Listeners therefore need a name. `test/integrationCleanup.test.ts` checks this.
- Keep `src/itms.ts`, `src/musicService.ts`, and `src/customTheme.ts` free of Electron imports, so that tests can load them directly.

**MPRIS**

- Announce changes with `emitPropertiesChanged()`, but never `Position`.
- Convert 64-bit numbers with `Number()` before you calculate with them.
- Describe interfaces with `configureMembers()`. The decorators of `dbus-next` don't work with TypeScript.
- Don't connect the MPRIS volume with the system mixer.
- Keep the switches `MediaSessionService` and `AudioServiceOutOfProcess` and the call to `setDesktopName()`. [Media controls](docs/ARCHITECTURE.md#media-controls) explains them.

**Files and packages**

- Every file under `assets/` that the app reads while it runs needs an entry under `asarUnpack` in `package.json`. Without it, only the installed app fails.
- A library that the app needs goes into `build.pacman.depends` in `package.json` and into `depends` in `packaging/aur/PKGBUILD`.
- Keep `"publish": null`. Otherwise electron-builder adds files for an updater that doesn't exist.

**Texts**

- A new text needs all 32 languages in `assets/locales/`, and an export in `src/i18n.ts`. For the tray, add it to `TrayStrings` and `TRAY_TEXT` too. The tests find missing ones.

## Tests

- Use the real `src/config.ts`. `test/setup.ts` only replaces the store beneath it.
- Shared fakes are in `test/mocks/`. The paths in `storefront-deps.ts` are relative to that folder, because Vitest moves `vi.mock()` to the top of the file it is in.
- A fake for a function that returns a promise has to return one too. Otherwise the code under test stops at `.catch()` without an error.
- Load the Last.fm integration with `loadLastfm()` from `test/lastfm.test.ts`. The module reads its credentials when it is loaded.
- A fake library hides what an update changes. That's why `test/discordSocket.test.ts` uses the real Discord library, although it takes four seconds.
- Tests can't show whether the installed app works. After changes to assets, packaging, or Electron, build the package and try it.
