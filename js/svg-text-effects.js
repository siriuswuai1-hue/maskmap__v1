/* svg-text-effects.js */

(function () {
    let ready = true;

    function waitDefs(fn) {
        if (ready) fn();
        else document.addEventListener("svg-effects-ready", fn, { once: true });
    }

    function setFill(el, start, end) {
        waitDefs(() => {
            const s = document.querySelector("#g-fill .fill-start");
            const e = document.querySelector("#g-fill .fill-end");
            if (!s || !e) return;

            s.setAttribute("stop-color", start);
            e.setAttribute("stop-color", end);

            el.setAttribute("fill", "url(#g-fill)");
            el.style.setProperty("--fill-start", start);
            el.style.setProperty("--fill-end", end);
        });
    }

    function setStroke(el, start, end, width = 4) {
        waitDefs(() => {
            const s = document.querySelector("#g-stroke .stroke-start");
            const e = document.querySelector("#g-stroke .stroke-end");
            if (!s || !e) return;

            s.setAttribute("stop-color", start);
            e.setAttribute("stop-color", end);

            el.setAttribute("stroke", "url(#g-stroke)");
            el.setAttribute("stroke-width", width);
            el.setAttribute("paint-order", "stroke fill");

            el.style.setProperty("--stroke-start", start);
            el.style.setProperty("--stroke-end", end);
        });
    }

    const fx = {
        soft: el => el.setAttribute("filter", "url(#f-soft)"),
        shine: el => el.setAttribute("mask", "url(#shine-mask)"),
        breath: el => el.classList.add("svg-breath"),
        none: el => {
            el.removeAttribute("filter");
            el.removeAttribute("mask");
            el.classList.remove("svg-breath");
        }
    };

    const PRESETS = {
        green: el => setFill(el, "#6fe7a7", "#2e8b57"),
        blue: el => setFill(el, "#a1caf8", "#2b6ef6"),
        warm: el => setFill(el, "#ffd47a", "#ff7b5c"),
        r2b: el => setFill(el, "red", "blue"),
        b2r: el => setFill(el, "blue", "red"),

        strokeGreen: el => setStroke(el, "#a0ffd0", "#1d7043"),
        strokeBlue: el => setStroke(el, "#d0e0ff", "#1d50d0"),

        soft: el => fx.soft(el),
        shine: el => fx.shine(el),
        breath: el => fx.breath(el),

        neonGreen(el) {
            setFill(el, "#a0ffcb", "#26ff91");
            setStroke(el, "#ffffff", "#8affd9", 6);
            fx.soft(el);
        },

        neonBlue(el) {
            setFill(el, "#9fd0ff", "#1e7bff");
            setStroke(el, "#ffffff", "#72adff", 6);
            fx.soft(el);
        },

        gold(el) {
            setFill(el, "#f7d58b", "#c9860f");
            setStroke(el, "#fff4d2", "#c66a00", 4);
            fx.soft(el);
        },

        ice(el) {
            setFill(el, "#e0f6ff", "#83c7ff");
            setStroke(el, "#ffffff", "#88d1ff", 4);
            fx.shine(el);
        },

        fire(el) {
            setFill(el, "#ff9e3d", "#ff0000");
            setStroke(el, "#ffe6c4", "#bc0000", 4);
            fx.breath(el);
        },

        cyber(el) {
            setFill(el, "#0ff", "#09f");
            setStroke(el, "#fff", "#6af");
            fx.shine(el);
        },

        softPink(el) {
            setFill(el, "#ffb8e0", "#ff74c3");
            setStroke(el, "#ffe4f3", "#ff9fd7");
            fx.soft(el);
        },

        ghost(el) {
            setFill(el, "#ffffff", "#bbbbbb");
            el.setAttribute("opacity", "0.55");
            fx.soft(el);
        },

        hollow(el) {
            el.setAttribute("fill", "none");
            setStroke(el, "#ffffff", "#cccccc", 4);
        },

        bold(el) {
            setFill(el, "#ffffff", "#ffffff");
            el.setAttribute("stroke-width", 0);
        },

        chrome(el) {
            setFill(el, "#e0e0e0", "#888");
            setStroke(el, "#fff", "#555", 3);
            fx.shine(el);
        },

        rainbow(el) {
            setFill(el, "red", "blue");
            fx.shine(el);
        },

        magic(el) {
            setFill(el, "#b07cff", "#5b00ff");
            fx.shine(el);
            fx.soft(el);
        },

        outline(el) {
            el.setAttribute("fill", "none");
            setStroke(el, "#fff", "#888", 3);
        }
    };

    function applyEffect(el, name) {
        if (!PRESETS[name]) return;
        el.removeAttribute("mask");
        el.removeAttribute("filter");
        el.classList.remove("svg-breath");
        el.removeAttribute("opacity");
        PRESETS[name](el);
    }

    window.svgTextFX = { setFill, setStroke, fx, applyEffect, presets: PRESETS };
})();
