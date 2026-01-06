// 讀 defs
(function () {
  const DEFS_PATH = '../svg/defs.svg'; // -> 根據專案調整路徑

  fetch(DEFS_PATH)
    .then(res => {
      if (!res.ok) throw new Error('Failed to load defs.svg: ' + res.status);
      return res.text();
    })
    .then(text => {
      // 取得純 defs 文字 (剛好 defs.svg 就是 <defs>...</defs> )
      const defsHtml = text.trim();

      // 為每個 inline svg 注入 defs（如果已經有 defs 就跳過）
      document.querySelectorAll('svg').forEach(svg => {
        // 如果 svg 已包含 <defs>，就跳過
        if (svg.querySelector('defs')) return;
        // insert as first child
        svg.insertAdjacentHTML('afterbegin', defsHtml);
      });

      // 全站注入完畢，可派發事件讓其它 code 知道
      document.dispatchEvent(new Event('svg-defs-injected'));
    })
    .catch(err => {
      console.error('load-svg-defs error:', err);
    });
})();

class SVGTextEffects {
  constructor(selectorOrEl) {
    this.el = (typeof selectorOrEl === "string") ? document.querySelector(selectorOrEl) : selectorOrEl;
    if (!this.el) throw new Error("SVGTextEffects: element not found.");
    this.svg = this.el.closest("svg");
    if (!this.svg) throw new Error("SVGTextEffects: element must be inside an <svg>.");

    // base id for uniqueness (use element id if present)
    this.baseId = this.el.id || ("svgtext_" + Math.random().toString(36).slice(2, 9));

    // resource ids (unique per element/svg)
    this.ids = {
      fill: `g-fill-${this.baseId}`,
      stroke: `g-stroke-${this.baseId}`,
      fsoft: `f-soft-${this.baseId}`,
      shineGrad: `shine-gradient-${this.baseId}`,
      shineMask: `shine-mask-${this.baseId}`,
      glowFilter: `glow-${this.baseId}`,
      innerGlow: `innerglow-${this.baseId}`,
    };

    // ensure defs present in this svg
    this.ensureDefs();

    // create default effect defs (based on your defs.svg structure)
    this.ensureBaseDefs();

    // add CSS classes if not present (breath keyframes expected in page CSS or engine can include basic ones)
    this.injectBasicStyles();
  }

  // ----------------- util: ensure defs -----------------
  ensureDefs() {
    this.defs = this.svg.querySelector("defs");
    if (!this.defs) {
      this.defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
      // insert as first child so grads/filters available for subsequent nodes
      this.svg.insertBefore(this.defs, this.svg.firstChild);
    }
  }

  // ----------------- Create / update linear gradient -----------------
  createLinearGradient(id, c1, c2, x1 = "0%", y1 = "0%", x2 = "100%", y2 = "0%") {
    const ns = "http://www.w3.org/2000/svg";
    let g = this.defs.querySelector(`#${id}`);
    if (!g) {
      g = document.createElementNS(ns, "linearGradient");
      g.setAttribute("id", id);
      g.setAttribute("gradientUnits", "userSpaceOnUse");
      this.defs.appendChild(g);
    }
    g.setAttribute("x1", x1);
    g.setAttribute("y1", y1);
    g.setAttribute("x2", x2);
    g.setAttribute("y2", y2);
    g.innerHTML = `<stop offset="0%" stop-color="${c1}"></stop><stop offset="100%" stop-color="${c2}"></stop>`;
    return `url(#${id})`;
  }

  // ----------------- create soft blur filter (f-soft) -----------------
  ensureSoftFilter() {
    const ns = "http://www.w3.org/2000/svg";
    if (!this.defs.querySelector(`#${this.ids.fsoft}`)) {
      const flt = document.createElementNS(ns, "filter");
      flt.setAttribute("id", this.ids.fsoft);
      flt.setAttribute("x", "-50%");
      flt.setAttribute("y", "-50%");
      flt.setAttribute("width", "200%");
      flt.setAttribute("height", "200%");
      flt.innerHTML = `
        <feGaussianBlur stdDeviation="3" result="blur"/>
        <feMerge>
          <feMergeNode in="blur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      `;
      this.defs.appendChild(flt);
    }
  }

