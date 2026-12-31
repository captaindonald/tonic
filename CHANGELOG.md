# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/2.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
[CONTRIBUTING.md](CONTRIBUTING.md#changelog-and-versions) says what the version number covers.

Tonic split off from [Sidra](https://github.com/wimpysworld/sidra) after version 0.4.1. Versions up to and including 0.4.1 are [Sidra releases](https://github.com/wimpysworld/sidra/releases).

## [Unreleased]

## [0.6.0] - 2026-12-31

### Removed

- **Breaking:** Last.fm. Its menu only appeared in packages built with your own Last.fm API credentials. If you used it, choose **Last.fm** → **Disconnect** before you update, and remove Tonic under [Applications](https://www.last.fm/settings/applications) in your Last.fm settings. Then delete `assets/lastfm-credentials.json`, because Git no longer ignores it.

## [0.5.0] - 2026-12-31

Tonic gains a visualizer, and from here on supports only Arch Linux and distributions based on it.

### Added

- A visualizer: a spectrum strip behind the player bar, and a full-window view in two styles, Spectrum and Retro 3D. The full window opens from the button beside the volume control, from the tray menu, or with Alt+V. The `[` and `]` keys line it up with the sound.

### Changed

- The package depends on the six libraries Tonic uses, and on nothing else: `alsa-lib`, `gtk3`, `libnotify`, `libpulse`, `mesa`, and `nss`.

### Removed

- **Breaking:** Support for every system except Arch Linux and distributions based on it. The AppImage, deb, rpm, and Nix packages are gone, and so is the code for macOS and Windows. On those systems, use [Sidra](https://github.com/wimpysworld/sidra).
- **Breaking:** The built-in updater, the notification about new versions, and the update status in the tray menu. To update, rebuild the package; see [Update](README.md#update).

### Fixed

- **Last session** no longer opens one of Apple's subscription offers instead of the page you were on.
- Links to your library (`itms://music.apple.com/deeplink?p=library`) open it. They led to a page that said "Page Not Found".
- Tonic no longer downloads a spelling dictionary from Google on its first start. It never used it.
- pacman shows a description for the package, and names Tonic as its packager instead of Sidra's author, who doesn't build it.
- `just clear` and `just logs` use Tonic's folders instead of Sidra's. `just clear` now deletes your settings and your Apple Music login, as it says.

### Security

- CVE-2026-102674, CVE-2026-102675, CVE-2026-102676, CVE-2026-102677, CVE-2026-115570: high-severity vulnerabilities in Electron, which displays Apple's website. The same update fixes six less severe ones: CVE-2026-113796, CVE-2026-113797, CVE-2026-113798, CVE-2026-113800, CVE-2026-114121, and CVE-2026-114122.
- CVE-2026-19534, CVE-2026-84961, CVE-2026-87018, CVE-2026-109383, CVE-2026-109829, CVE-2026-109869: high-severity vulnerabilities in undici, fixed together with twelve less severe ones. undici comes with the Discord library, and Tonic never sends a request through it.
- CVE-2026-140009, CVE-2026-162250, CVE-2026-162251, CVE-2026-162252, CVE-2026-162253: denial of service in ws. It also comes with the Discord library, and Tonic doesn't use it either: it reaches Discord through a local socket.

## [0.4.3] - 2026-08-26

### Changed

- The description in the application launcher and in the About window is shorter.

### Fixed

- The packages show Tonic's icon instead of Sidra's.
- The check for new versions looks at Tonic's releases instead of Sidra's.

## [0.4.2] - 2026-08-26

The first version of Tonic, based on Sidra 0.4.1.

### Added

- The Tokyo Night and Everforest themes.
- Your own themes: list your colors in `custom-theme.json`, and Tonic applies them as soon as you save the file.
- Full-screen control for media players that use MPRIS.
- A `PKGBUILD` for Arch Linux.

### Changed

- **Breaking:** The app is called Tonic instead of Sidra and has its own icon and logo. Its settings are in `~/.config/Tonic`, and its MPRIS name is `org.mpris.MediaPlayer2.tonic`. Nothing is copied from an existing Sidra installation, so sign in again.

### Removed

- **Breaking:** The packages for macOS and Windows, and the one in the Snap Store.
- Last.fm from the published packages, because they carry no Last.fm API credentials.

### Fixed

- Pages scroll more smoothly. The volume control no longer holds up scrolling everywhere else on the page ([#4](https://github.com/captaindonald/tonic/issues/4)).

[Unreleased]: https://github.com/captaindonald/tonic/compare/0.6.0...HEAD
[0.6.0]: https://github.com/captaindonald/tonic/compare/0.5.0...0.6.0
[0.5.0]: https://github.com/captaindonald/tonic/compare/0.4.3...0.5.0
[0.4.3]: https://github.com/captaindonald/tonic/compare/0.4.2...0.4.3
[0.4.2]: https://github.com/captaindonald/tonic/compare/0.4.1...0.4.2
