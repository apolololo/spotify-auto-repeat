<p align="center"><img src="https://raw.githubusercontent.com/apolololo/spotify-auto-repeat/main/logo/logo.png" width="120" alt="Auto Repeat logo"></p>

# Auto Repeat: smart repeat for Spotify

## What is this
Auto Repeat is a [Spicetify](https://spicetify.app) extension that upgrades Spotify's **repeat button**.

- Click the repeat button and a **mini-menu** opens: Off, Playlist or Song, in one click.
- Put a song on repeat, **skip it, and the next song keeps the same repeat** (like SoundCloud). No more reaching for Spotify to turn repeat back on.
- Choose **how many times** each song plays (2×, 3×, 5×, 10× or ∞), then the next song starts with the same rule.
- Stop the repeat **by itself** after some minutes or some songs, with any number you like.
- A custom **icon** on the repeat button shows your setting at a glance.

Made by [@justttapo](https://x.com/justttapo) · Not affiliated with, or endorsed by, Spotify.

![Mini-menu](https://raw.githubusercontent.com/apolololo/spotify-auto-repeat/main/preview.png)

## Install
Open a terminal for the commands below: on Windows press the Windows key, type `PowerShell`, press Enter. On macOS press Cmd+Space, type `Terminal`. On Linux press Ctrl+Alt+T.

**1. Spicetify.** Check if you have it with `spicetify -v`. If it prints a version, go to step 2. Otherwise install it (official commands), then close and reopen the terminal. When it asks about the Marketplace, type `Y` and press Enter.

Windows:
```powershell
iwr -useb https://raw.githubusercontent.com/spicetify/cli/main/install.ps1 | iex
```
macOS and Linux:
```bash
curl -fsSL https://raw.githubusercontent.com/spicetify/cli/main/install.sh | sh
```
Spotify must be the desktop app from [spotify.com](https://www.spotify.com/download/) (Windows: [direct installer](https://download.scdn.co/SpotifySetup.exe), not the Microsoft Store version; Linux: not the Snap version).

**2. Auto Repeat.** Pick one:
- **Marketplace (easiest):** in Spotify, open the Marketplace (shopping bag icon), then Extensions, search `Auto Repeat` and click Install.
- **One command:**

Windows:
```powershell
irm https://raw.githubusercontent.com/apolololo/spotify-auto-repeat/main/tools/install.ps1 | iex
```
macOS and Linux:
```bash
curl -fsSL https://raw.githubusercontent.com/apolololo/spotify-auto-repeat/main/tools/install.sh | bash
```

**3. First launch.** A round Auto Repeat button appears in Spotify's top bar. Click it and choose your language. That's all: click Spotify's repeat button to open the mini-menu.

After a Spotify update, run `spicetify backup apply` if the button disappears.

## How it works
Click Spotify's repeat button to open the mini-menu, click it again (or anywhere outside) to close it. The menu keeps the same size whatever you choose: options that do not apply to the chosen mode are dimmed with a small label that says why.

- **Repeat mode**: Off, Whole list or Song. *Whole list* repeats what is playing, whether it is a playlist, an album, a mix, an artist or a radio.
- **Keep for next songs**: if Spotify resets your repeat when you skip a song, it is put back (on by default).
- **Plays per song** (Song mode): 2, 3, 5 or 10 plays, any number you type (2 to 99), or ∞ until you skip. Then the next song starts with the same rule.
- **Auto-stop**: the repeat turns itself off after a time (15 min, 30 min, 1 h, 2 h or any number of minutes, 1 to 720) or after a number of songs (3, 5, 10, 20 or any number, 1 to 999).
- **Custom icon**: replaces Spotify's repeat icon: list = whole list, ∞ = song on loop, a number ringed by one stroke per play (triangle for 3, square for 4... a plain circle above 10) that fill up as the plays go by, a small clock = auto-stop active. Hover the button for a text summary.
- **Shift + click** on the repeat button keeps Spotify's normal behavior for one click.
- **Spotify mini player** (picture-in-picture window): the repeat button there gets the same custom icon, and a click cycles None, Whole list, Song with your saved settings. The full menu opens from the main window.

The round menu in Spotify's top bar holds the general settings only (and a "My other extensions" button with the author's other extension): the on/off switch (Spotify's button then works exactly as before), custom icon, remember at startup, language, appearance, updates and bug reports.

## Features
- Mini-menu with simple, clear options, opened from Spotify's own repeat button, and an icon that shows your settings at a glance.
- Matches the [mcloud](https://github.com/mcloudHQ/mcloud) Spicetify theme automatically (its glass look, accent colour, light or dark). With any other theme, the default design is used. Change it with the palette button: Automatic, Default, mcloud, Modern or Soft.
- Six languages: French, English, Spanish, Portuguese (Brazil), German and Hindi.
- Updates: a popup at each launch shows what is new, nothing installs until you click Update.
- If a release is faulty, the app can go back to a stable version by itself, and a short notice appears in the menu.

## Bugs and ideas
Click the bug button at the top right of the menu. The form fills in your versions and system, then opens a ready GitHub issue or copies the message. A free GitHub account is needed. No account? Message [@justttapo](https://x.com/justttapo) on X.

## The button is missing from the top bar?
Open your profile menu (your avatar) and click **Auto Repeat**. It opens the same menu. Some themes can hide top bar buttons, the extension puts its button back by itself within a few seconds.

## Installed twice?
Nothing to do. If both the Marketplace and manual copies are found, the newest one runs by itself (the Marketplace one when versions are equal) and the other stays asleep.

## Turn off or remove
Marketplace install: use the Marketplace. Otherwise run (then Spotify restarts):
```
spicetify config extensions auto-repeat.js-
spicetify apply
```

## Privacy
- Auto Repeat stores only its settings, inside Spotify, on your computer. It does not read or save your listening history.
- An anonymous counter sends a short signal every few minutes while Spotify is open: a random install code, the extension version, your system (Windows, macOS or Linux), the install type and the language. It never contains your name, what you listen to or your IP address. The settings menu shows a discreet count of people online. If the counter server is unreachable or not set up, nothing is shown and nothing breaks.
- Updates are downloaded from this repository.

## License
© 2026 justttapo (apolololo). All rights reserved. Free to use and to share the link; no modification, republishing or selling. See [LICENSE](LICENSE).

## Support
Auto Repeat is free. If you enjoy it, you can [buy me a coffee](https://buymeacoffee.com/justttapo).

Third-party notices are in [THIRD_PARTY.md](THIRD_PARTY.md).