  // ----------------- create glow filter -----------------
  ensureGlowFilter() {
    const ns = "http://www.w3.org/2000/svg";
    if (!this.defs.querySelector(`#${this.ids.glowFilter}`)) {
      const flt = document.createElementNS(ns, "filter");
      flt.setAttribute("id", this.ids.glowFilter);
      flt.setAttribute("x", "-50%");
      flt.setAttribute("y", "-50%");
      flt.setAttribute("width", "200%");
      flt.setAttribute("height", "200%");
      // typical outer glow using feGaussianBlur + feMerge
      flt.innerHTML = `
        <feGaussianBlur in="SourceGraphic" stdDeviation="4" result="blurOut"></feGaussianBlur>
        <feColorMatrix in="blurOut" type="matrix" values="1 0 0 0 0
                                                          0 1 0 0 0
                                                          0 0 1 0 0
                                                          0 0 0 1 0" result="colored"/>
        <feMerge>
          <feMergeNode in="colored"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      `;
      this.defs.appendChild(flt);
    }
  }

  // ----------------- create shine gradient + mask -----------------
  ensureShineMask(dur = 2.4, widthPercent = 300, brightness = 0.9) {
    // create gradient for mask (transparent -> white -> transparent)
    const ns = "http://www.w3.org/2000/svg";
    let lg = this.defs.querySelector(`#${this.ids.shineGrad}`);
    if (!lg) {
      lg = document.createElementNS(ns, "linearGradient");
      lg.setAttribute("id", this.ids.shineGrad);
      this.defs.appendChild(lg);
    }
    // brightness applied by alpha on middle stop
    lg.innerHTML = `
      <stop offset="0%" stop-color="rgba(255,255,255,0)"></stop>
      <stop offset="50%" stop-color="rgba(255,255,255,${brightness})"></stop>
      <stop offset="100%" stop-color="rgba(255,255,255,0)"></stop>
    `;

    // mask with animated rect
    let mask = this.defs.querySelector(`#${this.ids.shineMask}`);
    if (mask) mask.remove(); // recreate to update dur/width quickly
    mask = document.createElementNS(ns, "mask");
    mask.setAttribute("id", this.ids.shineMask);

    const rect = document.createElementNS(ns, "rect");
    rect.setAttribute("x", "-100%");
    rect.setAttribute("y", "0");
    rect.setAttribute("width", `${widthPercent}%`);
    rect.setAttribute("height", "100%");
    rect.setAttribute("fill", `url(#${this.ids.shineGrad})`);

    const animate = document.createElementNS(ns, "animate");
    animate.setAttribute("attributeName", "x");
    animate.setAttribute("from", "-100%");
    animate.setAttribute("to", "100%");
    animate.setAttribute("dur", `${dur}s`);
    animate.setAttribute("repeatCount", "indefinite");

    rect.appendChild(animate);
    mask.appendChild(rect);
    this.defs.appendChild(mask);
  }

  // ----------------- ensure base defs (keeps similar to your defs.svg) -----------------
  ensureBaseDefs() {
    // create placeholders so code won't fail if external defs.svg not present
    // Note: we generate per-element gradients/filters as unique ids
    this.ensureSoftFilter();
    this.ensureGlowFilter();
    // create default g-fill / g-stroke using our unique ids
    this.createLinearGradient(this.ids.fill, "#6fe7a7", "#2e8b57");
    this.createLinearGradient(this.ids.stroke, "#a0ffd0", "#1d7043", "0%", "0%", "100%", "100%");
    // create a default shine mask with defaults
    this.ensureShineMask();
  }

  // ----------------- basic CSS for breath keyframes if not present -----------------
  injectBasicStyles() {
    // only inject once globally
    if (document.getElementById("svg-text-effects-styles")) return;
    const style = document.createElement("style");
    style.id = "svg-text-effects-styles";
    style.innerHTML = `
      /* simple breath animation: scale stroke opacity or similar */
      @keyframes svg-breath {
        0% { opacity: 1; transform: translateZ(0); }
        50% { opacity: 0.85; transform: translateZ(0); }
        100% { opacity: 1; transform: translateZ(0); }
      }
      .svgtxt-breath { animation: svg-breath 2.4s ease-in-out infinite; }
    `;
    document.head.appendChild(style);
  }

