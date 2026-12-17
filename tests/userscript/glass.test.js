// Behavior tests for zen-liquid-glass.uc.js in jsdom.
const fs = require("fs");
const path = require("path");
const assert = require("assert");
const { JSDOM } = require("jsdom");

const SCRIPT = path.join(__dirname, "..", "..", "installer", "internal", "core", "zen-liquid-glass.uc.js");
const HOME_CSS = path.join(__dirname, "..", "..", "installer", "internal", "core", "zen-home", "home.css");
const src = fs
  .readFileSync(SCRIPT, "utf8")
  .replace(`window.location.href !== "chrome://browser/content/browser.xhtml"`, "false");
const homeCss = fs.readFileSync(HOME_CSS, "utf8");

function setup(initialEnabled = true) {
  const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>", {
    runScripts: "outside-only",
  });
  const w = dom.window;
  const prefStore = { "grance.liquid-glass.enabled": initialEnabled };
  const observers = new Set();

  w.Services = {
    prefs: {
      getBoolPref(name, fallback) {
        return name in prefStore ? prefStore[name] : fallback;
      },
      addObserver(_name, obs) {
        observers.add(obs);
      },
      removeObserver(_name, obs) {
        observers.delete(obs);
      },
    },
  };

  const setEnabled = value => {
    prefStore["grance.liquid-glass.enabled"] = value;
    for (const obs of observers) obs.observe();
  };

  w.eval(src);
  return { w, doc: w.document, observers, setEnabled };
}

const tests = {
  "injects Liquid Glass stylesheet in XHTML namespace by default"() {
    const { w, doc } = setup(true);
    const style = doc.getElementById("grance-liquid-glass-style");
    assert.ok(style, "style element should be injected");
    assert.equal(style.namespaceURI, "http://www.w3.org/1999/xhtml");
    assert.ok(style.textContent.includes("backdrop-filter: blur(44px)"));
    assert.ok(style.textContent.includes("corner-shape: round !important"));
    assert.ok(style.textContent.includes("prefers-reduced-transparency: reduce"));
    assert.ok(style.textContent.includes("prefers-reduced-motion: reduce"));
    assert.equal(w.gGranceLiquidGlass.enabled, true);
  },

  "skips injection when grance.liquid-glass.enabled is false"() {
    const { w, doc } = setup(false);
    assert.equal(doc.getElementById("grance-liquid-glass-style"), null);
    assert.equal(w.gGranceLiquidGlass.enabled, false);
  },

  "toggles stylesheet live via preference observer and cleans up on unload"() {
    const { w, doc, observers, setEnabled } = setup(true);
    assert.ok(doc.getElementById("grance-liquid-glass-style"));
    setEnabled(false);
    assert.equal(doc.getElementById("grance-liquid-glass-style"), null);
    setEnabled(true);
    assert.ok(doc.getElementById("grance-liquid-glass-style"));

    assert.equal(observers.size, 1);
    w.dispatchEvent(new w.Event("unload"));
    assert.equal(observers.size, 0);
  },

  "keeps urlbar underlay, clicked urlbar geometry, selected row contrast, and findbar polished"() {
    const { doc } = setup(true);
    const css = doc.getElementById("grance-liquid-glass-style").textContent;
    assert.ok(css.includes("#zen-urlbar-underlay"), "clips Zen's opaque acrylic underlay inside round corners");
    assert.ok(css.includes("clip-path: inset(1px round 19px) !important"), "insets underlay clip to prevent corner triangles");
    assert.ok(
      css.includes(':root:not([zen-single-toolbar="true"]) #urlbar[breakout-extend]:not([zen-floating-urlbar="true"])'),
      "centers and insets non-floating clicked top URL bar"
    );
    assert.ok(css.includes(".urlbarView-row[selected] *"), "overrides Zen's white-on-light selected suggestion text");
    assert.ok(css.includes("findbar .findbar-textbox"), "styles Find bar input as a Liquid Glass pill");
  },

  "uses a unified Liquid Glass focus halo on Zen Home search bar with no detached blue double-ring"() {
    assert.ok(homeCss.includes("body form:focus-within"), "higher-specificity focus rule works across all Zen Home themes");
    assert.ok(!homeCss.includes("outline:2px solid #84b4ff"), "removed detached blue double-ring outline");
    assert.ok(homeCss.includes("@media(forced-colors:active)"), "preserves high-contrast focus accessibility");
  },
};

(async () => {
  let failed = 0;
  for (const [name, fn] of Object.entries(tests)) {
    try {
      await fn();
      console.log(`  ok - ${name}`);
    } catch (err) {
      failed++;
      console.error(`  FAIL - ${name}\n`, err);
    }
  }
  console.log(`\n${Object.keys(tests).length - failed}/${Object.keys(tests).length} Liquid Glass tests passed`);
  if (failed) process.exit(1);
})();
