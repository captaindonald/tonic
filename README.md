<h1 align="center">
  <img src="assets/tonic-lockup.png" alt="Tonic" width="480">
</h1>

<p align="center"><b>Apple Music as a desktop app for Arch Linux</b></p>

Tonic shows Apple's own web player in its own window and connects it to your desktop: media keys, notifications, a tray menu, themes, and a visualizer. It covers Apple Music and Apple Music Classical. To play full songs, you need an Apple Music subscription.

> [!NOTE]
> Tonic is a personal fork of [Sidra](https://github.com/wimpysworld/sidra) by Martin Wimpress, who wrote most of it. It supports Arch Linux and distributions based on it, and nothing else. On any other system, use Sidra.

<p align="center">
  <img src="docs/screenshot.webp" alt="An artist's albums in Tonic with the Tokyo Night theme. The visualizer strip moves behind the player bar." width="100%">
</p>

## Features

- **Media controls:** media keys, your panel, and tools like `playerctl` control playback, volume, shuffle, repeat, and the position in the song.
- **Tray menu:** the current song, playback controls, and the settings.
- **Eight themes,** or one made from your own colors.
- **Visualizer:** a strip behind the player bar, or a full window in two styles.
- **Notifications** with the cover when the song changes.
- **Last.fm scrobbling and Discord Rich Presence,** both off until you turn them on.
- **Back, Forward, and Reload buttons** in the sidebar, and volume control with the scroll wheel.
- **32 languages** for Tonic's own texts. It picks yours from the system settings.

## Install

Build the package on the computer that will run it:

```bash
sudo pacman -S --needed git npm nodejs-lts-krypton libxcrypt-compat
git clone https://github.com/captaindonald/tonic.git
cd tonic
npm ci
npm run build
npx electron-builder --linux pacman
sudo pacman -U release/*.pacman
```

Then start Tonic from your application launcher. There are no ready-made packages of new versions; the files on the [releases page](https://github.com/captaindonald/tonic/releases) stop at 0.4.3.

### Update

Tonic doesn't look for new versions. To update, run this in the `tonic` folder, then restart the app:

```bash
git pull
rm -rf release
npm ci
npm run build
npx electron-builder --linux pacman
sudo pacman -U release/*.pacman
```

The [changelog](CHANGELOG.md) lists what is new.

### Uninstall

```bash
sudo pacman -R tonic
rm -rf ~/.config/Tonic ~/.cache/tonic
```

The second command deletes your settings and your Apple Music login.

## Sign in

Choose **Sign In** and enter your Apple Account's email address or phone number, then your password. Passkeys and **Sign in with iPhone** don't work in Electron, which Tonic is built on, so Tonic hides them. You stay signed in when you restart the app.

## Tray menu

| Entry | What it does |
|---|---|
| Song, artist, album | Show what is playing |
| **Previous**, **Play**, **Next**, **Volume** | Control playback |
| **Player** | Switches between Apple Music and Apple Music Classical |
| **Start page** | Sets the page Tonic opens with. **Last session** reopens the page you were on. |
| **Close to tray** | Keeps the music playing when you close the window. A click on the tray icon brings the window back. |
| **Notifications** | Turns the notifications for new songs on or off |
| **Discord Rich Presence** | Shows the current song on your [Discord](#discord) profile |
| **Last.fm** | Connects your [Last.fm](#lastfm) account |
| **Style** | Changes the [theme](#themes) |
| **Visualizer** | Turns the strip on or off and opens the [full window](#visualizer) |
| **Zoom** | Enlarges the page, up to 200% |

## Media controls

Tonic speaks [MPRIS](https://specifications.freedesktop.org/mpris-spec/latest/), the standard that Linux desktops use to control media players. Media keys and the player controls in your panel therefore work without setup. In a terminal, `playerctl --player=tonic play-pause` does the same.

A few more shortcuts:

- Scroll over the volume control in the player bar to change the volume by 5% per step.
- Right-click Tonic in your application launcher for playback controls, if your launcher offers them.
- Links that start with `itms://` open in Tonic.

## Themes

The **Style** menu offers Apple Music's own look and eight themes: Catppuccin, Dracula, Everforest, Gruvbox, Nord, Rosé Pine, Solarized, and Tokyo Night. A theme applies to both Apple Music and Apple Music Classical and follows your system's light or dark setting. Dracula is always dark.

### Your own colors

Save your colors as `~/.config/Tonic/custom-theme.json`, then choose **Custom Theme** in the **Style** menu. The entry appears once the file is valid, and Tonic applies every later change as soon as you save it. This example is Tokyo Night:

```json
{
  "dark": {
    "base": "#1a1b26",
    "mantle": "#16161e",
    "crust": "#0f0f14",
    "surface0": "#292e42",
    "surface1": "#414868",
    "surface2": "#565f89",
    "overlay": "#545c7e",
    "text": "#c0caf5",
    "subtext1": "#a9b1d6",
    "subtext0": "#828bb8",
    "accent": "#7aa2f7",
    "accentHover": "#bb9af7"
  }
}
```

All twelve colors are required, each as `#` and six hexadecimal digits. An optional second block named `light`, with the same twelve names, is used while your system is set to light. Without it, the dark colors apply all the time.

| Color | Used for |
|---|---|
| `base` | Page background |
| `mantle` | Player bar and side panels |
| `crust` | Footer and shadows |
| `surface0` | Song display in the player bar, rows in song lists |
| `surface1` | Scroll bars and selected tabs |
| `surface2` | Borders and dividing lines |
| `text` | Main text |
| `subtext1`, `subtext0` | Secondary text |
| `overlay` | Faint text |
| `accent` | Buttons, selection, and the progress bar |
| `accentHover` | Buttons while you point at them or press them |

Apple colors the pages of albums and artists to match the cover, so `base` only shows on the other pages.

If Tonic goes back to Apple Music's look, a color is missing or misspelled. The [log](#files) names it.

### Your own CSS

To change more than colors, save your rules as `~/.config/Tonic/custom.css` and choose **Custom** in the **Style** menu. Apple can change its page at any time, so your rules may stop working one day.

## Visualizer

<p align="center">
  <img src="docs/visualizer.webp" alt="The Retro 3D style in the full window" width="100%">
</p>

A spectrum strip in your theme's accent color moves behind the player bar. To turn it off, clear **Visualizer** → **Player Bar** in the tray menu.

To open the full window, click the bars beside the volume control, press **Alt+V**, or choose **Visualizer** → **Open Full Window**. A click, **Alt+V**, or **Esc** closes it. It has two styles:

- **Spectrum** shows the cover, the song, and bars in the cover's colors.
- **Retro 3D** draws glowing ribbons and trails, like the visualizers of the early 2000s. It needs WebGL 2; without it, Tonic shows Spectrum.

If the picture runs ahead of the sound or behind it, open the full window and press **]** to show it later or **[** to show it sooner. Each press moves it by 10 milliseconds, and Tonic remembers the setting.

The visualizer only reads a copy of the sound. What you hear never passes through it. It needs full songs: the previews that Apple plays while you're signed out can't be read, so it stays still.

## Last.fm

Last.fm needs credentials that belong to whoever builds the app, and this repository contains none. The **Last.fm** menu therefore only appears if you add your own:

1. [Create a Last.fm API account](https://www.last.fm/api/account/create).
2. Before you build the package, set both values you get there:

   ```bash
   export SIDRA_LASTFM_API_KEY=your-api-key
   export SIDRA_LASTFM_API_SECRET=your-shared-secret
   ```

3. Build and install the package, then choose **Last.fm** → **Connect to Last.fm…** and approve Tonic in your browser.

The build saves the credentials in `assets/lastfm-credentials.json`, so you only have to set them once. Git ignores that file. Keep it that way, because the secret must not become public.

A song counts once you have played half of it, or four minutes of a long one. Songs of 30 seconds or less never count; that is Last.fm's rule. If Last.fm can't be reached, Tonic keeps the last 50 plays and sends them later.

**Disconnect** makes Tonic forget your account. To also withdraw its access, remove it under [Applications](https://www.last.fm/settings/applications) in your Last.fm settings.

## Discord

With **Discord Rich Presence** on, your Discord profile shows the song, its cover, and a link to it while the Discord app runs on the same computer. The entry disappears after 30 seconds of pause. Discord lists it under the name Sidra, because Tonic uses Sidra's registration there.

## Sound quality

Apple's web player delivers AAC at up to 256 kbps on Linux. Lossless audio and Dolby Atmos are not available there, so Tonic can't offer them. Tonic passes the sound on without changing it.

## Privacy

Tonic has no server, no analytics, and no telemetry. [Privacy](docs/PRIVACY.md) lists every service it contacts and everything it stores.

## Files

| Path | Contents |
|---|---|
| `~/.config/Tonic/config.json` | [Settings](docs/ARCHITECTURE.md#settings), and your Last.fm login if you connected one |
| `~/.config/Tonic/custom-theme.json`, `custom.css` | Your own theme |
| `~/.config/Tonic/logs/main.log` | Log |
| `~/.config/Tonic/Partitions/sidra/` | Your Apple Music login and the browser's data |
| `~/.cache/tonic/artwork/` | Covers, deleted after seven days without use |

## Development

You need Node.js 24, npm, and [just](https://just.systems/):

```bash
sudo pacman -S --needed nodejs-lts-krypton npm just actionlint
just install    # install the dependencies
just run        # build and start the app
just test       # run the tests
just lint       # check the types and the workflows
```

`just` on its own lists all recipes. `just package` also needs `libxcrypt-compat`, and the recipes that redraw icons need `librsvg` and `optipng`.

A copy started this way uses the same settings and login as the installed app, and only one of them can run at a time.

- [Architecture](docs/ARCHITECTURE.md) explains how the app works.
- [Contributing](CONTRIBUTING.md) covers commits, the changelog, and versions.
- [Security](SECURITY.md) explains how to report a vulnerability.

## License

[Blue Oak Model License 1.0.0](LICENSE), like Sidra.

Tonic is not affiliated with Apple. Apple Music is a trademark of Apple Inc.
