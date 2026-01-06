// /js/load-svg-defs.js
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
