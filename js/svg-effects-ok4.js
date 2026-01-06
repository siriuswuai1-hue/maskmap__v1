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

/* ====================================================
   SVG TEXT EFFECT ENGINE v1.0
   ==================================================== */

/* ---- 動態填色漸層 ---- */
function setFill(target, startColor, endColor) {
  target.style.setProperty("--fill-start", startColor);
  target.style.setProperty("--fill-end", endColor);
  target.classList.add("svg-g-fill");
}

/* ---- 動態描邊漸層 ---- */
function setStroke(target, startColor, endColor, width = 4) {
  target.style.setProperty("--stroke-start", startColor);
  target.style.setProperty("--stroke-end", endColor);
  target.style.setProperty("--stroke-width", width);
  target.classList.add("svg-g-stroke");
}

/* ---- 套用一個效果 class ---- */
function addEffect(target, effect) {
  target.classList.add(effect);
}

/* ---- 移除一個效果 class ---- */
function removeEffect(target, effect) {
  target.classList.remove(effect);
}

/* ---- 套用完整 Preset 組合（完整版） ---- */
function setPreset(target, preset) {

  // 清除所有效果
  target.classList.remove(
    "svg-g-fill",
    "svg-g-stroke",
    "svg-soft",
    "svg-shine",
    "svg-breath"
  );

  switch (preset) {

    /* ======================
       霓虹 → Neon
       ====================== */
    case "neon-purple":
      setFill(target, "#d8b4ff", "#a21caf");
      setStroke(target, "#f0d9ff", "#8b06b8", 5);
      addEffect(target, "svg-soft");
      addEffect(target, "svg-shine");
      break;

    case "neon-blue":
      setFill(target, "#b6e4ff", "#0ea5e9");
      setStroke(target, "#d9f2ff", "#0369a1", 5);
      addEffect(target, "svg-soft");
      addEffect(target, "svg-shine");
      break;

    case "neon-green":
      setFill(target, "#afffcb", "#10b981");
      setStroke(target, "#d2ffe4", "#047857", 5);
      addEffect(target, "svg-soft");
      addEffect(target, "svg-shine");
      break;


    /* ======================
       金屬 → Metal
       ====================== */
    case "gold":
      setFill(target, "#ffe8a3", "#c59e11");
      setStroke(target, "#fff8d7", "#8c6d04", 5);
      addEffect(target, "svg-shine");
      break;

    case "silver":
      setFill(target, "#e5e5e5", "#a3a3a3");
      setStroke(target, "#ffffff", "#8d8d8d", 4);
      addEffect(target, "svg-shine");
      break;

    case "metal-blue":
      setFill(target, "#a7c7ff", "#1e3a8a");
      setStroke(target, "#d0e3ff", "#172554", 4);
      addEffect(target, "svg-shine");
      break;


    /* ======================
       火焰 → Fire
       ====================== */
    case "fire":
      setFill(target, "#ffb347", "#ff4500");
      setStroke(target, "#ffe0b2", "#cc3300", 5);
      addEffect(target, "svg-soft");
      addEffect(target, "svg-breath");
      break;


    /* ======================
       冰藍 → Ice
       ====================== */
    case "ice-blue":
      setFill(target, "#d5f3ff", "#3b82f6");
      setStroke(target, "#eff8ff", "#1e40af", 4);
      addEffect(target, "svg-soft");
      break;


    /* ======================
       全息 → Holo
       ====================== */
    case "holo":
      setFill(target, "#ff9ecb", "#96c7ff");
      setStroke(target, "#fff0ff", "#90e0ef", 4);
      addEffect(target, "svg-shine");
      addEffect(target, "svg-soft");
      break;


    /* ======================
       電子系 → Cyber
       ====================== */
    case "cyber-green":
      setFill(target, "#baff9a", "#00ff66");
      setStroke(target, "#d0ffc3", "#009933", 4);
      addEffect(target, "svg-breath");
      addEffect(target, "svg-shine");
      break;

    case "cyber-blue":
      setFill(target, "#9ecaff", "#00aaff");
      setStroke(target, "#d3e6ff", "#004499", 4);
      addEffect(target, "svg-breath");
      addEffect(target, "svg-shine");
      break;


    /* ======================
       彩虹 → Rainbow
       ====================== */
    case "rainbow":
      setFill(target, "#ff7f7f", "#7f7fff");
      setStroke(target, "#ffcf7f", "#7fff7f", 5);
      addEffect(target, "svg-shine");
      addEffect(target, "svg-soft");
      break;


    /* ======================
       幽靈 → Ghost
       ====================== */
    case "ghost":
      setFill(target, "#ffffff", "#cccccc");
      setStroke(target, "#ffffff", "#999999", 2);
      target.style.opacity = "0.75";
      addEffect(target, "svg-soft");
      break;


    /* ======================
       預設（你的設定：只有 svg-g-fill）
       ====================== */
    default:
      addEffect(target, "svg-g-fill");
  }
}

