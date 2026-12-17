//go:build !windows

package main

import "zenmacinstaller/internal/core"

func applyPlatformGlass(string, string, bool, core.Logger) {}