  // ----------------- public API: fill/stroke -----------------
  setFill(c1, c2, angle = 0) {
    // angle in degrees -> convert to x1,y1,x2,y2
    const coords = this.angleToCoords(angle);
    const url = this.createLinearGradient(this.ids.fill, c1, c2, coords.x1, coords.y1, coords.x2, coords.y2);
    this.el.style.fill = url;
    // ensure not fill="none"
    if (this.el.getAttribute("fill") === "none") this.el.removeAttribute("fill");
  }
  setSolidFill(color) {
    this.el.style.fill = color;
    if (this.el.getAttribute("fill") === "none") this.el.removeAttribute("fill");
  }
  setStroke(c1, c2, width = 3, angle = 0) {
    const coords = this.angleToCoords(angle);
    const url = this.createLinearGradient(this.ids.stroke, c1, c2, coords.x1, coords.y1, coords.x2, coords.y2);
    this.el.style.stroke = url;
    this.el.style.strokeWidth = width;
    // stroke-linejoin for nicer corners
    this.el.style.strokeLinejoin = "round";
    this.el.style.strokeLinecap = "round";
  }
  setSolidStroke(color, width = 3) {
    this.el.style.stroke = color;
    this.el.style.strokeWidth = width;
    this.el.style.strokeLinejoin = "round";
  }

  // ----------------- shine control (mask + optional soft filter) -----------------
  enableShine(opts = {}) {
    const { dur = 2.4, brightness = 0.9, width = 300, soft = true } = opts;
    // recreate mask with these options
    this.ensureShineMask(dur, width, brightness);
    // apply mask to element
    this.el.setAttribute("mask", `url(#${this.ids.shineMask})`);
    if (soft) {
      this.el.setAttribute("filter", `url(#${this.ids.fsoft})`);
    } else {
      this.el.removeAttribute("filter");
    }
  }
  disableShine() {
    this.el.removeAttribute("mask");
    this.el.removeAttribute("filter");
  }

  // ----------------- breath control (simple class toggle) -----------------
  enableBreath() { this.el.classList.add("svgtxt-breath"); }
  disableBreath() { this.el.classList.remove("svgtxt-breath"); }

  // ----------------- helpers: angle => coords -----------------
  angleToCoords(deg = 0) {
    // convert angle degrees to gradient coordinates expressed as percentages 0%..100%
    // 0deg: left->right (x1=0,y1=0,x2=100,y2=0)
    const r = (deg % 360) * Math.PI / 180;
    const x1 = 50 + Math.cos(r + Math.PI) * 50;
    const y1 = 50 + Math.sin(r + Math.PI) * 50;
    const x2 = 50 + Math.cos(r) * 50;
    const y2 = 50 + Math.sin(r) * 50;
    return { x1: `${x1}%`, y1: `${y1}%`, x2: `${x2}%`, y2: `${y2}%` };
  }

