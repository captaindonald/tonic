# Architecture

How Tonic works, and why it works that way. The [README](../README.md) explains how to use the app. [AGENTS.md](../AGENTS.md) holds the rules for changing the code.

- [Overview](#overview)
- [Source files](#source-files)
- [Startup](#startup)
- [What Tonic adds to the page](#what-tonic-adds-to-the-page)
- [Events and commands](#events-and-commands)
- [Media controls](#media-controls)
- [Notifications](#notifications)
- [Last.fm](#lastfm)
- [Discord](#discord)
- [Stuck songs](#stuck-songs)
- [Tray](#tray)
- [Services, regions, and links](#services-regions-and-links)
- [Themes](#themes)
- [Visualizer](#visualizer)
- [Settings](#settings)
- [Files on disk](#files-on-disk)
- [Security](#security)
- [Languages](#languages)
- [Packaging](#packaging)
- [Checks and automation](#checks-and-automation)
- [Dependencies](#dependencies)

## Overview

Tonic opens Apple's web player in an [Electron](https://www.electronjs.org/) window. Apple maintains the interface, the sign-in, and the playback. Tonic adds scripts to the page. They report what MusicKit, Apple's player library, is doing, and pass commands back to it.

```text
 The page (Apple's web player)              The app (src/)

 MusicKit                                   player.ts
   |  events            ^  calls              |  checked, typed events
   v                    |                     v
 musicKitHook.js        |                   MPRIS, notifications, Last.fm,
   |                    |                   Discord, tray, stall detector
   |                    |                     |
   +---> preload.ts --------- events -------> |
         preload.ts <-------- commands -------+
```

The Electron build comes from [castLabs](https://github.com/castlabs/electron-releases), because only theirs contains Widevine, the module that decrypts Apple's songs. Apple's web player delivers AAC at up to 256 kbps. The page doesn't reveal the format in use: `audioTraits` lists the formats a song exists in, and `bitrate` is only the target.

Many internal names still say `sidra`: the `__sidra` objects on the page, the `sidra:command` message, the `SIDRA_*` environment variables, the `persist:sidra` session, and some file names. They stay on purpose. Renaming the session would sign everyone out, and matching names make it easier to take over fixes from [Sidra](https://github.com/wimpysworld/sidra).

## Source files

The app, in `src/`:

| File | Task |
|---|---|
| `main.ts` | Startup, windows, adding scripts to the page, navigation rules |
| `preload.ts` | The only connection between the page and the app, with the list of allowed channels |
| `player.ts` | Checks what the page reports and passes it on as events |
| `commandBridge.ts` | Sends playback commands from the menus to the page |
| `config.ts` | All settings |
| `paths.ts` | Paths of bundled files, and the product details from `package.json` |
| `musicService.ts` | Apple Music and Apple Music Classical: addresses, start pages, allowed hosts |
| `serviceSwitch.ts` | Switches between the two |
| `storefront.ts` | Region, language, start page, last page |
| `itms.ts` | Reads `itms://` links |
| `contentReady.ts` | Detects that Apple's page is ready for use |
| `authFrame.ts` | Selectors for the sign-in options that don't work in Electron |
| `palettes.ts`, `themeTemplate.ts` | The colors of the themes, and the stylesheet they fill |
| `customTheme.ts` | Reads `custom-theme.json` |
| `theme.ts` | Applies themes to the page |
| `visualizer.ts`, `visualizerStyle.ts` | Settings of the visualizer, and the way they reach the page |
| `tray.ts`, `aboutWindow.ts` | Tray icon and menu, About window |
| `artwork.ts` | Downloads covers and keeps them for a while |
| `notify.ts`, `notificationDaemon.ts` | Create notifications, but only while something can show them |
| `pauseTimer.ts` | The 30 seconds after which a paused song disappears from the tray and from Discord |
| `wedgeDetector.ts` | Skips songs that get stuck |
| `i18n.ts` | Languages |
| `utils.ts`, `utils/openExternal.ts` | Helpers; opens links in the browser |
| `integrations/` | MPRIS, notifications, Discord, Last.fm |
| `types/` | Types for the page's side, and for what castLabs' type definitions leave out |

Files that go into the page or into Tonic's own windows, in `assets/`:

| File | Task |
|---|---|
| `musicKitHook.js` | Reports events, carries out commands, changes the volume with the scroll wheel |
| `navigationBar.js` | Back, Forward, and Reload buttons |
| `visualizer.js`, `visualizerRetro.js` | The visualizer and its Retro 3D style |
| `styleFix.css` | Hides the buttons and banners that advertise the Music app |
| `authFrameFix.js`, `authStyleFix.css` | Hide the sign-in options that don't work |
| `splash.html`, `about.html`, `windowChrome.css` | Tonic's own windows |
| `locales/` | Translations |

## Startup

`main.ts` works through these steps:

1. Set up the log. `ELECTRON_LOG_LEVEL` changes how much it contains.
2. Set the Chromium switches, and a user agent that doesn't mention Electron, because Apple turns Electron away. The Chrome version in it comes from the running Electron, so it can't become outdated.
3. Make sure that only one copy runs. A second start passes its `itms://` link to the first one and ends.
4. Show the splash screen and the tray icon, and find out whether notifications can be shown.
5. Prepare the browser session: wait for Widevine, empty the page cache, and clear the spelling languages. Without the last step, Chromium downloads a spelling dictionary from Google.
6. Delete covers that nothing has used for seven days, and register for `itms://` links.
7. Create the main window, still hidden, and load the start page.
8. After the first load, add the scripts and start the integrations, each on its own, so that one failure doesn't stop the others.
9. Replace the splash screen with the main window as soon as three things are true: the splash screen has been visible for half a second, the scripts are in place (Tonic waits up to 10 seconds), and Apple's page is ready for use (up to 3.5 seconds).
10. Open the `itms://` link that Tonic was started with, if there was one.

## What Tonic adds to the page

On every page load, `main.ts` adds, in this order:

1. `styleFix.css`
2. The theme
3. `musicKitHook.js`
4. `navigationBar.js`
5. `visualizerRetro.js` and `visualizer.js`

Apple's player usually changes pages without a page load. Tonic then adds the three scripts again, and each one notices an earlier copy of itself. The first and the last only go into Apple's pages. An error in one script is logged and doesn't stop the next.

The scripts run through `executeJavaScript()`, which can't pass parameters. They contain a placeholder instead, which Tonic replaces:

| Placeholder | Replaced by |
|---|---|
| `__SIDRA_NAV_LABELS__` | Translated labels of the buttons |
| `__SIDRA_VISUALIZER_CONFIG__` | Settings of the visualizer, read again for each page |
| `__SIDRA_AUTH_FIX__` | Stylesheet and selectors for the sign-in frame |

### The MusicKit hook

`musicKitHook.js` waits until MusicKit exists, then attaches itself to it. Apple sometimes replaces the MusicKit instance without any notice, so the hook compares it every five seconds and attaches itself again if needed. It keeps two marks:

- `__sidraHookInjected` stops a second copy of the script. A second copy would handle every command twice.
- `__sidraHookedMk` holds the instance the hook is attached to. It is set before anything else, because an error halfway would otherwise make the hook attach itself again every five seconds.

MusicKit announces volume changes as `playbackVolumeDidChange`. It isn't certain that every change is announced, so the hook also compares the volume four times a second.

The scroll wheel changes the volume while the pointer is over the volume control. That takes two listeners. The one on the whole window is passive: it can't stop the page from scrolling. The one that can is attached to the volume control only. A listener of the second kind on the window makes Chromium wait for it before every scroll, on every page: 48% of the frames were lost that way, compared with 21% now ([#4](https://github.com/captaindonald/tonic/issues/4)).

### Sign-in

Apple shows its sign-in form in a frame. Passkeys and **Sign in with iPhone** need a dialog that belongs to Chrome and that Electron doesn't have ([electron/electron#24573](https://github.com/electron/electron/issues/24573)). Choosing them leads to an endless spinner, so `authFrameFix.js` hides them and leaves the password form. It reports what it has hidden through the console, the only way out of a frame without a preload script.

While music plays, Apple's page asks to confirm before it closes. Electron doesn't show that question and simply doesn't close the window ([electron/electron#8468](https://github.com/electron/electron/issues/8468)). `main.ts` answers it in the `will-prevent-unload` event.

## Events and commands

From the page to the app:

| Channel | Contents | Used by |
|---|---|---|
| `playbackStateDidChange` | `status`: whether a song is playing; `state`: a number, see below | MPRIS, Discord, Last.fm, tray, stall detector |
| `nowPlayingItemDidChange` | Details of the song, or `null` | The same, and the notifications |
| `playbackTimeDidChange` | Position in microseconds, several times a second | MPRIS, Last.fm, stall detector |
| `repeatModeDidChange` | 0 off, 1 one song, 2 all | MPRIS |
| `shuffleModeDidChange` | 0 off, 1 on | MPRIS |
| `volumeDidChange` | 0 to 1 | MPRIS, tray |
| `nav:back`, `nav:forward`, `nav:reload` | Nothing | Main window |
| `visualizer:delay` | Milliseconds | Settings |

The states are 0 none, 1 loading, 2 playing, 3 paused, 4 stopped, 5 ended, 6 seeking, 7 waiting, 8 stalled, and 9 completed.

`player.ts` checks everything the page sends. It drops fields of the wrong type, and it accepts covers only from Apple's image servers (`https://*.mzstatic.com`).

`playbackTimeDidChange` arrives so often that a delayed update would never run if each one restarted its timer. Handlers therefore only store the position.

From the app to the page: `player:play`, `player:pause`, `player:playPause`, `player:next`, `player:previous`, `player:seek`, `player:setVolume`, `player:setRepeat`, and `player:setShuffle`. The preload script runs in a separate JavaScript world and can't call the page's functions, so it passes each command on with `window.postMessage()`. The hook listens for it and calls the matching function of `window.__sidra`.

Three files have to agree on these names: `src/types/hook.d.ts`, `src/preload.ts`, and `assets/musicKitHook.js`. The compiler checks the first two against each other. `test/player.test.ts` checks the third, which is plain JavaScript.

## Media controls

`src/integrations/mpris/` offers the [MPRIS](https://specifications.freedesktop.org/mpris-spec/latest/) interface `org.mpris.MediaPlayer2.tonic` on the session bus. Chromium has an MPRIS service too. It is switched off (`MediaSessionService`), because the desktop would show two players.

What isn't obvious from the MPRIS specification:

| Member | In Tonic |
|---|---|
| `PlaybackStatus` | `Playing` and `Paused` for those two states, `Stopped` for all others, including loading and seeking |
| `Stop` | Pauses. MusicKit's own stop empties the queue, and `Play` would have nothing left to play. |
| `Volume` | MusicKit's volume, not the one in the system mixer. Connecting the two would lower the volume twice. |
| `Position` | Never announced as changed, as the specification demands. `Seeked` is sent when the position jumps by more than a second, and with 0 for a new song. |
| `SetPosition` | Ignored if the track ID isn't the current song's |
| `OpenUri` | Accepts `https` addresses of Apple Music and Apple Music Classical |
| `Fullscreen` | Can be read and set |
| `mpris:trackid` | `/org/tonic/track/` and the song's ID |
| `mpris:artUrl` | First the cover's web address, then the downloaded file |
| `xesam:url` | Songs in the library have no address, so `getShareUrl()` builds one from the catalog ID. Radio stations have neither, and the field is left out. |

Changes are collected for 250 milliseconds and sent together.

**Volume echo.** When a media player sets the volume, the page reports the change back. Taken as a new change, it would make a slider jump while it is being dragged. Tonic remembers up to eight values it has set and ignores the matching reports. After two seconds without one, it forgets them.

**The D-Bus library.** `dbus-next` delivers 64-bit numbers as `BigInt`, doesn't announce changed properties by itself, and has no function that fully closes its connection. Its decorators don't work with TypeScript, so the interfaces use `configureMembers()`. Without a session bus, Tonic runs without MPRIS and without notifications.

**Name of the audio stream.** Chromium calls its stream "Chromium", whatever `PULSE_PROP_*` says. Two settings change that together: the disabled feature `AudioServiceOutOfProcess`, and `app.setDesktopName('tonic.desktop')`. Name and icon then come from the installed desktop entry, so a copy started from source only has them if the package is installed too. See [electron/electron#27581](https://github.com/electron/electron/issues/27581).

## Notifications

`src/integrations/notifications/` waits 1.5 seconds after the song changes, so that skipping through songs shows one notification instead of many. It waits another half second at most for the cover. A click on the notification brings up the window.

If no notification service is running, Electron blocks the whole window while D-Bus tries to start one, for about 100 seconds per notification ([wimpysworld/sidra#174](https://github.com/wimpysworld/sidra/issues/174)). `notificationDaemon.ts` therefore asks D-Bus who owns `org.freedesktop.Notifications`. That question never starts a service. `notify.ts` creates a notification only if there is an owner, and it is the only file that creates any. Tonic also notices a service that starts or ends later.

Three things to know:

- A service that is registered but hangs still blocks the window. JavaScript can't prevent that.
- `Notification.isSupported()` returns `false` in castLabs' Electron, although notifications work.
- Electron ignores buttons (`actions`) on Linux.

## Last.fm

`src/integrations/lastfm/` talks to the [Last.fm API](https://www.last.fm/api) directly. There are two kinds of credentials:

| Credentials | Belong to | Stored in |
|---|---|---|
| API key and shared secret | The app | `SIDRA_LASTFM_API_KEY` and `SIDRA_LASTFM_API_SECRET`, or `assets/lastfm-credentials.json` |
| Session key | The user's account | The settings |

`scripts/inject-lastfm-credentials.cjs` writes the JSON file from the variables before each build. Git ignores the file. Without credentials, the Last.fm menu is hidden.

**Connecting.** Last.fm can't call a desktop app back. Tonic opens the approval page in the browser and asks every four seconds, for two minutes at most, whether the user has agreed.

**What counts as played.** Half of the song or four minutes, whichever comes first. Songs of 30 seconds or less never count. The timer continues when the page reloads, so Tonic compares the real position in the song before it sends anything.

**When Last.fm can't be reached.** Tonic stores the play, up to 50 of them, and sends them after the next request that succeeds. There is no timer that tries again. Errors about the service or the API key (8, 10, 11, 16, 26, and 29) count as not reached. Any other error is Last.fm's final answer about that play. Error 9 means that the user has withdrawn the access, so Tonic disconnects the account.

`apiCall()` looks at the error code in the response before the HTTP status, because Last.fm sends many of its errors with a failure status. A counter, `sessionGeneration`, changes with every connection, so that plays can't end up in another account.

Messages about a failed or lost connection appear even if notifications are switched off, because they answer something the user has just done or needs to know.

## Discord

`src/integrations/discord-presence/` uses `@xhayper/discord-rpc` to reach the Discord app through its local socket. The application ID belongs to Sidra, so Discord shows that name.

Updates are sent one second after the last change. The entry disappears after 30 seconds of pause. If Discord isn't running, Tonic tries again after 2 seconds, then doubles the wait up to a minute.

- `statusDisplayType: DETAILS` makes Discord's member list show the song. Without it, the list shows the name of the application.
- Discord rejects texts shorter than 2 or longer than 128 characters, and addresses of pictures longer than 256.
- Every attempt to connect uses a new `Client`, and the old one loses its listeners before it is destroyed. Reusing one leaves listeners behind, and after one failed attempt it never connects again.
- The library has to report when Discord is closed. Versions 1.5.0 and 1.5.1 don't, so Tonic never connects again and freezes at the next song. `dependabot.yml` skips both. `test/discordSocket.test.ts` runs the real library against a socket, so CI notices if a later version does the same.

## Stuck songs

Sometimes the page reports that a song is playing while its position stands still. `wedgeDetector.ts` checks once a second and skips to the next song after five seconds without progress. It leaves the last ten seconds of a song alone, because its end looks the same. If skipping doesn't help, it gives up after three attempts.

Before a page is reloaded or replaced, `reset()` has to stop the detector. Otherwise it skips a song in the new page.

## Tray

`tray.ts` builds the whole menu again for every change, but not more often than every 250 milliseconds. The rows for the current song disappear when playback ends or after 30 seconds of pause. Names are cut at the first bracket and after 32 characters. An `&` becomes a full-width `＆`, because the menu treats a plain one as the start of a character code and rejects the label.

The icon is white on dark desktops and black on light ones. Clicking it only does something while **Close to tray** is on.

## Services, regions, and links

`musicService.ts` describes both services: address, sign-in hosts, start pages, and the element that shows that the page is ready. Everything else, including the hosts the window may open, follows from that list.

`switchService()` changes the service in a fixed order: stop the stall detector, store the choice, rebuild the tray, tell `theme.ts` that the page will be replaced, load the new address.

**Region.** Apple sends an address without a region to the US store. The start address therefore always contains one: the stored region, or else the system's, or else `us`. When you change the region or the language on Apple's page, Tonic remembers it.

**Last page.** Tonic stores the path and the search part of the last address, without the region. Only the main frame counts: Apple shows its offers in frames that also change their address.

**Links.** `itms.ts` accepts links to `music.apple.com` and the named targets `library`, `browse`, `radio`, `listenNow`, and `subscribe`. They always open in Apple Music, never in Apple Music Classical.

## Themes

A theme is a list of twelve colors, usually once for dark and once for light. `themeTemplate.ts` turns it into one stylesheet with a block for each, and `theme.ts` adds it to the page with `insertCSS()`. Every rule needs `!important`, because Apple's rules otherwise win. Both services are built from the same components, so one stylesheet serves both.

Most of Apple's page takes its colors from variables on `:root`. These elements don't, and have rules of their own:

| Element | Selector | Why |
|---|---|---|
| Player bar | `.chrome-player::before` | Each service uses its own variable, and Classical adds a gradient |
| Song display (Classical) | `.lcd` | Apple sets `--lcd-bg-color` on the element itself |
| Lyrics and queue | `.side-panel`, `.side-panel-header-wrapper` | Fixed background |
| Footer | `.scrollable-page footer` | Fixed background |
| Red buttons | `.button.primary button.click-action` | Fixed color, ignores `--keyColor` |
| `--keyColor` and its variants, `--chromePlayerBGFill`, `--lcd-bg-color` | `*` | Apple's `amp-*` elements don't inherit them from `:root` |

If a variable seems to have no effect, look for one of these two causes: the element sets the variable itself, or it doesn't use one.

- Leave `--glassMaterialBackground` alone. The navigation, the mini player, and other parts use it too.
- Leave the overlay on the cover in the player bar (`--lcd-artworkHoverBGColor`) alone. It carries a white icon, which a light color would hide.
- `::-webkit-scrollbar` rules do nothing, because Chromium ignores them once `scrollbar-color` is set.
- Comments inside the template end up in the page. Keep them to one line and put explanations into the code around it.
- Apple colors the pages of albums and artists to match the cover. The theme's background only shows on the other pages.

**Order.** Adding a stylesheet takes a moment, and in the meantime the page can change or the user can choose another theme. All changes therefore wait in one queue (`enqueueThemeCssOp()`), and only `insertAndTrack()` adds a stylesheet. `documentGeneration` counts the pages, and work for an earlier page is dropped. It counts on `did-navigate`, not on `did-start-navigation`, because a navigation can still be canceled.

**Your own files.** Tonic watches its settings folder for `custom-theme.json` and `custom.css` and applies changes after 150 milliseconds. Both are kept in memory, because the tray reads them every time it is built. If watching fails, Tonic reads the files each time instead.

**Adding a theme.** Add it to `palettes.ts`. `test/themes.test.ts` demands a contrast of 4.5:1 for text, and that `overlay` differs from `subtext0` and `crust` from `surface0`.

## Visualizer

`visualizer.js` gets a copy of the sound with `captureStream()`. The alternative, `createMediaElementSource()`, takes over the sound itself, and an error in the visualizer would then silence the music. The audio context has no output (`sinkId: none`), so the system mixer shows no second stream.

- The copy arrives before the sound can be heard, so a delay holds the picture back, 50 milliseconds unless changed.
- With each song, MusicKit switches to a new source, and Chromium adds a new track to the copy. The old one stays but is silent. The visualizer always uses the newest one, and starts a new copy after about 1.5 seconds of complete silence.
- Muted elements don't count. Apple's animated covers are muted videos, and they come first in the page.
- Apple's previews come from another server, and Chromium doesn't let scripts read those. The picture stays still.

The strip is a canvas between the background of the player bar and its buttons. Apple rebuilds the bar from time to time, so a check twice a second puts the canvas and the button back.

In the full window, Spectrum draws one bar for every 24 pixels, between 72 and 256 of them, in the colors of the cover. Retro 3D (`visualizerRetro.js`) uses WebGL 2. It draws each frame on top of the previous one, slightly enlarged, turned, and faded, which creates the trails. It works at full resolution and lowers it if the picture falls below 45 frames per second. All movement depends on time and not on frames, so it looks the same at 60 and at 165 Hz. Closing the window frees the graphics memory.

## Settings

`~/.config/Tonic/config.json` contains the settings. Quit Tonic before you edit it, because the running app overwrites the file. A dot stands for a nested object: `visualizer.strip` is written as `{ "visualizer": { "strip": true } }`.

| Setting | Default | Meaning |
|---|---|---|
| `storefront` | From the system | Region, such as `us` or `de` |
| `language` | Apple's choice | Language of Apple's page, such as `fr` |
| `musicService` | `music` | `music` or `classical` |
| `startPage` | `new` | `home`, `new`, `radio`, `all-playlists`, or `last` |
| `lastPageUrl` | – | Page for `last` |
| `classical.startPage` | `home` | `home`, `browse`, `playlists`, `search`, or `last` |
| `classical.lastPageUrl` | – | Page for `last` |
| `theme` | `apple-music` | `catppuccin`, `dracula`, `everforest`, `gruvbox`, `nord`, `rose-pine`, `solarized`, `tokyo-night`, `custom` for `custom.css`, or `custom-theme` for `custom-theme.json` |
| `zoomFactor` | `1` | 1.5 means 150% |
| `closeToTray.enabled` | `false` | Closing the window keeps Tonic running |
| `visualizer.strip` | `true` | Strip behind the player bar |
| `visualizer.style` | `spectrum` | `spectrum` or `retro` |
| `visualizer.delayMs` | `50` | Delay of the picture in milliseconds, 0 to 500 |
| `notifications.enabled` | `true` | Notifications for new songs |
| `discord.enabled` | `false` | Discord Rich Presence |
| `lastfm.enabled` | `false` | Sending songs to Last.fm |
| `lastfm.sessionKey`, `lastfm.username` | – | The connected account |
| `lastfm.pendingScrobbles` | – | Plays that haven't been sent yet |

In the code, all settings go through `config.ts`. The defaults are in its functions and not in the store, because some code needs to know that a setting was never made.

## Files on disk

The app is packed into one archive, `app.asar`. Files that Tonic reads while it runs lie next to it, in `app.asar.unpacked`, and `getAssetPath()` finds them there. For that, each needs an entry under `asarUnpack` in `package.json`. A missing entry doesn't show in a copy started from source, only in the installed app.

What Tonic stores for the user is listed in the README under [Files](../README.md#files), and [Privacy](PRIVACY.md) explains what it contains.

`artwork.ts` downloads each cover once, even if the tray, MPRIS, and the notification ask for it at the same moment. A download may take five seconds.

## Security

Apple's page runs in a normal browser sandbox. These rules keep it there:

- Every window has context isolation and the sandbox turned on, and no access to Node.js.
- The page can send messages only on the channels listed in `preload.ts`. The app checks their contents.
- The main window opens only `https` addresses on `music.apple.com`, `classical.music.apple.com`, `auth.music.apple.com`, and `idmsa.apple.com`. The host has to match exactly.
- Other links open in the browser through `openExternalUrl()`, and only if they start with `http` or `https`.
- `itms://` links and `OpenUri` accept Apple's hosts only.
- Tonic's own windows have a content security policy that allows nothing from the network.

[Security](../SECURITY.md) explains how to report a vulnerability.

## Languages

Tonic's own texts are in `assets/locales/`, in 32 languages: `loading.json` for the splash screen, `tray.json` for the menu and the messages, and `about.json` for the About window. `i18n.ts` goes through the languages set in the system. For each, it looks for the exact tag (`zh-TW`), then for the language alone (`pt` for `pt-BR`). If nothing fits, it uses English. Apple's page chooses its own language.

`test/i18n-consistency.test.ts` fails if a text is missing in one of the languages.

## Packaging

`electron-builder` creates a pacman package from the `build` section in `package.json`. The package installs the app in `/opt/Tonic`, a desktop entry with playback actions, and the icon. `build.pacman.depends` lists the libraries that Electron needs. Without that list, electron-builder adds a generic one with packages that Tonic doesn't use.

`packaging/aur/PKGBUILD` is a second way: `makepkg -si` downloads the latest `main` branch, builds it, and installs it in `/opt/tonic`. It isn't published in the AUR.

`scripts/validate-build-config.cjs` finds mistakes in the `build` section that electron-builder doesn't report: wrong playback actions in the desktop entry, options that no longer exist, and a missing email address of the author, which the package needs.

## Checks and automation

| Workflow | When | What it does |
|---|---|---|
| Builder | Pull requests, `main`, weekly | Checks types, workflows, and the build settings, runs `npm audit` and the tests, and builds the package. It publishes nothing. |
| CodeQL | Pull requests, `main`, weekly | Looks for security problems in the code and the workflows |
| Update Electron Toolchain | Weekly | Opens a pull request for a new stable Electron or electron-builder. GitHub runs the checks only after someone has chosen **Approve workflows to run**. |
| Dependabot | Monthly, and at once for vulnerabilities | Opens pull requests for all other dependencies |

The tests in `test/` run in Vitest without Electron. `tsconfig.json` covers the app and `tsconfig.test.json` the tests as well. Vitest doesn't check types, so `just lint` does.

## Dependencies

| Package | Purpose |
|---|---|
| castLabs Electron | Browser with Widevine |
| `@holusion/dbus-next` | D-Bus, for MPRIS and the check for a notification service |
| `@xhayper/discord-rpc` | Connection to the Discord app |
| `electron-conf` | Settings file |
| `electron-log` | Log |

`@xhayper/discord-rpc` brings `undici` along. Tonic doesn't use it, because it reaches Discord through the local socket. `overrides` in `package.json` keeps it on a version without known vulnerabilities.

The entries for `tar`, `minimatch`, and `semver` do the same for electron-builder, which uses them while building the package. They never reach the installed app. electron-builder 27 allows the repaired versions itself, so remove these entries when updating to it.
