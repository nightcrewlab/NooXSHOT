<div align="center">

<img src="assets/icon.png" width="96" alt="NooXSHOT logo">

# NooXSHOT

**A fast, Lightshot-style screenshot tool that lives in your system tray.**
Press `Print Screen`, the screen freezes, drag an area, then annotate, blur, read the text (OCR), copy, save or upload.

[![Latest release](https://img.shields.io/github/v/release/nightcrewlab/NooXSHOT?style=flat-square&color=7c5cff)](https://github.com/nightcrewlab/NooXSHOT/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/nightcrewlab/NooXSHOT/total?style=flat-square&color=22d3ee)](https://github.com/nightcrewlab/NooXSHOT/releases)
![Platform](https://img.shields.io/badge/platform-Windows%2010%20%7C%2011-5b8cff?style=flat-square)
[![License: MIT](https://img.shields.io/badge/license-MIT-34d399?style=flat-square)](#license)

**English** · [Türkçe](README.tr.md)

[**⬇ Download for Windows**](https://github.com/nightcrewlab/NooXSHOT/releases/latest)

<img src="docs/screenshots/annotate.png" alt="NooXSHOT: annotating a screenshot with a box, highlighter, arrow, text and blur" width="900">

</div>

## Why NooXSHOT?

- **Instant.** The selection window is pre-loaded in the background and the screen is grabbed natively, so the freeze appears right after you press the key, even while a game is running.
- **Everything in one bar.** Draw, highlight, blur passwords, pick colors, read text, translate, search with Google Lens, copy, save or upload without opening another app.
- **Works offline.** OCR runs fully on your PC (English and Turkish data are bundled).
- **Stays up to date by itself.** New versions are pulled from GitHub Releases and installed silently in the background.
- **English and Turkish** interface, switchable at any time.
- **Free and open source** (MIT).

## Features

- **Lives in the system tray** and opens no window. Clicking the tray icon also starts a screenshot.
- **Always-listening shortcut:** `Print Screen` by default. It works even when another app is focused. Change it under tray menu > **Settings**.
- **Starts with Windows** (installed version; can be turned off in settings).
- **Lightshot-like area selection:** the screen freezes and you drag to select. Move the selection or resize it from 8 handles.
- **Multi-monitor:** all monitors freeze together. Select on any monitor or across two. Settings can limit it to the monitor under the cursor.
- **Annotation tools:** freehand pen, highlighter, line, arrow, rectangle, ellipse and **multiple text boxes**. Color (8 presets + custom), thickness and font size. Undo / redo.
- **Blur / redact tool:** pixelates passwords, usernames and other private areas before you share. Pixelation can't be reversed; thickness sets the block size.
- **Color picker:** shows the pixel under a magnifier anywhere on the screen; click to copy its HEX code (`#2B6CFF`).
- **Search with Google Lens:** uploads the selection temporarily and opens it in Google Lens.
- **OCR (text recognition):** reads the text in the selection. Every detected line is softly highlighted, like Live Text on iPhone. Either **Copy all**, or **drag over the image** to select text like normal text. **Join lines** removes line breaks when copying. English + Turkish language data ship with the app (works offline); other languages download on first use.
- **Translate OCR text:** opens the read text (selection or all) in Google Translate in the language you choose.
- **Upload to a free image host:** the link is copied to the clipboard automatically.
- **Save** opens a save dialog (PNG or JPEG). **Copy** puts the image on the clipboard only, no file is created.
- **Administrator mode for games:** if a game runs as administrator and swallows `Print Screen`, NooXSHOT can start elevated at login (one UAC prompt, then none).
- **Silent auto-update** from GitHub Releases.
- **Interface language:** English or Turkish (follows the system language by default).

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/ocr.png" alt="OCR mode with detected lines highlighted"><br><sub><b>OCR</b>: every line is detected and selectable like normal text. Copy, join lines or translate.</sub></td>
    <td width="50%"><img src="docs/screenshots/select.png" alt="Area selection with the toolbar"><br><sub><b>Select</b>: the screen freezes, drag an area and the tools appear next to it.</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/color-picker.png" alt="Color picker magnifier showing a HEX code"><br><sub><b>Color picker</b>: magnifier with HEX and RGB; click to copy.</sub></td>
    <td width="50%"><img src="docs/screenshots/settings.png" alt="Settings window"><br><sub><b>Settings</b>: shortcut, language, monitors, admin mode, OCR, upload and updates.</sub></td>
  </tr>
</table>

## Installation

### Download (recommended)

1. Go to the [latest release](https://github.com/nightcrewlab/NooXSHOT/releases/latest).
2. Download `NooXSHOT-Setup-x.y.z.exe` and run it. Installation is one click and needs no administrator rights.
3. NooXSHOT appears in the tray. Press `Print Screen` to try it.

From then on, updates arrive automatically and silently.

> Windows SmartScreen may warn about an unknown publisher because the installer isn't code-signed. Click **More info > Run anyway**.

### Run from source

Requires [Node.js](https://nodejs.org) 20 or later.

```bash
git clone https://github.com/nightcrewlab/NooXSHOT.git
cd NooXSHOT
npm install
npm start
```

The app goes to the tray. Press `Print Screen` to try it. In development mode (`npm start`), start-with-Windows and auto-update are inactive because they only make sense in the installed app.

### Build the Windows installer

Double-click **`Paketle.bat`**, or run:

```bash
npm run dist
```

The `dist/` folder will contain `NooXSHOT-Setup-x.y.z.exe`, its `.blockmap` and `latest.yml`. Nothing is uploaded anywhere.

## Usage

| Action | How |
| --- | --- |
| Start a screenshot | `Print Screen` (or your shortcut), or click the tray icon |
| Select an area | Drag. Double-click selects the whole screen |
| Move / resize selection | Drag inside / drag the handles. Arrow keys move 1 px, `Shift` + arrow 10 px |
| Switch tool | `V` move, `P` pen, `M` highlighter, `L` line, `A` arrow, `R` rectangle, `E` ellipse, `T` text |
| Straight line / square / circle | Hold `Shift` while drawing |
| Add a text box | Press `T`, click an empty spot, type. Click elsewhere to start another. `Ctrl+Enter` or `Esc` finishes |
| Edit / move text | With the text tool, click text to edit or drag to move. Deleting all the text removes the box |
| Blur | `B`, then drag over the area to redact |
| Color picker | `I`, hover the screen, click to copy the HEX. `Esc` leaves the tool |
| Undo / redo | `Ctrl+Z` / `Ctrl+Y` |
| Copy to clipboard | `Ctrl+C` or **Copy** |
| Save | `Ctrl+S` or **Save** |
| OCR | **OCR** button. Drag over the text to select, `Ctrl+C` to copy; `Ctrl+A` selects all |
| Cancel | `Esc` (or press the shortcut again) |

## Settings

Right-click the tray icon > **Settings**:

- **Shortcut:** click the button and press a new key (or combination). A single letter or number isn't allowed; add `Ctrl`, `Alt` or `Shift`. `F1`–`F24`, `Print Screen` and `Insert` work on their own.
- **Advanced key listening (for games):** also listens with a keyboard hook, which fixes `Print Screen` in some games. Turn it off if a game's anti-cheat complains.
- **Language:** Automatic (system language), English or Türkçe. Applies instantly.
- **Start automatically with Windows:** on / off.
- **Show notifications:** when off, "copied" and "saved" notifications are hidden. Errors and steps you need to take still show.
- **Capture all monitors:** freeze every screen, or only the one under the cursor.
- **Start as administrator at Windows login:** use this if `Print Screen` doesn't work because a game or its launcher runs as administrator. Asks for Windows approval (UAC) once, then starts elevated at every login via Task Scheduler without prompting. **Restart as administrator now** lets you try it right away. Security note: a program that can write to the folder of an elevated app could misuse that permission; only enable it if you need it.
- **OCR language:** Turkish + English by default. Other languages download on first use.
- **Translate to:** the language the OCR **Translate** button uses.
- **Join lines:** default OCR copy behaviour (can also be switched on the selection screen).
- **Upload service:** Catbox (permanent), Litterbox (24 hours) or Uguu. If one fails, the others are tried; with a temporary service selected it never falls back to permanent Catbox.
- **Open the link in the browser after upload.**
- **Update automatically and silently:** on by default. **Check now** checks manually.

<img src="docs/screenshots/settings-bottom.png" alt="OCR, upload and update settings" width="420">

Settings are stored in `settings.json` in your user folder (Windows: `%APPDATA%\NooXSHOT`).

## Automatic updates

NooXSHOT checks [GitHub Releases](https://github.com/nightcrewlab/NooXSHOT/releases) about 45 seconds after start and then every 4 hours. When a newer version exists:

1. It downloads in the background (only the changed parts when possible).
2. It waits until you're not using the app (no open selection screen or settings window, and at least a minute since your last screenshot).
3. It installs **silently**, with no installer window, and NooXSHOT starts again on its own.

You can turn this off in **Settings > Updates**, check manually with **Check now**, or use **Check for updates** in the tray menu. A downloaded update is also installed when you quit the app.

### Publishing a release (for maintainers)

1. Raise `version` in `package.json` (for example `1.2.0` → `1.3.0`).
2. Run `Paketle.bat`.
3. Create a GitHub release with the tag `v` + version (for example `v1.3.0`) and upload **all three** files from `dist/`: `NooXSHOT-Setup-x.y.z.exe`, `NooXSHOT-Setup-x.y.z.exe.blockmap` and `latest.yml`.

Installed copies pick it up on their next check. Versions older than 1.2.0 have no updater, so they need a one-time manual install of 1.2.0 or later.

## Project structure

```
NooXSHOT/
├── assets/                 Icons (SVG source + PNG/ICO) and OCR language data (tessdata)
├── docs/screenshots/       Images used in this README
├── scripts/
│   ├── make-icons.js       Builds PNG/ICO from the SVGs (npm run icons)
│   └── readme-shots.js     Regenerates the README screenshots
├── src/
│   ├── i18n/               English and Turkish strings (shared by all windows)
│   ├── main/               Main process: tray, hotkey, capture, OCR, upload, settings, updater
│   ├── preload/            Secure bridges (contextIsolation)
│   └── renderer/
│       ├── overlay/        Selection and editing screen
│       └── settings/       Settings window
├── test/                   Headless tests: smoke.js, features.js, multimonitor.js, latency.js, updater.js
└── Paketle.bat             One-click Windows build (no publishing)
```

## Troubleshooting

- **Print Screen doesn't work / "could not register the shortcut":** on Windows 11 the Snipping Tool can take over this key. Go to *Settings > Accessibility > Keyboard* and turn off *"Use the Print screen key to open screen capture"*, then restart NooXSHOT. Or pick a different key in settings.
- **Print Screen doesn't work in games:** the shortcut is listened for in two ways (Windows hotkey + keyboard hook); **Advanced key listening** is on by default. If it still doesn't fire:
  1. If the game or its launcher runs **as administrator**, Windows won't pass keys to normal apps. Enable **Start as administrator** in settings (or right-click `NooXSHOT.exe` > *Run as administrator*).
  2. Games with anti-cheat may block keyboard hooks. Turn **Advanced key listening** off and try another shortcut.
  3. Tray menu > **Show log file** shows what happens when you press the key. If there's no `kısayol tetiklendi` (shortcut fired) line, the key never reaches the app.
- **Exclusive fullscreen games:** the screen may not be capturable and the selection window may not appear on top. Switch the game to windowed or borderless fullscreen.
- **Selection screen opens slowly:** NooXSHOT keeps the selection window ready in the background (about 100 MB of extra memory) and passes the image uncompressed. If it's still slow, the last `seçim ekranı gösterildi` line in the log gives the timings in milliseconds; capture is usually the biggest part while a game is loading the GPU.
- **Multiple monitors with different scaling (DPI):** if the selection screen shifts, turn off *Capture all monitors*.
- **OCR is slow:** very large areas can take a few seconds. Selecting a smaller area helps.
- **Google search / upload doesn't work:** these rely on free third-party services. If they're down, the image is copied to the clipboard and the Lens page opens; paste with `Ctrl+V`.
- **Updates don't arrive:** check the status under **Settings > Updates**. Only the installed app updates itself, and the release must include `latest.yml`.

## Privacy

A screenshot leaves your computer only when you press **Upload** or **Search with Google Lens**. Uploaded images can be opened by anyone with the link. OCR runs entirely on your computer. The updater only downloads release files from this GitHub repository.

## License

MIT © NooXRii / NIGHTCREW
