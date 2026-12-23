(function () {
  "use strict";
  var STORAGE_KEY = "luci-theme-liquidglass-mode";
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  var currentSection = "status";

  function detectSection(str) {
    var s = (str || "").toLowerCase();
    if (s.indexOf("system") !== -1 || s.indexOf("系统") !== -1) return "system";
    if (s.indexOf("services") !== -1 || s.indexOf("服务") !== -1) return "services";
    if (s.indexOf("network") !== -1 || s.indexOf("网络") !== -1) return "network";
    if (s.indexOf("vpn") !== -1 || s.indexOf("nas") !== -1 || s.indexOf("docker") !== -1) return "vpn";
    if (s.indexOf("status") !== -1 || s.indexOf("状态") !== -1) return "status";
    return "status";
  }

  function setSection(sec) {
    document.documentElement.setAttribute("data-lg-section", sec || "status");
  }

  function getSavedMode() {
    try {
      var val = localStorage.getItem(STORAGE_KEY);
      if (val === "light" || val === "dark" || val === "auto") return val;
    } catch (e) {}
    return "auto";
  }

  function saveMode(mode) {
    try { localStorage.setItem(STORAGE_KEY, mode); } catch (e) {}
  }

  function resolveDark(mode) {
    if (mode === "dark") return true;
    if (mode === "light") return false;
    return mq ? mq.matches : false;
  }

  function applyTheme(mode) {
    var isDark = resolveDark(mode);
    document.documentElement.setAttribute("data-lg-dark", isDark ? "true" : "false");
    document.documentElement.setAttribute("data-darkmode", isDark ? "true" : "false");
    document.documentElement.setAttribute("data-liquidglass-mode", mode);
    updateButton(mode, isDark);
  }

  function applyFavicon() {
    var href = "/luci-static/liquidglass/favicon.svg";
    document.querySelectorAll('link[rel*="icon"]').forEach(function (el) { el.parentNode.removeChild(el); });
    var link = document.createElement("link");
    link.rel = "icon";
    link.type = "image/svg+xml";
    link.href = href;
    document.head.appendChild(link);
    var apple = document.createElement("link");
    apple.rel = "apple-touch-icon";
    apple.href = href;
    document.head.appendChild(apple);
  }

  var ICONS = {
    auto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 3v18"/><path d="M12 7a5 5 0 0 1 0 10"/></svg>',
    light: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    dark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>'
  };
  var LABELS = { auto: "自动", light: "浅色", dark: "深色" };
  var SPARK_SVG = '<svg class="lg-spark-icon" viewBox="0 0 64 64" fill="none" aria-hidden="true"><path d="M 48.2 22.8 A 20.5 20.5 0 1 1 15.8 22.8" stroke="#2541A8" stroke-width="6.5" stroke-linecap="butt"/><path d="M 13.8 16.0 A 26.8 26.8 0 0 1 50.2 16.0" stroke="currentColor" stroke-width="5.2" stroke-linecap="butt"/><path d="M 19.2 21.8 A 18.8 18.8 0 0 1 44.8 21.8" stroke="currentColor" stroke-width="5.0" stroke-linecap="butt"/><path d="M 24.8 27.6 A 11.0 11.0 0 0 1 39.2 27.6" stroke="currentColor" stroke-width="4.8" stroke-linecap="butt"/><circle cx="32" cy="35.5" r="4.2" fill="currentColor"/></svg>';
  var modeBtn = null;

  function updateButton(mode, isDark) {
    if (!modeBtn) return;
    modeBtn.innerHTML = ICONS[mode] + "<span>" + LABELS[mode] + "</span>";
    modeBtn.title = "主题模式：" + LABELS[mode] + (mode === "auto" ? (isDark ? "（当前深色）" : "（当前浅色）") : "") + "，点击切换";
  }

  function bindMenuHoverGlow() {
    var nav = document.getElementById("topmenu");
    if (!nav || nav.dataset.gmBound) return;
    nav.dataset.gmBound = "1";
    nav.addEventListener("mouseover", function (e) {
      var li = e.target.closest ? e.target.closest("#topmenu > li") : null;
      if (!li) return;
      var a = li.querySelector("a");
      var hint = (a ? (a.getAttribute("href") || "") + " " + (a.textContent || "") : "");
      setSection(detectSection(hint));
    });
    nav.addEventListener("mouseleave", function () {
      setSection(currentSection);
    });
  }

  function injectHeaderElements() {
    applyFavicon();
    currentSection = detectSection((document.body.getAttribute("data-page") || "") + " " + window.location.pathname);
    setSection(currentSection);
    bindMenuHoverGlow();
    setTimeout(bindMenuHoverGlow, 600);

    var brand = document.querySelector("header .brand");
    if (brand && !brand.querySelector(".lg-spark-icon")) {
      brand.insertAdjacentHTML("afterbegin", SPARK_SVG);
    }
    var target = document.getElementById("indicators") || document.querySelector("header > .fill > .container") || document.querySelector("header");
    if (target && !document.getElementById("lg-mode-toggle")) {
      modeBtn = document.createElement("button");
      modeBtn.id = "lg-mode-toggle";
      modeBtn.type = "button";
      modeBtn.className = "lg-mode-btn";
      modeBtn.addEventListener("click", function () {
        var current = getSavedMode();
        var next = current === "auto" ? "light" : current === "light" ? "dark" : "auto";
        saveMode(next);
        applyTheme(next);
      });
      target.appendChild(modeBtn);
      var m = getSavedMode();
      updateButton(m, resolveDark(m));
    }
  }

  if (mq) {
    var onChange = function () { if (getSavedMode() === "auto") applyTheme("auto"); };
    if (typeof mq.addEventListener === "function") mq.addEventListener("change", onChange);
    else if (typeof mq.addListener === "function") mq.addListener(onChange);
  }
  applyTheme(getSavedMode());
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      applyTheme(getSavedMode());
      injectHeaderElements();
    });
  } else {
    injectHeaderElements();
  }
  window.addEventListener("load", function () {
    applyTheme(getSavedMode());
  });
