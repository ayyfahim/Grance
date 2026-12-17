# Changelog

## 1.3.0

### New

- **Sleek Liquid Glass UI (`zen-liquid-glass.uc.js`).** Frosted glass styling across Zen Browser's window frame, floating compact sidebar, centered pill address bar, Spotlight and top-bar URL palettes, menus, popups, and floating pill Find bar, with true round corners, crisp Light/Dark suggestion readability, specular edges, and smooth GPU-composited motion—while keeping webpages crisp, solid, and fast.
- **GPU-first native backdrop setup.** Automatically configures Zen's native Windows 11 Acrylic backdrops (window, compact sidebar, address bar, and popups) and WebRender GPU compositing through a clean managed block in `user.js` (zero extra background helper apps, and existing user preferences are preserved).
- **Automatic Windows GPU & glass tuning.** On Windows, the installer pins Zen Browser to your High Performance GPU, ensures Transparency effects are enabled, and turns off solid title-bar accent colors that hide native Acrylic glass. Uninstalling restores your original Windows settings.
- **Live toggle & accessibility.** Set `grance.liquid-glass.enabled` to `false` in `about:config` to toggle Liquid Glass on or off without restarting. Respects OS "Reduce transparency" and "Reduce motion" settings.
- **Zen Home customization & glass polish.** Added custom wallpaper picker, gradient and opacity controls, appearance toggle, unified Liquid Glass focus halos across all themes, frosted panels and dialogs, and smoother animations.

## 1.2.0

First Grance release for Zen Browser. Every installer includes both features.

- **Ctrl+Tab** shows live previews in recent order, with workspace colors and rounded corners.
- **Zen Home** includes six themes, search, editable shortcuts, a clock and a 25-minute focus timer.
- Facebook and X icons work offline alongside the built-in shortcuts. Custom site icons load in the background.
- Zen Home has its own tab icon and follows light and dark workspace colors.

## 1.1.0

### New

- **macOS and Linux installer.** One terminal command (`curl … | bash`) finds Zen and your profile, installs, updates or uninstalls. It asks for `sudo` only when Zen's program folder belongs to the system, and checks each download against `SHA256SUMS`.
- **macOS double-click installer** (`ZenMacTabSwitcher-macOS.zip`) for people who'd rather not use the terminal.
- **Windows ARM64** installer (`ZenMacTabSwitcher-Setup-arm64.exe`).
- **Releases on GitHub.** Every installer is attached to each release, built and published by GitHub Actions when a version tag is pushed. CI tests the installer on Windows, macOS and Linux.
- The installer offers to **repair** the loader when a Zen update removed it (on macOS every Zen update does).
- `--help`, `--version`, `-y`/`--yes` and `--option=value` on the command line.

### Fixes

- Updating no longer overwrites the backup of your own `config.js`. Before, the second install replaced the backup with the installer's copy, and your original file was lost.
- Uninstalling now puts back the `config.js` / `config-prefs.js` that were there before the install, instead of only deleting ours.
- Updating no longer asks for administrator permission when only the script changed.
- Profiles with an absolute path in `profiles.ini` (`[Install…] Default=/full/path`) are found.
- `--zen-dir` now checks that the folder really contains Zen.
- Closing or renaming an **Essentials** or pinned tab while the switcher is open now updates the switcher. Zen keeps those tabs outside the normal tab strip, so the switcher missed their events.
- **W**/**Q** close the highlighted tab on non-Latin keyboard layouts (Cyrillic, Greek…).
- A right click on a preview no longer switches tabs on Windows and Linux (Ctrl+click on macOS still does).

## 1.0.0

- Initial release: macOS Cmd+Tab-style Ctrl+Tab tab switcher for Zen Browser (`zen-mac-tab-switcher.uc.js`).
- Windows one-click installer (`installer/ZenMacTabSwitcher-Setup.exe`).
