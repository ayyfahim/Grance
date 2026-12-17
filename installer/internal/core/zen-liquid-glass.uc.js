// ==UserScript==
// @name            Zen Liquid Glass
// @version         1.3.0
// @description     GPU-composited frosted Liquid Glass UI for Zen Browser: native Windows 11 Acrylic & macOS vibrancy, crisp glass borders, soft hover glow, and smooth motion.
// @include         main
// ==/UserScript==

/*
 * Toggle anytime in about:config (applies live, no restart needed):
 *   grance.liquid-glass.enabled   bool   true
 *
 * Uses native OS frosted glass (Windows 11 Acrylic / macOS vibrancy) and Zen's
 * WebRender GPU compositor. Zero background loops, zero extra helper apps, and
 * websites stay crisp and solid. Respects OS "Reduce transparency" and
 * "Reduce motion" settings.
 */
(() => {
  "use strict";

  if (window.location.href !== "chrome://browser/content/browser.xhtml") {
    return;
  }

  const PREF = "grance.liquid-glass.enabled";
  const STYLE_ID = "grance-liquid-glass-style";

  const CSS = `
/* Grance — Sleek Liquid Glass (GPU-composited) */
:root {
  --lg-spring: cubic-bezier(0.22, 1, 0.36, 1);
  --lg-surface: light-dark(rgba(255, 255, 255, 0.36), rgba(255, 255, 255, 0.07));
  --lg-surface-hover: light-dark(rgba(255, 255, 255, 0.58), rgba(255, 255, 255, 0.13));
  --lg-surface-active: light-dark(rgba(255, 255, 255, 0.74), rgba(255, 255, 255, 0.17));
  --lg-urlbar-bg: light-dark(rgba(248, 251, 255, 0.66), rgba(16, 20, 28, 0.62));
  --lg-border: light-dark(rgba(255, 255, 255, 0.62), rgba(255, 255, 255, 0.15));
  --lg-border-strong: light-dark(rgba(255, 255, 255, 0.85), rgba(255, 255, 255, 0.28));
  --lg-specular: inset 0 1px 0 light-dark(rgba(255, 255, 255, 0.82), rgba(255, 255, 255, 0.24));
  --lg-glow: color-mix(in srgb, var(--zen-primary-color, #7cb4ff) 32%, transparent);
  --lg-shadow: 0 12px 32px light-dark(rgba(15, 23, 42, 0.14), rgba(0, 0, 0, 0.44));
}

@media not (prefers-reduced-transparency: reduce) {
  :root {
    --zen-compact-mode-toolbar-acrylic-background: light-dark(
      rgba(246, 250, 255, 0.48),
      rgba(14, 18, 26, 0.48)
    ) !important;
    --zen-compact-mode-toolbar-outline-color: var(--lg-border) !important;
  }

  /* 1. Let native OS frosted glass (Windows 11 Acrylic / macOS vibrancy) shine cleanly through */
  @media (-moz-windows-mica) or (-moz-platform: macos) {
    #main-window[windowtype="navigator:browser"]:not([popup-window]),
    #zen-main-app-wrapper {
      background: transparent !important;
    }

    #zen-browser-background.zen-browser-generic-background {
      opacity: 0.62;
      transition: opacity 220ms var(--lg-spring);
    }
  }

  /* 2. Floating Compact Sidebar — frosted Liquid Glass panel */
  :is(#navigator-toolbox, .zen-library-space) .zen-toolbar-background:not(:-moz-window-inactive) {
    background: var(--zen-compact-mode-toolbar-acrylic-background) !important;
    backdrop-filter: blur(42px) saturate(185%) !important;
    box-shadow: var(--lg-specular), var(--lg-shadow) !important;
  }

  :is(#navigator-toolbox, .zen-library-space) .zen-toolbar-background::after {
    opacity: 0.38 !important;
  }

  :is(#navigator-toolbox, .zen-library-space) .zen-toolbar-background::before {
    outline: 1px solid var(--lg-border) !important;
  }

  /* 3. Sleek Liquid Glass Address Bar */
  #urlbar:not([breakout-extend]) .urlbar-background {
    background: var(--lg-surface) !important;
    border: 1px solid var(--lg-border) !important;
    box-shadow: var(--lg-specular) !important;
    border-radius: 10px !important;
    transition: background-color 180ms ease, border-color 180ms ease, box-shadow 220ms ease !important;
  }

  #urlbar:not([breakout-extend]):hover .urlbar-background {
    background: var(--lg-surface-hover) !important;
    border-color: var(--lg-border-strong) !important;
    box-shadow: var(--lg-specular), 0 0 14px var(--lg-glow) !important;
  }

  #urlbar[breakout-extend] {
    border: none !important;
    box-shadow: none !important;
  }

  #urlbar[breakout-extend] .urlbar-background {
    background: var(--lg-urlbar-bg) !important;
    backdrop-filter: blur(40px) saturate(185%) !important;
    border: 1px solid var(--lg-border-strong) !important;
    border-radius: 14px !important;
    box-shadow: var(--lg-specular), var(--lg-shadow), 0 0 24px var(--lg-glow) !important;
  }

  /* 4. Menus, Popups & Floating Find Bar */
  @media (-moz-windows-mica-popups) {
    menupopup,
    panel:not([type="arrow"][noautohide="true"]) {
      --panel-background-color: light-dark(
        rgba(250, 252, 255, 0.42),
        rgba(14, 18, 26, 0.46)
      ) !important;
      --arrowpanel-background: light-dark(
        rgba(250, 252, 255, 0.42),
        rgba(14, 18, 26, 0.46)
      ) !important;
    }
  }

  @media not (-moz-windows-mica-popups) {
    panel:not([type="arrow"][noautohide="true"]),
    menupopup {
      --panel-background: var(--lg-urlbar-bg) !important;
      --panel-background-color: var(--lg-urlbar-bg) !important;
      --arrowpanel-background: var(--lg-urlbar-bg) !important;
      --panel-border-color: var(--lg-border-strong) !important;
      --arrowpanel-border-color: var(--lg-border-strong) !important;
      --panel-border-radius: 13px !important;
      --arrowpanel-border-radius: 13px !important;
    }
  }

  findbar {
    background: var(--lg-urlbar-bg) !important;
    backdrop-filter: blur(32px) saturate(175%) !important;
    border: 1px solid var(--lg-border-strong) !important;
    border-radius: 14px !important;
    box-shadow: var(--lg-specular), var(--lg-shadow), 0 0 18px var(--lg-glow) !important;
  }
}

/* 5. URL Bar Rows, Tabs & Buttons — Glass Capsules with Soft Glow */
.urlbarView-row {
  border-radius: 10px !important;
  transition: background-color 150ms ease, transform 160ms var(--lg-spring) !important;
}

.urlbarView-row:hover {
  background-color: var(--lg-surface-hover) !important;
}

.urlbarView-row[selected] {
  box-shadow: var(--lg-specular), 0 0 12px var(--lg-glow) !important;
}

.tabbrowser-tab .tab-background {
  border-radius: 10px !important;
  border: 1px solid transparent;
  transition:
    transform 180ms var(--lg-spring),
    background-color 180ms ease,
    border-color 180ms ease,
    box-shadow 220ms ease !important;
}

.tabbrowser-tab:not([selected]):hover .tab-background {
  background: var(--lg-surface-hover) !important;
  border-color: var(--lg-border) !important;
  box-shadow: var(--lg-specular), 0 4px 12px light-dark(rgba(15, 23, 42, 0.08), rgba(0, 0, 0, 0.22)) !important;
  transform: translateX(2px);
}

:root[zen-right-side="true"] .tabbrowser-tab:not([selected]):hover .tab-background {
  transform: translateX(-2px);
}

.tabbrowser-tab:is([selected], [visuallyselected]) .tab-background {
  background: var(--lg-surface-active) !important;
  border: 1px solid var(--lg-border-strong) !important;
  box-shadow: var(--lg-specular), 0 4px 16px var(--lg-glow) !important;
}

.tabbrowser-tab:active .tab-background {
  transform: scale(0.98) !important;
}

toolbarbutton.toolbarbutton-1 > .toolbarbutton-icon,
toolbarbutton.toolbarbutton-1 > .toolbarbutton-badge-stack,
#tabs-newtab-button,
#zen-current-workspace-indicator {
  border-radius: 9px !important;
  transition:
    transform 160ms var(--lg-spring),
    background-color 170ms ease,
    box-shadow 200ms ease !important;
}

toolbarbutton.toolbarbutton-1:not([disabled="true"]):hover > .toolbarbutton-icon,
toolbarbutton.toolbarbutton-1:not([disabled="true"]):hover > .toolbarbutton-badge-stack,
#tabs-newtab-button:hover {
  background-color: var(--lg-surface-hover) !important;
  box-shadow: var(--lg-specular), 0 0 12px var(--lg-glow) !important;
}

toolbarbutton.toolbarbutton-1:not([disabled="true"]):active > .toolbarbutton-icon,
toolbarbutton.toolbarbutton-1:not([disabled="true"]):active > .toolbarbutton-badge-stack,
#tabs-newtab-button:active {
  transform: scale(0.92) !important;
}

menuitem,
menu,
.subviewbutton {
  border-radius: 8px !important;
  transition: background-color 140ms ease, transform 150ms var(--lg-spring) !important;
}

menuitem:not([disabled="true"]):hover,
menu:not([disabled="true"]):hover,
.subviewbutton:not([disabled="true"]):hover {
  background-color: var(--lg-surface-hover) !important;
}

/* 6. Clean Glass Bezel Around Solid Webpage Content */
:root:not([inDOMFullscreen="true"]):not([popup-window]) #tabbrowser-tabbox #tabbrowser-tabpanels .browserSidebarContainer {
  outline: 1px solid var(--lg-border);
  outline-offset: -1px;
  box-shadow: 0 8px 28px light-dark(rgba(15, 23, 42, 0.12), rgba(0, 0, 0, 0.38)) !important;
}

/* Respect OS "Reduce motion" accessibility setting */
@media (prefers-reduced-motion: reduce) {
  .tabbrowser-tab:not([selected]):hover .tab-background,
  :root[zen-right-side="true"] .tabbrowser-tab:not([selected]):hover .tab-background,
  .tabbrowser-tab:active .tab-background,
  toolbarbutton.toolbarbutton-1:not([disabled="true"]):active > .toolbarbutton-icon,
  toolbarbutton.toolbarbutton-1:not([disabled="true"]):active > .toolbarbutton-badge-stack,
  #tabs-newtab-button:active {
    transform: none !important;
  }

  .tabbrowser-tab .tab-background,
  .urlbarView-row,
  toolbarbutton.toolbarbutton-1 > .toolbarbutton-icon,
  toolbarbutton.toolbarbutton-1 > .toolbarbutton-badge-stack,
  #tabs-newtab-button,
  #zen-current-workspace-indicator,
  menuitem,
  menu,
  .subviewbutton {
    transition: none !important;
  }
}
`;

  function isEnabled() {
    try {
      return Services.prefs.getBoolPref(PREF, true);
    } catch {
      return true;
    }
  }

  function sync() {
    const existing = document.getElementById(STYLE_ID);
    if (!isEnabled()) {
      if (existing) existing.remove();
      return false;
    }
    if (!existing) {
      const style = document.createElement("style");
      style.id = STYLE_ID;
      style.textContent = CSS;
      const mount = document.head || document.documentElement;
      if (mount) mount.appendChild(style);
    }
    return true;
  }

  const observer = {
    observe() {
      sync();
    },
  };

  sync();

  if (typeof Services !== "undefined" && Services.prefs?.addObserver) {
    Services.prefs.addObserver(PREF, observer);
    window.addEventListener(
      "unload",
      () => {
        try {
          Services.prefs.removeObserver(PREF, observer);
        } catch {}
      },
      { once: true }
    );
  }

  window.gGranceLiquidGlass = {
    get enabled() {
      return isEnabled();
    },
    sync,
  };
})();
