# Privacy

Tonic has no server of its own, no analytics, and no telemetry, and it doesn't look for updates. Nobody who works on Tonic receives anything from it.

This page lists every service Tonic contacts, what that service learns, and what Tonic stores on your computer.

## Services Tonic contacts

| Service | When |
|---|---|
| [Apple](#apple) | Always |
| [Google](#google) | On the first start, then from time to time |
| [Discord](#discord) | Only while Discord Rich Presence is on |

Links that lead away from Apple's player open in your normal browser.

### Apple

Tonic opens Apple's website the way a browser does. Apple therefore learns what it would learn from any browser: your IP address, your account, and what you search for and play. The website also sends usage statistics to Apple. Tonic neither adds to them nor blocks them.

Tonic itself downloads only the covers for notifications, the tray menu, and the media controls. They come from Apple's image servers (`mzstatic.com`).

[Apple's privacy policy](https://www.apple.com/legal/privacy/) applies.

### Google

Apple protects its songs with Widevine, a module made by Google. Tonic downloads the module on its first start and checks from time to time for a newer version (`update.googleapis.com` and `gvt1.com`). Google sees your IP address, the version of the module and of the browser engine, and basic facts about your system. It learns nothing about what you play.

[Google's privacy policy](https://policies.google.com/privacy) applies.

### Discord

Discord Rich Presence is off until you turn it on. While it is on, Tonic passes this to the Discord app on your computer:

- the title, artist, and album
- the web address of the cover and of the song
- whether you use Apple Music or Apple Music Classical
- when the song started and when it will end

Discord sends this to its servers and shows it on your profile, where it appears under the name Sidra. Tonic doesn't contact Discord's servers itself.

[Discord's privacy policy](https://discord.com/privacy) applies.

## What Tonic stores on your computer

| Data | Where | Kept until |
|---|---|---|
| Settings, including the page you opened last | `~/.config/Tonic/config.json` | You delete it |
| Your Apple Music login and the website's data | `~/.config/Tonic/Partitions/sidra/` | You sign out or delete it |
| Log: pages you opened and settings you changed. It names songs only if their notification failed, or with `ELECTRON_LOG_LEVEL=debug`. | `~/.config/Tonic/logs/` | Newer entries replace it, after about 2 MB |
| Covers | `~/.cache/tonic/artwork/` | The first start after seven days without use |

Programs you run can ask Tonic for the current song, as they can with any media player on Linux.

To delete everything, quit Tonic and remove `~/.config/Tonic` and `~/.cache/tonic`.