  // ----------------- setEffect: presets -----------------
  setEffect(name, opts = {}) {
    // presets map
    const presets = {
      "neon": () => {
        this.setFill("#0ff", "#6ff");                      // inner cyan-ish
        this.setSolidStroke("#0ff", 2);                    // bright stroke
        this.ensureGlowFilter();
        this.el.setAttribute("filter", `url(#${this.ids.glowFilter})`);
        if (opts.shine) this.enableShine({ ...opts.shine });
      },
      "gold-shine": () => {
        this.setFill("#ffd47a", "#ff7b5c", 0);
        this.setStroke("#fff7d6", "#ffb86b", 5, -10);
        if (opts.shine !== false) this.enableShine({ dur: opts.dur || 2.2, brightness: opts.brightness ?? 0.95, width: opts.width || 240, soft: true });
      },
      "rainbow-flow": () => {
        // make multi-stop rainbow gradient by writing stops directly
        const id = this.ids.fill;
        const ns = "http://www.w3.org/2000/svg";
        let g = this.defs.querySelector(`#${id}`);
        if (!g) {
          g = document.createElementNS(ns, "linearGradient");
          g.setAttribute("id", id);
          this.defs.appendChild(g);
        }
        g.setAttribute("x1", "0%"); g.setAttribute("y1", "0%"); g.setAttribute("x2", "100%"); g.setAttribute("y2", "0%");
        g.innerHTML = `
          <stop offset="0%" stop-color="#ff4d4d"></stop>
          <stop offset="20%" stop-color="#ffb86b"></stop>
          <stop offset="40%" stop-color="#ffee66"></stop>
          <stop offset="60%" stop-color="#7cffab"></stop>
          <stop offset="80%" stop-color="#7ac8ff"></stop>
          <stop offset="100%" stop-color="#c391ff"></stop>
        `;
        this.el.style.fill = `url(#${id})`;
        this.setSolidStroke("rgba(255,255,255,0.15)", 2);
        if (opts.shine) this.enableShine({ dur: opts.dur || 3.2, brightness: 0.95, width: opts.width || 300, soft: false });
      },
      "fire-glow": () => {
        this.setFill("#ff9a3c", "#ff4b4b", 0);
        this.setStroke("#ffda8c", "#ff7b5c", 6, 10);
        this.ensureGlowFilter();
        this.el.setAttribute("filter", `url(#${this.ids.glowFilter})`);
        if (opts.shine) this.enableShine({ dur: opts.dur || 2, brightness: 0.85, width: opts.width || 200, soft: true });
      },
      "ice-blue": () => {
        this.setFill("#c8f4ff", "#7ac8ff", 0);
        this.setStroke("#e6fbff", "#9fd7ff", 4, 0);
        if (opts.shine) this.enableShine({ dur: opts.dur || 2.8, brightness: 0.85, width: opts.width || 240, soft: true });
      },
      "cyber-green": () => {
        this.setFill("#6fe7a7", "#2e8b57", 0);
        this.setStroke("#a0ffd0", "#1d7043", 4, 0);
        this.ensureGlowFilter();
        this.el.setAttribute("filter", `url(#${this.ids.glowFilter})`);
      },
      "ghost": () => {
        this.setSolidFill("rgba(255,255,255,0.12)");
        this.setSolidStroke("rgba(255,255,255,0.06)", 2);
        this.disableShine();
      },
      "silver-metal": () => {
        this.setFill("#f3f4f6", "#cfcfd1", 0);
        this.setStroke("#ffffff", "#e0e6ee", 2, 0);
        if (opts.shine) this.enableShine({ dur: 2.0, brightness: 0.6, width: 220, soft: false });
      },
      "holo": () => {
        // holo = angled iridescent
        const id = this.ids.fill;
        const ns = "http://www.w3.org/2000/svg";
        let g = this.defs.querySelector(`#${id}`);
        if (!g) {
          g = document.createElementNS(ns, "linearGradient");
          g.setAttribute("id", id);
          this.defs.appendChild(g);
        }
        g.setAttribute("x1", "0%"); g.setAttribute("y1", "100%"); g.setAttribute("x2", "100%"); g.setAttribute("y2", "0%");
        g.innerHTML = `
          <stop offset="0%" stop-color="#ff9a9e"></stop>
          <stop offset="33%" stop-color="#fad0c4"></stop>
          <stop offset="66%" stop-color="#a1c4fd"></stop>
          <stop offset="100%" stop-color="#cfd9df"></stop>
        `;
        this.el.style.fill = `url(#${id})`;
        this.setSolidStroke("rgba(255,255,255,0.2)", 2);
        if (opts.shine) this.enableShine({ dur: 3.2, brightness: 0.95, width: 300, soft: true });
      }
    };

    const fn = presets[name];
    if (!fn) {
      console.warn("SVGTextEffects: preset not found:", name);
      return;
    }
    // clear some attributes first
    this.el.removeAttribute("mask");
    this.el.removeAttribute("filter");
    fn();
  }

  // ----------------- small utility to apply theme quickly -----------------
  applyTheme(themeName) {
    // keep alias to setEffect
    this.setEffect(themeName);
  }
}