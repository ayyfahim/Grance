package core

import (
	"embed"
	"errors"
	"io/fs"
	"os"
	"path/filepath"
	"strings"
)

const (
	glassScript     = "zen-liquid-glass.uc.js"
	glassBlockStart = "// >>> Grance Liquid Glass (managed by Grance — do not edit between markers)"
	glassBlockEnd   = "// <<< Grance Liquid Glass"
)

//go:embed zen-liquid-glass.uc.js
var glassAssets embed.FS

// glassUserJSBlock holds early-startup prefs for native Windows 11 Acrylic
// backdrops and GPU-first WebRender compositing. These must live in user.js so
// Gecko reads them before initializing the graphics and window subsystems.
const glassUserJSBlock = glassBlockStart + "\n" +
	`user_pref("widget.windows.mica", true);` + "\n" +
	`user_pref("widget.windows.mica.toplevel-backdrop", 2);` + "\n" +
	`user_pref("widget.windows.mica.popups", 1);` + "\n" +
	`user_pref("zen.theme.acrylic-sidebar", true);` + "\n" +
	`user_pref("zen.theme.acrylic-urlbar", true);` + "\n" +
	`user_pref("zen.theme.dark-mode-bias", "0.25");` + "\n" +
	`user_pref("gfx.webrender.all", true);` + "\n" +
	`user_pref("gfx.webrender.compositor", true);` + "\n" +
	`user_pref("layers.gpu-process.enabled", true);` + "\n" +
	`user_pref("gfx.canvas.accelerated", true);` + "\n" +
	glassBlockEnd

// syncGlass installs or removes zen-liquid-glass.uc.js and manages the
// Grance Liquid Glass marker block inside <profile>/user.js without touching
// any of the user's own preferences.
func syncGlass(profileDir string, uninstall bool, log Logger) error {
	script := filepath.Join(profileDir, "chrome", "JS", glassScript)
	if uninstall {
		if err := removeFile(script, log); err != nil {
			return err
		}
		return syncGlassUserJS(filepath.Join(profileDir, "user.js"), true, log)
	}
	if err := copyAsset(glassAssets, glassScript, script, log); err != nil {
		return err
	}
	return syncGlassUserJS(filepath.Join(profileDir, "user.js"), false, log)
}

func syncGlassUserJS(path string, uninstall bool, log Logger) error {
	raw, err := os.ReadFile(path)
	if err != nil && !errors.Is(err, fs.ErrNotExist) {
		return err
	}
	exists := err == nil
	original := string(raw)
	eol := "\n"
	if strings.Contains(original, "\r\n") {
		eol = "\r\n"
	}
	normalized := strings.ReplaceAll(original, "\r\n", "\n")

	if uninstall {
		if !exists {
			return nil
		}
		cleaned, changed := stripManagedBlock(normalized, glassBlockStart, glassBlockEnd)
		if !changed {
			return nil
		}
		if strings.TrimSpace(cleaned) == "" {
			return removeFile(path, log)
		}
		out := strings.ReplaceAll(cleaned, "\n", eol)
		if err := os.WriteFile(path, []byte(out), 0o644); err != nil {
			return err
		}
		log.printf("Updated %s", path)
		return nil
	}

	updated := upsertManagedBlock(normalized, glassBlockStart, glassBlockEnd, glassUserJSBlock)
	out := strings.ReplaceAll(updated, "\n", eol)
	if exists && out == original {
		return nil
	}
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return err
	}
	if err := os.WriteFile(path, []byte(out), 0o644); err != nil {
		return err
	}
	log.printf("Wrote %s", path)
	return nil
}

func stripManagedBlock(text, startMarker, endMarker string) (string, bool) {
	start := strings.Index(text, startMarker)
	if start < 0 {
		return text, false
	}
	relEnd := strings.Index(text[start:], endMarker)
	if relEnd < 0 {
		return text, false
	}
	end := start + relEnd + len(endMarker)
	if end < len(text) && text[end] == '\n' {
		end++
	}
	before := strings.TrimRight(text[:start], "\n")
	after := strings.TrimLeft(text[end:], "\n")
	switch {
	case before == "" && after == "":
		return "", true
	case before == "":
		return after, true
	case after == "":
		return before + "\n", true
	default:
		return before + "\n\n" + after, true
	}
}

func upsertManagedBlock(text, startMarker, endMarker, block string) string {
	cleaned, _ := stripManagedBlock(text, startMarker, endMarker)
	trimmed := strings.TrimRight(cleaned, "\n")
	if trimmed == "" {
		return block + "\n"
	}
	return trimmed + "\n\n" + block + "\n"
}
