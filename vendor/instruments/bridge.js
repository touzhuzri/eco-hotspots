(() => {
  const SOURCE = "eco-instrument-sim";
  const THEME_NAMES = new Set(["hud", "paper", "sage", "ink", "winter", "newyear"]);
  const applyTheme = (theme) => {
    const next = THEME_NAMES.has(String(theme || "")) ? String(theme) : "hud";
    document.documentElement.dataset.ecoTheme = next;
  };
  const ensureThemeStyles = () => {
    if (document.getElementById("eco-theme-overrides")) return;
    const link = document.createElement("link");
    link.id = "eco-theme-overrides";
    link.rel = "stylesheet";
    link.href = new URL("../theme-overrides.css?v=20261319", location.href).href;
    document.head.appendChild(link);
  };
  ensureThemeStyles();
  applyTheme(new URLSearchParams(location.search).get("theme") || "hud");
  const get = (id) => document.getElementById(id);
  const clean = (value) => String(value || "").replace(/\s+/g, " ").trim();
  const text = (id) => clean(get(id)?.textContent);
  const instrument = get("absorbance") ? "uv-vis" : (get("lidState") && get("viewCaptionTitle")) ? "v5100" : "refractometer";
  if (window.parent && window.parent !== window) {
    document.documentElement.dataset.ecoEmbedded = "true";
  }
  let lastState = "";
  let timer = null;

  function snapshot() {
    if (instrument === "uv-vis") {
      return {
        instrument,
        state: {
          step: text("stepCounter"),
          stepTitle: text("stepTitle"),
          instruction: text("stepInstruction"),
          hint: text("hint"),
          resultState: text("resultState"),
          wavelength: text("wavelengthValue"),
          absorbance: text("absorbance"),
          transmittance: text("transmittance"),
          resultNote: text("resultNote"),
          complete: text("stepTitle") === "流程完成",
        },
      };
    }
    if (instrument === "v5100") {
      return {
        instrument,
        state: {
          step: text("viewCaptionTitle"),
          stepTitle: `${text("viewCaptionTitle")}视角`,
          instruction: text("viewDesc"),
          hint: text("hintBar"),
          status: text("lidState"),
          sample: text("hintBar"),
          resultMeta: text("viewCaptionText"),
          activePart: get("partInfo")?.hidden ? "" : text("partTitle"),
          complete: false,
        },
      };
    }
    return {
      instrument,
      state: {
        step: text("stepKicker"),
        stepTitle: text("stepTitle"),
        instruction: text("stepDesc"),
        hint: text("stepHint"),
        status: text("statusPill"),
        sample: text("sampleTag"),
        resultValue: text("resultValue"),
        resultUnit: text("resultUnit"),
        resultMeta: text("resultMeta"),
        eyeCaption: text("eyeCaption"),
        history: text("historyList"),
        complete: /完成|12\s*\/\s*12/.test(text("stepKicker") + " " + text("statusPill")),
      },
    };
  }

  function publish(force = false) {
    if (!window.parent || window.parent === window) return;
    const payload = { source: SOURCE, type: "state", ...snapshot(), at: Date.now() };
    const serialized = JSON.stringify(payload.state);
    if (!force && serialized === lastState) return;
    lastState = serialized;
    window.parent.postMessage(payload, location.origin);
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(() => publish(false), 80);
  }

  window.addEventListener("message", (event) => {
    if (event.origin !== location.origin) return;
    const data = event.data || {};
    if (data.source === SOURCE && data.type === "request-state") publish(true);
    if (data.source === SOURCE && data.type === "theme") {
      applyTheme(data.theme);
    }
  });

  const start = () => {
    publish(true);
    new MutationObserver(schedule).observe(document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["class", "hidden", "style"],
    });
    setInterval(() => publish(false), 1200);
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
