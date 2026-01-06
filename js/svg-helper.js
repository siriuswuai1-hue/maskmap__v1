// 讀 defs
(function(){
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
function setFill(el, start, end) {
  const s = document.querySelector("#g-fill .fill-start");
  const e = document.querySelector("#g-fill .fill-end");
  if (!s || !e) return;
  s.setAttribute("stop-color", start);
  e.setAttribute("stop-color", end);
  el.setAttribute("fill", "url(#g-fill)");
}

// 修改描邊漸層
function setStroke(el, start, end, width = 4) {
  const s = document.querySelector("#g-stroke .stroke-start");
  const e = document.querySelector("#g-stroke .stroke-end");
  if (!s || !e) return;
  s.setAttribute("stop-color", start);
  e.setAttribute("stop-color", end);
  el.setAttribute("stroke", "url(#g-stroke)");
  el.setAttribute("stroke-width", width);
}
