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

// 修改填色漸層
// function setFill(el, start, end) {
//   const s = document.querySelector("#g-fill .fill-start");
//   const e = document.querySelector("#g-fill .fill-end");
//   if (!s || !e) return;
//   s.setAttribute("stop-color", start);
//   e.setAttribute("stop-color", end);
//   el.setAttribute("fill", "url(#g-fill)");
// }

// // 修改描邊漸層
// function setStroke(el, start, end, width = 4) {
//   const s = document.querySelector("#g-stroke .stroke-start");
//   const e = document.querySelector("#g-stroke .stroke-end");
//   if (!s || !e) return;
//   s.setAttribute("stop-color", start);
//   e.setAttribute("stop-color", end);
//   el.setAttribute("stroke", "url(#g-stroke)");
//   el.setAttribute("stroke-width", width);
// }

// ===== SVGTextStyler class =====
// class SVGTextStyler {
//   constructor(selector) {
//     this.el = typeof selector === "string" ? document.querySelector(selector) : selector;
//     this.svg = this.el.closest("svg");

//     this.id = this.el.id || ("txt" + Math.random().toString(36).slice(2));

//     this.fillId = `grad-fill-${this.id}`;
//     this.strokeId = `grad-stroke-${this.id}`;

//     this.ensureDefsInSVG();
//   }

//   ensureDefsInSVG() {
//     this.defs = this.svg.querySelector("defs");
//     if (!this.defs) {
//       this.defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
//       this.svg.insertBefore(this.defs, this.svg.firstChild);
//     }
//   }

//   createLinearGradient(id, c1, c2) {
//     const ns = "http://www.w3.org/2000/svg";
//     let grad = this.defs.querySelector(`#${id}`);

//     if (!grad) {
//       grad = document.createElementNS(ns, "linearGradient");
//       grad.id = id;
//       grad.setAttribute("x1", "0%");
//       grad.setAttribute("x2", "100%");
//       grad.setAttribute("y1", "0%");
//       grad.setAttribute("y2", "0%");
//       this.defs.appendChild(grad);
//     }

//     grad.innerHTML = `
//       <stop offset="0%" stop-color="${c1}" />
//       <stop offset="100%" stop-color="${c2}" />
//     `;

//     return `url(#${id})`;
//   }

//   // 填色
//   setFill(c1, c2) {
//     const url = this.createLinearGradient(this.fillId, c1, c2);
//     this.el.style.fill = url;
//   }

//   setSolidFill(color) {
//     this.el.style.fill = color;
//   }

//   // 描邊
//   setStroke(c1, c2, width = 3) {
//     const url = this.createLinearGradient(this.strokeId, c1, c2);
//     this.el.style.stroke = url;
//     this.el.style.strokeWidth = width;
//   }

//   setSolidStroke(color, width = 3) {
//     this.el.style.stroke = color;
//     this.el.style.strokeWidth = width;
//   }

//   // 動畫（你之後可加 Shine）
//   enableShine() {
//     this.el.classList.add("shine");
//   }
//   disableShine() {
//     this.el.classList.remove("shine");
//   }
// }

class SVGTextStyler {
  constructor(selector) {
    this.el = typeof selector === "string" ? document.querySelector(selector) : selector;
    if (!this.el) throw new Error("SVGTextStyler: element not found: " + selector);

    this.svg = this.el.closest("svg");
    if (!this.svg) throw new Error("SVGTextStyler: element is not inside an <svg>");

    // unique id base (使用 element id 或隨機字串)
    this.baseId = this.el.id || ("txt" + Math.random().toString(36).slice(2));

    // 專屬資源 id（避免跨 svg 衝突）
    this.fillId = `grad-fill-${this.baseId}`;
    this.strokeId = `grad-stroke-${this.baseId}`;
    this.fsoftId = `f-soft-${this.baseId}`;
    this.shineGradId = `shine-gradient-${this.baseId}`;
    this.shineMaskId = `shine-mask-${this.baseId}`;

    // 確保 svg 有 defs
    this.ensureDefsInSVG();

    // 確保特效 defs 存在（soft blur、shine mask）
    this.ensureEffectDefs();
  }

  ensureDefsInSVG() {
    this.defs = this.svg.querySelector("defs");
    if (!this.defs) {
      this.defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
      this.svg.insertBefore(this.defs, this.svg.firstChild);
    }
  }

