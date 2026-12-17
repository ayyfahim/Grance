// ==UserScript==
// @name            Zen Liquid Glass
// @version         1.3.0
// @description     GPU-composited frosted Liquid Glass UI for Zen Browser: native Windows 11 Acrylic & macOS vibrancy, floating rounded glass cards, crisp contrast, and smooth motion.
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

  const HTML_NS = "http://www.w3.org/1999/xhtml";
  const PREF = "grance.liquid-glass.enabled";
  const STYLE_ID = "grance-liquid-glass-style";

  const CSS = `
/* ==========================================================================
   Grance — Sleek Liquid Glass (GPU-Composited, Light & Dark Balanced)
   ========================================================================== */
:root {
  --lg-spring: cubic-bezier(0.22, 1, 0.36, 1);

  /* Luminous frosted glass fills — airy crystal in Light, smoky obsidian in Dark */
  --lg-sidebar-bg: light-dark(rgba(250, 252, 255, 0.48), rgba(20, 25, 36, 0.46));
  --lg-topbar-bg: light-dark(rgba(250, 252, 255, 0.48), rgba(20, 25, 36, 0.44));
  --lg-elevated-bg: light-dark(rgba(252, 253, 255, 0.64), rgba(18, 23, 34, 0.62));

  /* Interactive glass capsules (URL pill, tabs, buttons) */
  --lg-pill-bg: light-dark(rgba(255, 255, 255, 0.46), rgba(255, 255, 255, 0.08));
  --lg-pill-hover: light-dark(rgba(255, 255, 255, 0.72), rgba(255, 255, 255, 0.14));
  --lg-tab-hover: light-dark(rgba(15, 23, 42, 0.06), rgba(255, 255, 255, 0.095));
  --lg-tab-active: light-dark(rgba(255, 255, 255, 0.56), rgba(255, 255, 255, 0.16));
  --lg-row-selected: light-dark(rgba(15, 23, 42, 0.095), rgba(255, 255, 255, 0.14));

  /* Delicate dual-rim refractive glass borders */
  --lg-hairline: light-dark(rgba(15, 23, 42, 0.085), rgba(255, 255, 255, 0.14));
  --lg-hairline-strong: light-dark(rgba(15, 23, 42, 0.115), rgba(255, 255, 255, 0.22));
  --lg-specular-top: inset 0 1px 0 light-dark(rgba(255, 255, 255, 0.90), rgba(255, 255, 255, 0.28));
  --lg-specular-ring: inset 0 0 0 1px light-dark(rgba(255, 255, 255, 0.52), rgba(255, 255, 255, 0.09));

  /* Neutral optical elevation shadows (no neon halo in Light mode) */
  --lg-shadow-card: 0 24px 58px light-dark(rgba(15, 23, 42, 0.16), rgba(0, 0, 0, 0.56)),
                    0 4px 14px light-dark(rgba(15, 23, 42, 0.07), rgba(0, 0, 0, 0.30));
  --lg-shadow-pill: 0 2px 10px light-dark(rgba(15, 23, 42, 0.07), rgba(0, 0, 0, 0.26));
  --lg-glow: light-dark(
    rgba(15, 23, 42, 0.04),
    color-mix(in srgb, var(--zen-primary-color, #6da8ff) 16%, transparent)
  );

  --zen-compact-mode-toolbar-acrylic-background: var(--lg-sidebar-bg) !important;
  --zen-compact-mode-toolbar-outline-color: var(--lg-hairline) !important;
}

@media not (prefers-reduced-transparency: reduce) {
  /* 1. Native OS Frosted Glass Base (Windows 11 Acrylic / macOS vibrancy) */
  @media (-moz-windows-mica) or (-moz-platform: macos) {
    #main-window[windowtype="navigator:browser"]:not([popup-window]),
    #zen-main-app-wrapper {
      background: transparent !important;
    }

    /* Keep workspace tint subtle so clean native Acrylic shines through */
    #zen-browser-background.zen-browser-generic-background {
      opacity: 0.20 !important;
      transition: opacity 220ms var(--lg-spring);
    }
  }

  /* 2. Floating Compact Sidebar — true rounded floating Liquid Glass card */
  :root[zen-compact-mode="true"]:not([customizing]):not([inDOMFullscreen="true"]) #navigator-toolbox:not([animate="true"]) #titlebar {
    margin: 6px 8px 10px 6px !important;
    padding: 12px 10px 14px 10px !important;
    border-radius: 18px !important;
    corner-shape: round !important;
  }

  :is(#navigator-toolbox, .zen-library-space) .zen-toolbar-background:not(:-moz-window-inactive) {
    background: var(--lg-sidebar-bg) !important;
    backdrop-filter: blur(44px) saturate(195%) brightness(1.06) !important;
    border-radius: 18px !important;
    corner-shape: round !important;
    box-shadow: var(--lg-specular-top), var(--lg-specular-ring), var(--lg-shadow-card) !important;
  }

  :is(#navigator-toolbox, .zen-library-space) .zen-toolbar-background::before,
  :is(#navigator-toolbox, .zen-library-space) .zen-toolbar-background::after {
    border-radius: 18px !important;
    corner-shape: round !important;
  }

  :is(#navigator-toolbox, .zen-library-space) .zen-toolbar-background::after {
    opacity: 0.10 !important;
  }

  :is(#navigator-toolbox, .zen-library-space) .zen-toolbar-background::before {
    outline: 1px solid var(--lg-hairline-strong) !important;
    outline-offset: -1px !important;
  }

  /* 3. Floating Top Toolbar (when hidden in compact mode) — frosted glass bar */
  #zen-appcontent-navbar-wrapper .zen-toolbar-background {
    background: var(--lg-topbar-bg) !important;
    backdrop-filter: blur(44px) saturate(190%) brightness(1.04) !important;
    border-radius: 14px !important;
    corner-shape: round !important;
    box-shadow: var(--lg-specular-top), var(--lg-specular-ring), 0 8px 24px light-dark(rgba(15, 23, 42, 0.11), rgba(0, 0, 0, 0.42)) !important;
  }

  #zen-appcontent-navbar-wrapper .zen-toolbar-background::before,
  #zen-appcontent-navbar-wrapper .zen-toolbar-background::after {
    border-radius: 14px !important;
    corner-shape: round !important;
  }

  #zen-appcontent-navbar-wrapper .zen-toolbar-background::after {
    opacity: 0.08 !important;
  }

  #zen-appcontent-navbar-wrapper .zen-toolbar-background::before {
    outline: 1px solid var(--lg-hairline) !important;
    outline-offset: -1px !important;
  }

  /* 4. Sleek Centered Pill Address Bar + Deep Frosted Floating Spotlight Palette */
  #urlbar-container:has(#urlbar[open][zen-floating-urlbar="true"]) {
    background: transparent !important;
    box-shadow: none !important;
  }

  :root:not([zen-single-toolbar="true"]) #urlbar:not([breakout-extend]) {
    max-width: 620px !important;
    margin-inline: auto !important;
  }

  #urlbar:not([breakout-extend]) .urlbar-background {
    background: var(--lg-pill-bg) !important;
    border: 1px solid var(--lg-hairline) !important;
    border-radius: 999px !important;
    corner-shape: round !important;
    box-shadow: var(--lg-specular-top), 0 1px 4px light-dark(rgba(15, 23, 42, 0.05), rgba(0, 0, 0, 0.22)) !important;
    transition: background-color 180ms ease, border-color 180ms ease, box-shadow 220ms ease !important;
  }

  #urlbar:not([breakout-extend]):hover .urlbar-background {
    background: var(--lg-pill-hover) !important;
    border-color: var(--lg-hairline-strong) !important;
    box-shadow: var(--lg-specular-top), var(--lg-shadow-pill), 0 0 14px var(--lg-glow) !important;
  }

  #urlbar:not([breakout-extend]) .urlbar-input-container {
    padding-inline: 12px !important;
  }

  #urlbar[breakout-extend] {
    border: none !important;
    border-radius: 20px !important;
    corner-shape: round !important;
    box-shadow: none !important;
  }

  /* Keep Zen's opaque acrylic underlay strictly inside the 20px round card so dark/light corners never poke out */
  #zen-urlbar-underlay {
    border-radius: 20px !important;
    corner-shape: round !important;
    clip-path: inset(1px round 19px) !important;
  }

  /* Keep top-bar clicked URL bar sleek, centered, and cleanly inset below the top window edge */
  :root:not([zen-single-toolbar="true"]) #urlbar[breakout-extend]:not([zen-floating-urlbar="true"]) {
    top: 4px !important;
    left: 50% !important;
    translate: -50% 0% !important;
    width: min(740px, calc(100vw - 32px)) !important;
    max-width: min(740px, calc(100vw - 32px)) !important;
    --urlbar-container-height: 48px !important;
    --urlbar-margin-inline: 12px !important;
  }

  :root:not([zen-single-toolbar="true"]) #urlbar[breakout-extend]:not([zen-floating-urlbar="true"]) > .urlbar-input-container {
    padding-inline: 14px !important;
    gap: 4px !important;
  }

  :root:not([zen-single-toolbar="true"]) #urlbar[breakout-extend]:not([zen-floating-urlbar="true"]) #identity-box {
    margin-inline-start: 2px !important;
    margin-inline-end: 6px !important;
  }

  #urlbar[breakout-extend] .urlbar-background {
    background: var(--lg-elevated-bg) !important;
    backdrop-filter: blur(52px) saturate(200%) brightness(1.06) !important;
    border: 1px solid var(--lg-hairline-strong) !important;
    border-radius: 20px !important;
    corner-shape: round !important;
    box-shadow: var(--lg-specular-top), var(--lg-specular-ring), var(--lg-shadow-card), 0 0 24px var(--lg-glow) !important;
  }

  /* 5. Native Windows 11 Frosted Menus, Popups & Floating Find Bar */
  @media (-moz-windows-mica-popups) {
    menupopup,
    panel:not([type="arrow"][noautohide="true"]) {
      --panel-background-color: light-dark(
        rgba(250, 252, 255, 0.56),
        rgba(18, 22, 32, 0.54)
      ) !important;
      --arrowpanel-background: light-dark(
        rgba(250, 252, 255, 0.56),
        rgba(18, 22, 32, 0.54)
      ) !important;
    }
  }

  @media not (-moz-windows-mica-popups) {
    panel:not([type="arrow"][noautohide="true"]),
    menupopup {
      --panel-background: var(--lg-elevated-bg) !important;
      --panel-background-color: var(--lg-elevated-bg) !important;
      --arrowpanel-background: var(--lg-elevated-bg) !important;
      --panel-border-color: var(--lg-hairline-strong) !important;
      --arrowpanel-border-color: var(--lg-hairline-strong) !important;
      --panel-border-radius: 14px !important;
      --arrowpanel-border-radius: 14px !important;
    }
  }

  findbar {
    background: var(--lg-elevated-bg) !important;
    backdrop-filter: blur(44px) saturate(190%) !important;
    border: 1px solid var(--lg-hairline-strong) !important;
    border-radius: 14px !important;
    corner-shape: round !important;
    box-shadow: var(--lg-specular-top), var(--lg-specular-ring), 0 8px 26px light-dark(rgba(15, 23, 42, 0.12), rgba(0, 0, 0, 0.44)) !important;
    margin-inline: 8px !important;
    padding-inline: 6px !important;
  }

  findbar:not([hidden]) {
    margin-block: 6px 8px !important;
  }

  findbar .findbar-textbox {
    background: var(--lg-pill-bg) !important;
    border: 1px solid var(--lg-hairline) !important;
    border-radius: 999px !important;
    corner-shape: round !important;
    padding: 4px 12px !important;
    outline: none !important;
    transition: background-color 160ms ease, border-color 160ms ease, box-shadow 180ms ease !important;
  }

  findbar .findbar-textbox:focus {
    background: var(--lg-pill-hover) !important;
    border-color: var(--lg-hairline-strong) !important;
    outline: none !important;
    box-shadow: var(--lg-specular-top), 0 0 0 2.5px light-dark(rgba(15, 23, 42, 0.10), rgba(255, 255, 255, 0.16)) !important;
  }

  findbar .findbar-find-previous,
  findbar .findbar-find-next,
  findbar .findbar-closebutton {
    border-radius: 999px !important;
    corner-shape: round !important;
  }
}

/* 6. Refined Floating Webpage Canvas — smooth 14px rounded corners, clean subtle rim */
:root:not([inDOMFullscreen="true"]):not([popup-window]) #tabbrowser-tabbox #tabbrowser-tabpanels .browserSidebarContainer {
  border-radius: 14px !important;
  corner-shape: round !important;
  outline: none !important;
  box-shadow:
    0 0 0 1px light-dark(rgba(15, 23, 42, 0.07), rgba(255, 255, 255, 0.08)),
    0 10px 30px light-dark(rgba(15, 23, 42, 0.11), rgba(0, 0, 0, 0.38)) !important;
}

/* 7. Tabs — Refined Translucent Frosted Glass Capsules */
#tabbrowser-tabs .tabbrowser-tab .tab-background {
  border-radius: 11px !important;
  corner-shape: round !important;
  border: 1px solid transparent !important;
  margin-inline: 2px !important;
  transition:
    transform 180ms var(--lg-spring),
    background-color 180ms ease,
    border-color 180ms ease,
    box-shadow 220ms ease !important;
}

#tabbrowser-tabs .tabbrowser-tab:not([selected]):hover .tab-background {
  background: var(--lg-tab-hover) !important;
  border-color: var(--lg-hairline) !important;
  box-shadow: var(--lg-specular-top) !important;
  transform: translateX(2px);
}

:root[zen-right-side="true"] #tabbrowser-tabs .tabbrowser-tab:not([selected]):hover .tab-background {
  transform: translateX(-2px);
}

#tabbrowser-tabs .tabbrowser-tab:is([selected], [visuallyselected]) .tab-background {
  background: var(--lg-tab-active) !important;
  border-color: var(--lg-hairline) !important;
  box-shadow: var(--lg-specular-top), var(--lg-shadow-pill), 0 0 12px var(--lg-glow) !important;
}

#tabbrowser-tabs .tabbrowser-tab:active .tab-background {
  transform: scale(0.98) !important;
}

/* 8. URL Bar Rows, Sidebar & Toolbar Buttons */
.urlbarView-row {
  border-radius: 11px !important;
  corner-shape: round !important;
  transition: background-color 150ms ease, transform 160ms var(--lg-spring) !important;
}

.urlbarView-row:hover {
  background-color: var(--lg-tab-hover) !important;
}

.urlbarView-row[selected] {
  background-color: var(--lg-row-selected) !important;
  box-shadow: var(--lg-specular-top), 0 1px 6px light-dark(rgba(15, 23, 42, 0.06), rgba(0, 0, 0, 0.24)) !important;
}

.urlbarView-row[selected] * {
  color: light-dark(rgba(15, 23, 42, 0.94), rgba(248, 251, 255, 0.96)) !important;
}

.urlbarView-row[selected] :is(.urlbarView-url, .urlbarView-url *, .urlbarView-title-separator, .urlbarView-title-separator::before) {
  color: light-dark(rgba(15, 23, 42, 0.62), rgba(218, 228, 245, 0.72)) !important;
}

.urlbarView-row[selected] .urlbarView-favicon {
  background-color: transparent !important;
  fill: light-dark(rgba(15, 23, 42, 0.78), rgba(248, 251, 255, 0.92)) !important;
  stroke: light-dark(rgba(15, 23, 42, 0.78), rgba(248, 251, 255, 0.92)) !important;
}

.urlbarView-row[selected] .urlbarView-shortcutContent {
  color: light-dark(rgba(15, 23, 42, 0.84), rgba(248, 251, 255, 0.92)) !important;
  background-color: light-dark(rgba(15, 23, 42, 0.08), rgba(255, 255, 255, 0.14)) !important;
}

toolbarbutton.toolbarbutton-1 > .toolbarbutton-icon,
toolbarbutton.toolbarbutton-1 > .toolbarbutton-badge-stack,
#tabs-newtab-button,
#zen-current-workspace-indicator {
  border-radius: 10px !important;
  corner-shape: round !important;
  transition:
    transform 160ms var(--lg-spring),
    background-color 170ms ease,
    box-shadow 200ms ease !important;
}

toolbarbutton.toolbarbutton-1:not([disabled="true"]):hover > .toolbarbutton-icon,
toolbarbutton.toolbarbutton-1:not([disabled="true"]):hover > .toolbarbutton-badge-stack,
#tabs-newtab-button:hover {
  background-color: var(--lg-tab-hover) !important;
  box-shadow: var(--lg-specular-top) !important;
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
  corner-shape: round !important;
  transition: background-color 140ms ease, transform 150ms var(--lg-spring) !important;
}

menuitem:not([disabled="true"]):hover,
menu:not([disabled="true"]):hover,
.subviewbutton:not([disabled="true"]):hover {
  background-color: var(--lg-tab-hover) !important;
}

/* Respect OS "Reduce motion" accessibility setting */
@media (prefers-reduced-motion: reduce) {
  #tabbrowser-tabs .tabbrowser-tab:not([selected]):hover .tab-background,
  :root[zen-right-side="true"] #tabbrowser-tabs .tabbrowser-tab:not([selected]):hover .tab-background,
  #tabbrowser-tabs .tabbrowser-tab:active .tab-background,
  toolbarbutton.toolbarbutton-1:not([disabled="true"]):active > .toolbarbutton-icon,
  toolbarbutton.toolbarbutton-1:not([disabled="true"]):active > .toolbarbutton-badge-stack,
  #tabs-newtab-button:active {
    transform: none !important;
  }

  #tabbrowser-tabs .tabbrowser-tab .tab-background,
  .urlbarView-row,
  findbar .findbar-textbox,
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
      const style = document.createElementNS
        ? document.createElementNS(HTML_NS, "style")
        : document.createElement("style");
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
