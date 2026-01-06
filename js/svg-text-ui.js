// svg-text-ui.js
// (function(global){
//   const DEFAULT_DEFS_PATH = '../svg/defs.svg';
//   let defsDoc = null;
//   let injected = false;
//   let defsStringCache = null;

//   // load defs.svg (returns parsed <defs> Element)
//   async function loadDefs(path = DEFAULT_DEFS_PATH) {
//     if (defsDoc) return defsDoc;
//     const res = await fetch(path);
//     if (!res.ok) throw new Error('Failed to load defs.svg: ' + res.status);
//     const text = await res.text();
//     defsStringCache = text;
//     const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
//     const defs = doc.querySelector('defs');
//     if (!defs) throw new Error('defs.svg must contain a <defs> element (no <svg>)');
//     defsDoc = defs;
//     return defsDoc;
//   }

//   // inject one defs clone into a target svg (if it doesn't have one)
//   function injectIntoSVG(svg, defsElement) {
//     if (svg.querySelector('defs')) return false;
//     svg.insertBefore(defsElement.cloneNode(true), svg.firstChild);
//     return true;
//   }

//   // inject into all current svg
//   async function injectAll(path) {
//     const defs = await loadDefs(path);
//     let count = 0;
//     document.querySelectorAll('svg').forEach(svg => {
//       if (injectIntoSVG(svg, defs)) count++;
//     });
//     injected = true;
//     document.dispatchEvent(new CustomEvent('svg-text-ui:defs-injected', { detail: { injectedCount: count }}));
//     return count;
//   }

//   // observe for newly added SVG elements and inject automatically
//   function observeNewSVGs(path) {
//     const mo = new MutationObserver(async (mutations) => {
//       for (const m of mutations) {
//         for (const node of m.addedNodes) {
//           if (node.nodeType !== 1) continue;
//           if (node.tagName && node.tagName.toLowerCase() === 'svg') {
//             const defs = await loadDefs(path);
//             injectIntoSVG(node, defs);
//           } else {
//             // any subtree may contain svg
//             const svgs = node.querySelectorAll && node.querySelectorAll('svg');
//             if (svgs && svgs.length) {
//               const defs = await loadDefs(path);
//               svgs.forEach(s => injectIntoSVG(s, defs));
//             }
//           }
//         }
//       }
//     });
//     mo.observe(document.documentElement || document.body, { childList: true, subtree: true });
//     return mo;
//   }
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

// API: set fill gradient colors for g-fill (global)
function setFillGradient(startColor, endColor) {
  // update all cloned defs in document
  document.querySelectorAll('stop.fill-start').forEach(s => s.setAttribute('stop-color', startColor));
  document.querySelectorAll('stop.fill-end').forEach(s => s.setAttribute('stop-color', endColor));
}

// API: set stroke gradient colors for g-stroke (global)
function setStrokeGradient(startColor, endColor) {
  document.querySelectorAll('stop.stroke-start').forEach(s => s.setAttribute('stop-color', startColor));
  document.querySelectorAll('stop.stroke-end').forEach(s => s.setAttribute('stop-color', endColor));
}

// Apply gradient fill/stroke to elements by selector (selector relative to document)
function applyFillTo(selector) {
  document.querySelectorAll(selector).forEach(el => el.setAttribute('fill', 'url(#g-fill)'));
}
function applyStrokeTo(selector, width = 4) {
  document.querySelectorAll(selector).forEach(el => {
    el.setAttribute('stroke', 'url(#g-stroke)');
    el.setAttribute('stroke-width', width);
  });
}

// toggle class on element (or selector)
function toggleClass(target, className, enable) {
  if (typeof target === 'string') {
    document.querySelectorAll(target).forEach(el => {
      if (enable) el.classList.add(className); else el.classList.remove(className);
    });
  } else if (target instanceof Element) {
    if (enable) target.classList.add(className); else target.classList.remove(className);
  }
}

// create a ready-to-insert SVG text element (helper)
function createTextNode({ text = 'Text', fontSize = 80, classes = '', x = '50%', y = '50%', anchor = 'middle' }) {
  const ns = 'http://www.w3.org/2000/svg';
  const t = document.createElementNS(ns, 'text');
  t.setAttribute('x', x);
  t.setAttribute('y', y);
  t.setAttribute('font-size', fontSize);
  if (anchor) { t.setAttribute('text-anchor', anchor); }
  t.setAttribute('dominant-baseline', 'middle');
  if (classes) t.setAttribute('class', classes);
  t.textContent = text;
  return t;
}

// init: load + inject + observe; returns promise that resolves after initial injection
async function init(options = {}) {
  const path = options.defsPath || DEFAULT_DEFS_PATH;
  await injectAll(path);
  observeNewSVGs(path);
  return true;
}

// Expose API
// global.SVGTextUI = {
//   init,
//   // loadDefs, // for debugging if needed
//   setFillGradient,
//   setStrokeGradient,
//   applyFillTo,
//   applyStrokeTo,
//   toggleClass,
//   createTextNode
// };

// Auto init on DOMContentLoaded
// if (document.readyState === 'loading') {
//   document.addEventListener('DOMContentLoaded', () => { init().catch(e => console.error(e)); });
// } else {
//   init().catch(e => console.error(e));
// }