  // 建立或覆寫 linearGradient（放在此 svg 的 defs 裡）
  createLinearGradient(id, c1, c2, x1 = "0%", y1 = "0%", x2 = "100%", y2 = "0%") {
    const ns = "http://www.w3.org/2000/svg";
    let grad = this.defs.querySelector(`#${id}`);
    if (!grad) {
      grad = document.createElementNS(ns, "linearGradient");
      grad.setAttribute("id", id);
      grad.setAttribute("gradientUnits", "userSpaceOnUse");
      this.defs.appendChild(grad);
    }
    // set direction attrs
    grad.setAttribute("x1", x1); grad.setAttribute("y1", y1);
    grad.setAttribute("x2", x2); grad.setAttribute("y2", y2);

    // recreate stops
    grad.innerHTML = `
      <stop offset="0%" stop-color="${c1}"></stop>
      <stop offset="100%" stop-color="${c2}"></stop>
    `;
    return `url(#${id})`;
  }

  // ====== Effect defs (soft blur + shine mask) ======
  ensureEffectDefs() {
    const ns = "http://www.w3.org/2000/svg";

    // --- f-soft (Gaussian blur + merge) ---
    if (!this.defs.querySelector(`#${this.fsoftId}`)) {
      const filter = document.createElementNS(ns, "filter");
      filter.setAttribute("id", this.fsoftId);
      filter.setAttribute("x", "-50%");
      filter.setAttribute("y", "-50%");
      filter.setAttribute("width", "200%");
      filter.setAttribute("height", "200%");

      filter.innerHTML = `
        <feGaussianBlur stdDeviation="3" result="blur"></feGaussianBlur>
        <feMerge>
          <feMergeNode in="blur"></feMergeNode>
          <feMergeNode in="SourceGraphic"></feMergeNode>
        </feMerge>
      `;
      this.defs.appendChild(filter);
    }

    // --- shine-gradient + shine-mask ---
    // gradient (transparent -> white -> transparent)
    if (!this.defs.querySelector(`#${this.shineGradId}`)) {
      const lg = document.createElementNS(ns, "linearGradient");
      lg.setAttribute("id", this.shineGradId);
      // keep default coords so it fills the mask rect
      lg.innerHTML = `
        <stop offset="0%" stop-color="rgba(255,255,255,0)"></stop>
        <stop offset="50%" stop-color="rgba(255,255,255,0.9)"></stop>
        <stop offset="100%" stop-color="rgba(255,255,255,0)"></stop>
      `;
      this.defs.appendChild(lg);
    }

    // mask that animates a rect's x attribute to sweep the shine across
    if (!this.defs.querySelector(`#${this.shineMaskId}`)) {
      const mask = document.createElementNS(ns, "mask");
      mask.setAttribute("id", this.shineMaskId);

      // create rect with gradient fill and animate its x (like your original defs)
      // rect covers wide area and the animate moves it left->right
      const rect = document.createElementNS(ns, "rect");
      rect.setAttribute("x", "-100%");
      rect.setAttribute("y", "0");
      rect.setAttribute("width", "300%");
      rect.setAttribute("height", "100%");
      rect.setAttribute("fill", `url(#${this.shineGradId})`);

      const animate = document.createElementNS(ns, "animate");
      animate.setAttribute("attributeName", "x");
      animate.setAttribute("from", "-100%");
      animate.setAttribute("to", "100%");
      animate.setAttribute("dur", "2.4s");
      animate.setAttribute("repeatCount", "indefinite");

      rect.appendChild(animate);
      mask.appendChild(rect);
      this.defs.appendChild(mask);
    }
  }

  // ====== 填色 API ======
  setFill(c1, c2) {
    const url = this.createLinearGradient(this.fillId, c1, c2);
    this.el.style.fill = url;
    // 取消直接填色的透明（以防被設成 none）
    if (this.el.getAttribute("fill") === "none") this.el.removeAttribute("fill");
  }

  setSolidFill(color) {
    this.el.style.fill = color;
    if (this.el.getAttribute("fill") === "none") this.el.removeAttribute("fill");
  }

  // ====== 描邊 API ======
  setStroke(c1, c2, width = 3) {
    const url = this.createLinearGradient(this.strokeId, c1, c2);
    this.el.style.stroke = url;
    this.el.style.strokeWidth = width;
  }

  setSolidStroke(color, width = 3) {
    this.el.style.stroke = color;
    this.el.style.strokeWidth = width;
  }

  // ====== Shine / Soft control ======
  enableShine(useSoft = true) {
    // apply mask and optional soft filter
    this.el.setAttribute("mask", `url(#${this.shineMaskId})`);
    if (useSoft) this.el.setAttribute("filter", `url(#${this.fsoftId})`);
  }

  disableShine() {
    this.el.removeAttribute("mask");
    this.el.removeAttribute("filter");
  }

  // ====== Breath simple toggle (example) ======
  enableBreath() {
    this.el.classList.add("breath");
  }
  disableBreath() {
    this.el.classList.remove("breath");
  }
}