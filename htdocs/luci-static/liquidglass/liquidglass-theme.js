(function () {
  "use strict";
  var STORAGE_KEY = "luci-theme-liquidglass-mode";
  var mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  var currentSection = "status";
  var jellyInstances = [];
  var jellyResizeRaf = null;
  var topmenuObserver = null;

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

  /* ===== 菜单果冻滑动底色引擎 (Jelly Pill Transition) ===== */
  function findDirectChild(container, el) {
    while (el && el !== container) {
      if (el.parentNode === container) return el;
      el = el.parentNode;
    }
    return null;
  }

  function attachJellyPill(container, pillClass, activeSelector, opts) {
    if (!container || container.dataset.lgJellyBound === "1") return null;
    container.dataset.lgJellyBound = "1";
    container.classList.add("lg-has-jelly");

    var options = opts || {};
    var pill = container.querySelector(":scope > ." + pillClass);
    if (!pill) {
      pill = document.createElement("span");
      pill.className = pillClass;
      pill.setAttribute("aria-hidden", "true");
      container.insertBefore(pill, container.firstChild);
    }

    var glideTimer = null;
    var lastTarget = null;

    function getActiveItem() {
      var active = activeSelector ? container.querySelector(activeSelector) : null;
      if (!active) return null;
      return findDirectChild(container, active) || active;
    }

    function hidePill() {
      if (glideTimer) {
        clearTimeout(glideTimer);
        glideTimer = null;
      }
      pill.classList.remove("is-gliding");
      pill.classList.remove("is-visible");
      pill.style.opacity = "0";
      lastTarget = null;
    }

    function movePill(target, immediate) {
      if (!target || target === pill || !container.contains(target)) {
        hidePill();
        return;
      }
      var w = target.offsetWidth;
      var h = target.offsetHeight;
      if (!w || !h) {
        hidePill();
        return;
      }
      var x = target.offsetLeft;
      var y = target.offsetTop;

      if (immediate) {
        var prevTransition = pill.style.transition;
        pill.style.transition = "none";
        pill.style.width = w + "px";
        pill.style.height = h + "px";
        pill.style.transform = "translate3d(" + x + "px, " + y + "px, 0)";
        pill.style.opacity = "1";
        pill.classList.add("is-visible");
        void pill.offsetWidth;
        pill.style.transition = prevTransition;
      } else {
        var changed = lastTarget !== target;
        pill.style.width = w + "px";
        pill.style.height = h + "px";
        pill.style.transform = "translate3d(" + x + "px, " + y + "px, 0)";
        pill.style.opacity = "1";
        pill.classList.add("is-visible");
        if (changed) {
          pill.classList.add("is-gliding");
          if (glideTimer) clearTimeout(glideTimer);
          glideTimer = setTimeout(function () {
            pill.classList.remove("is-gliding");
            glideTimer = null;
          }, 260);
        }
      }
      lastTarget = target;
    }

    function handlePointerEnter(e) {
      var item = findDirectChild(container, e.target);
      if (!item || item === pill || item.tagName !== "LI") return;
      movePill(item, false);
    }

    container.addEventListener("mouseenter", function (e) {
      var item = findDirectChild(container, e.target);
      if (item && item !== pill && item.tagName === "LI") {
        movePill(item, false);
      }
    }, true);
    container.addEventListener("focusin", handlePointerEnter);

    container.addEventListener("mouseleave", function () {
      var active = getActiveItem();
      if (options.respectOpenDropdown && container.querySelector(".open, .show, li.open")) {
        return;
      }
      if (active) {
        movePill(active, false);
      } else {
        hidePill();
      }
    });

    var initial = getActiveItem();
    if (initial) {
      movePill(initial, true);
    } else {
      hidePill();
    }

    var instance = {
      container: container,
      reposition: function (immediate) {
        var active = getActiveItem();
        if (active) {
          movePill(active, !!immediate);
        } else if (lastTarget && container.contains(lastTarget) && lastTarget.offsetWidth > 0) {
          movePill(lastTarget, !!immediate);
        } else {
          hidePill();
        }
      }
    };
    jellyInstances.push(instance);
    return instance;
  }

  function repositionAllJelly(immediate) {
    for (var i = 0; i < jellyInstances.length; i++) {
      if (document.body.contains(jellyInstances[i].container)) {
        jellyInstances[i].reposition(immediate);
      }
    }
  }

  function initJellyPills() {
    /* a) 顶部主菜单 (#topmenu / header .nav) */
    var topMenus = document.querySelectorAll("#topmenu, header .nav");
    for (var i = 0; i < topMenus.length; i++) {
      attachJellyPill(
        topMenus[i],
        "lg-jelly-pill",
        ":scope > li.active, :scope > li.selected, :scope > li.open",
        { respectOpenDropdown: true }
      );
    }

    /* b) 页面二级标签栏 (.tabs, .cbi-tabmenu) */
    var tabBars = document.querySelectorAll(".tabs, .cbi-tabmenu");
    for (var j = 0; j < tabBars.length; j++) {
      attachJellyPill(
        tabBars[j],
        "lg-jelly-pill",
        ":scope > li.active, :scope > li.cbi-tab, :scope > li[aria-selected='true']",
        { respectOpenDropdown: false }
      );
    }

    /* c) 下拉菜单内部 (.dropdown-menu) */
    var dropdowns = document.querySelectorAll(".dropdown-menu");
    for (var k = 0; k < dropdowns.length; k++) {
      attachJellyPill(
        dropdowns[k],
        "lg-dropdown-jelly",
        ":scope > li.active, :scope > li.selected",
        { respectOpenDropdown: false }
      );
    }

    /* 监听 #topmenu 动态渲染完成 */
    var topmenu = document.getElementById("topmenu");
    if (topmenu && !topmenuObserver && typeof MutationObserver === "function") {
      topmenuObserver = new MutationObserver(function () {
        initJellyPills();
        repositionAllJelly(true);
      });
      topmenuObserver.observe(topmenu, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    }
  }

  function bindJellyResize() {
    if (window._lgJellyResizeBound) return;
    window._lgJellyResizeBound = true;
    window.addEventListener("resize", function () {
      if (jellyResizeRaf) cancelAnimationFrame(jellyResizeRaf);
      jellyResizeRaf = requestAnimationFrame(function () {
        jellyResizeRaf = null;
        repositionAllJelly(true);
      });
    });
  }

  function injectHeaderElements() {
    applyFavicon();
    currentSection = detectSection((document.body.getAttribute("data-page") || "") + " " + window.location.pathname);
    setSection(currentSection);
    bindMenuHoverGlow();
    initJellyPills();
    bindJellyResize();
    setTimeout(function () {
      bindMenuHoverGlow();
      initJellyPills();
      repositionAllJelly(true);
    }, 600);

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
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", injectHeaderElements);
  else injectHeaderElements();
})();
