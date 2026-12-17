"""Check the uncompressed Go embedded files before publishing from the repo root."""
from pathlib import Path
from zipfile import ZipFile

dist = Path("dist")
core = Path("installer/internal/core")
payload = [Path("zen-mac-tab-switcher.uc.js"), core / "zen-home.uc.js", core / "zen-liquid-glass.uc.js"]
payload.extend((core / "zen-home").glob("*"))

with ZipFile(dist / "Grance-macOS.zip") as archive:
    for name in ("Install", "Uninstall"):
        archive.getinfo(f"Grance/{name} Grance.command")
    for arch in ("amd64", "arm64"):
        suffix = "" if arch == "amd64" else "-arm64"
        for name in (f"Grance-Setup{suffix}.exe", f"grance-linux-{arch}", f"grance-macos-{arch}"):
            binary = (dist / name).read_bytes()
            for source in payload:
                if source.read_bytes() not in binary:
                    raise ValueError(f"{name} missing {source}")
            if name.startswith("grance-macos") and archive.read(f"Grance/.bin/{name}") != binary:
                raise ValueError(f"Wrong binary in macOS archive: {name}")
            print(f"{name} includes switcher, Zen Home, and Liquid Glass ({len(payload)} files)")