function normalizePath(p) { return (p || "").replace(/\/+$/, "") || "/"; } function markActiveMenuItems() { var cur = normalizePath(window.location.pathname); var links = document.querySelectorAll("header .dropdown-menu li > a"); var best = null, bestLen = -1; for (var i = 0; i < links.length; i++) { var a = links[i]; var li = a.closest ? a.closest("li") : a.parentElement; a.classList.remove("lg-current-item"); if (li) li.classList.remove("lg-current-item"); var lp = ""; try { lp = normalizePath(new URL(a.getAttribute("href") || a.href, window.location.origin).pathname); } catch (e) { lp = normalizePath(a.pathname); } if (cur === lp) { best = a; bestLen = 999999; } else if (lp !== "/" && cur.indexOf(lp + "/") === 0 && lp.length > bestLen) { best = a; bestLen = lp.length; } } var tops = document.querySelectorAll("header .nav > li"); for (var j = 0; j < tops.length; j++) tops[j].classList.remove("lg-current-parent"); if (best) { best.classList.add("lg-current-item"); var bli = best.closest ? best.closest("li") : best.parentElement; if (bli) bli.classList.add("lg-current-item"); var pli = best.closest ? best.closest("header .nav > li") : null; if (pli) pli.classList.add("lg-current-parent"); } } function bindDropdownClickActive() { var links = document.querySelectorAll("header .dropdown-menu li > a"); for (var i = 0; i < links.length; i++) { if (links[i].__lgActiveBound) continue; links[i].__lgActiveBound = true; links[i].addEventListener("click", function () { var all = document.querySelectorAll("header .dropdown-menu li > a, header .dropdown-menu li"); for (var k = 0; k < all.length; k++) all[k].classList.remove("lg-current-item"); var tops = document.querySelectorAll("header .nav > li"); for (var t = 0; t < tops.length; t++) tops[t].classList.remove("lg-current-parent"); this.classList.add("lg-current-item"); var li = this.closest ? this.closest("li") : this.parentElement; if (li) li.classList.add("lg-current-item"); var pli = this.closest ? this.closest("header .nav > li") : null; if (pli) pli.classList.add("lg-current-parent"); }); } } function runActiveMenu() { markActiveMenuItems(); bindDropdownClickActive(); } if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", runActiveMenu); } else { runActiveMenu(); } window.addEventListener("load", runActiveMenu); setTimeout(runActiveMenu, 350); setTimeout(runActiveMenu, 1000); })();
