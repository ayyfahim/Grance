//go:build windows

package main

import (
	"encoding/json"
	"os"
	"path/filepath"
	"unsafe"

	"golang.org/x/sys/windows"
	"golang.org/x/sys/windows/registry"

	"zenmacinstaller/internal/core"
)

const (
	winGlassStateFile        = ".grance-win-glass.json"
	regDirectXGpuPrefs       = `Software\Microsoft\DirectX\UserGpuPreferences`
	regWindowsDWM            = `Software\Microsoft\Windows\DWM`
	regWindowsPersonalize    = `Software\Microsoft\Windows\CurrentVersion\Themes\Personalize`
	wmSettingChange          = 0x001A
	wmDWMColorizationChanged = 0x0320
	smtoAbortIfHung          = 0x0002
	hwndBroadcast            = 0xFFFF
)

type winGlassBackup struct {
	ExePath                string `json:"exePath"`
	HadGpuPref             bool   `json:"hadGpuPref"`
	PrevGpuPref            string `json:"prevGpuPref,omitempty"`
	HadColorPrevalence     bool   `json:"hadColorPrevalence"`
	PrevColorPrevalence    uint32 `json:"prevColorPrevalence"`
	HadEnableTransparency  bool   `json:"hadEnableTransparency"`
	PrevEnableTransparency uint32 `json:"prevEnableTransparency"`
}

// applyPlatformGlass configures Windows 11 user-level (HKCU) settings so Zen
// runs on the High Performance GPU and Windows' solid title-bar accent color
// does not block native Acrylic glass. Previous values are saved once and
// restored on uninstall. Errors are non-fatal so locked-down systems still
// complete installation cleanly.
func applyPlatformGlass(installDir, profileDir string, uninstall bool, log core.Logger) {
	if installDir == "" || profileDir == "" {
		return
	}
	statePath := filepath.Join(profileDir, "chrome", winGlassStateFile)
	if uninstall {
		restoreWindowsGlass(statePath, log)
		return
	}
	exePath := filepath.Join(filepath.Clean(installDir), zenExe)
	backupWindowsGlassOnce(statePath, exePath)

	if k, _, err := registry.CreateKey(registry.CURRENT_USER, regDirectXGpuPrefs, registry.SET_VALUE); err == nil {
		if err := k.SetStringValue(exePath, "GpuPreference=2;"); err == nil && log != nil {
			log("Pinned %s to High Performance GPU", exePath)
		}
		k.Close()
	}
	if k, _, err := registry.CreateKey(registry.CURRENT_USER, regWindowsPersonalize, registry.SET_VALUE); err == nil {
		_ = k.SetDWordValue("EnableTransparency", 1)
		k.Close()
	}
	if k, _, err := registry.CreateKey(registry.CURRENT_USER, regWindowsDWM, registry.SET_VALUE); err == nil {
		_ = k.SetDWordValue("ColorPrevalence", 0)
		k.Close()
	}
	broadcastWindowsThemeChange()
}

func backupWindowsGlassOnce(statePath, exePath string) {
	if fileExistsAt(statePath) {
		return
	}
	b := winGlassBackup{ExePath: exePath}
	if k, err := registry.OpenKey(registry.CURRENT_USER, regDirectXGpuPrefs, registry.QUERY_VALUE); err == nil {
		if v, _, err := k.GetStringValue(exePath); err == nil {
			b.HadGpuPref = true
			b.PrevGpuPref = v
		}
		k.Close()
	}
	if k, err := registry.OpenKey(registry.CURRENT_USER, regWindowsDWM, registry.QUERY_VALUE); err == nil {
		if v, _, err := k.GetIntegerValue("ColorPrevalence"); err == nil {
			b.HadColorPrevalence = true
			b.PrevColorPrevalence = uint32(v)
		}
		k.Close()
	}
	if k, err := registry.OpenKey(registry.CURRENT_USER, regWindowsPersonalize, registry.QUERY_VALUE); err == nil {
		if v, _, err := k.GetIntegerValue("EnableTransparency"); err == nil {
			b.HadEnableTransparency = true
			b.PrevEnableTransparency = uint32(v)
		}
		k.Close()
	}
	if data, err := json.MarshalIndent(b, "", "  "); err == nil {
		_ = os.MkdirAll(filepath.Dir(statePath), 0o755)
		_ = os.WriteFile(statePath, data, 0o644)
	}
}

func restoreWindowsGlass(statePath string, log core.Logger) {
	raw, err := os.ReadFile(statePath)
	if err != nil {
		return
	}
	var b winGlassBackup
	if err := json.Unmarshal(raw, &b); err != nil {
		_ = os.Remove(statePath)
		return
	}
	if b.ExePath != "" {
		if k, err := registry.OpenKey(registry.CURRENT_USER, regDirectXGpuPrefs, registry.SET_VALUE); err == nil {
			if b.HadGpuPref {
				_ = k.SetStringValue(b.ExePath, b.PrevGpuPref)
			} else {
				_ = k.DeleteValue(b.ExePath)
			}
			k.Close()
		}
	}
	if k, err := registry.OpenKey(registry.CURRENT_USER, regWindowsDWM, registry.SET_VALUE); err == nil {
		if b.HadColorPrevalence {
			_ = k.SetDWordValue("ColorPrevalence", b.PrevColorPrevalence)
		} else {
			_ = k.DeleteValue("ColorPrevalence")
		}
		k.Close()
	}
	if k, err := registry.OpenKey(registry.CURRENT_USER, regWindowsPersonalize, registry.SET_VALUE); err == nil {
		if b.HadEnableTransparency {
			_ = k.SetDWordValue("EnableTransparency", b.PrevEnableTransparency)
		}
		k.Close()
	}
	_ = os.Remove(statePath)
	broadcastWindowsThemeChange()
	if log != nil {
		log("Restored Windows GPU and transparency settings")
	}
}

func broadcastWindowsThemeChange() {
	user32 := windows.NewLazySystemDLL("user32.dll")
	send := user32.NewProc("SendMessageTimeoutW")
	var res uintptr
	param := utf16("ImmersiveColorSet")
	_, _, _ = send.Call(
		hwndBroadcast,
		wmSettingChange,
		0,
		uintptr(unsafe.Pointer(param)),
		smtoAbortIfHung,
		3000,
		uintptr(unsafe.Pointer(&res)),
	)
	_, _, _ = send.Call(
		hwndBroadcast,
		wmDWMColorizationChanged,
		0,
		0,
		smtoAbortIfHung,
		3000,
		uintptr(unsafe.Pointer(&res)),
	)
}
