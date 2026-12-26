/* ==========================================================================
   CPCS 361 — Operating Systems I | Shared UI Engine (os-ui.js)
   Handles: 3-way عربي/English/الزبدة switcher (L), labeled Solder-Mask Dark /
   Warm Industrial Spec-Sheet theme toggle, tap-to-inspect .term-tip tooltips,
   responsive table wrapper, 1-tap Pocket OS Formula Sheet (F) with native
   MathML formulas, 8-chapter Mastery Tracker, Flashcards, MCQs, Self-Explain.
   ========================================================================== */
(function () {
  "use strict";

  const STORAGE = {
    LANG: "os361_lang",
    BATTLE: "os361_battle",
    THEME: "os361_theme_v2",
    MASTERY: "os361_mastery_v2"
  };

  const CHAPTER_IDS = ["ch01", "ch02", "ch03", "ch04", "ch05", "ch06", "ch07", "ch08"];

  function safeGet(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v === null ? fallback : v;
    } catch (_) {
      return fallback;
    }
  }

  function safeSet(key, val) {
    try {
      localStorage.setItem(key, val);
    } catch (_) {}
  }

  function getMasteryMap() {
    try {
      const parsed = JSON.parse(safeGet(STORAGE.MASTERY, "{}"));
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch (_) {
      return {};
    }
  }

  function saveMasteryMap(map) {
    safeSet(STORAGE.MASTERY, JSON.stringify(map));
  }

  /* ---------- 3-Way Language & Al-Zubda Switcher ---------- */
  function applyLangMode(lang, battle) {
    const html = document.documentElement;
    const isBattle = !!battle;
    const finalLang = isBattle ? "ar" : (lang === "en" ? "en" : "ar");

    html.setAttribute("data-lang", finalLang);
    html.setAttribute("lang", finalLang);
    html.setAttribute("dir", finalLang === "ar" ? "rtl" : "ltr");
    html.setAttribute("data-battle", isBattle ? "1" : "0");

    safeSet(STORAGE.LANG, finalLang);
    safeSet(STORAGE.BATTLE, isBattle ? "1" : "0");

    document.querySelectorAll("[data-mode]").forEach(function (btn) {
      const m = btn.getAttribute("data-mode");
      const active = (m === "battle" && isBattle) ||
                     (m === "ar" && !isBattle && finalLang === "ar") ||
                     (m === "en" && !isBattle && finalLang === "en");
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    window.dispatchEvent(new CustomEvent("os:lang", {
      detail: { lang: finalLang, battle: isBattle }
    }));
  }

  function cycleLangMode() {
    const html = document.documentElement;
    const curLang = html.getAttribute("data-lang") || "ar";
    const curBattle = html.getAttribute("data-battle") === "1";
    if (!curBattle && curLang === "ar") applyLangMode("en", false);
    else if (!curBattle && curLang === "en") applyLangMode("ar", true);
    else applyLangMode("ar", false);
  }

  /* ---------- Solder-Mask Dark / Warm Industrial Spec-Sheet Toggle ---------- */
  function applyTheme(theme) {
    const t = theme === "paper" ? "paper" : "dark";
    document.documentElement.setAttribute("data-theme", t);
    safeSet(STORAGE.THEME, t);

    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.innerHTML = t === "paper"
        ? '<span class="ar-only">🌙 ليلي</span><span class="en-only">🌙 Dark</span>'
        : '<span class="ar-only">☀️ ورقة مواصفات</span><span class="en-only">☀️ Spec Sheet</span>';
      btn.setAttribute("aria-label", t === "paper" ? "Switch to solder-mask dark mode" : "Switch to light industrial spec sheet");
    });

    window.dispatchEvent(new CustomEvent("os:theme", {
      detail: { theme: t, palette: getPalette() }
    }));
  }

  function getPalette() {
    const isPaper = document.documentElement.getAttribute("data-theme") === "paper";
    if (isPaper) {
      return {
        bg: "#eaeeec",
        sheet: "#f4f6f5",
        card: "#ecefed",
        inset: "#dfe5e2",
        paperBg: "#f1f4f2",
        border: "#182622",
        ink: "#121c19",
        muted: "#40524c",
        green: "#15803d",
        amber: "#b45309",
        red: "#dc2626",
        cyan: "#0369a1"
      };
    }
    return {
      bg: "#101514",
      sheet: "#161d1c",
      card: "#1d2624",
      inset: "#0b100f",
      paperBg: "#131a18",
      border: "#485954",
      ink: "#e6ecea",
      muted: "#a1b0ab",
      green: "#22c55e",
      amber: "#f59e0b",
      red: "#ef4444",
      cyan: "#38bdf8"
    };
  }

  /* ---------- Tap-to-Inspect Tooltips ---------- */
  let tipEl = null;
  let activeTipTarget = null;

  function ensureTooltip() {
    if (!tipEl) {
      tipEl = document.createElement("div");
      tipEl.id = "os-tooltip";
      tipEl.setAttribute("role", "tooltip");
      tipEl.hidden = true;
      document.body.appendChild(tipEl);
    }
    return tipEl;
  }

  function showTip(target) {
    const lang = document.documentElement.getAttribute("data-lang") || "ar";
    const text = (lang === "en" ? target.getAttribute("data-tip-en") : target.getAttribute("data-tip-ar")) ||
                 target.getAttribute("data-tip") ||
                 target.getAttribute("data-tip-ar") ||
                 target.getAttribute("data-tip-en");
    if (!text) return;

    const el = ensureTooltip();
    el.textContent = text;
    el.hidden = false;
    activeTipTarget = target;

    const rect = target.getBoundingClientRect();
    const tw = el.offsetWidth || 260;
    const th = el.offsetHeight || 60;
    let left = rect.left + (rect.width / 2) - (tw / 2);
    let top = rect.top - th - 10;
    if (left < 10) left = 10;
    if (left + tw > window.innerWidth - 10) left = window.innerWidth - tw - 10;
    if (top < 10) top = rect.bottom + 10;

    el.style.left = Math.round(left) + "px";
    el.style.top = Math.round(top) + "px";
  }

  function hideTip() {
    if (tipEl) tipEl.hidden = true;
    activeTipTarget = null;
  }

  function bindTooltips() {
    document.addEventListener("mouseover", function (e) {
      const t = e.target.closest && e.target.closest(".term-tip");
      if (t) showTip(t);
    });
    document.addEventListener("mouseout", function (e) {
      const t = e.target.closest && e.target.closest(".term-tip");
      if (t && t === activeTipTarget) hideTip();
    });
    document.addEventListener("click", function (e) {
      const t = e.target.closest && e.target.closest(".term-tip");
      if (t) {
        e.stopPropagation();
        if (activeTipTarget === t && tipEl && !tipEl.hidden) hideTip();
        else showTip(t);
      } else {
        hideTip();
      }
    });
  }

  function wrapTables() {
    document.querySelectorAll("table").forEach(function (tbl) {
      if (tbl.closest(".table-scroll")) return;
      const wrap = document.createElement("div");
      wrap.className = "table-scroll";
      tbl.parentNode.insertBefore(wrap, tbl);
      wrap.appendChild(tbl);
    });
  }

  /* ---------- Pocket OS Formula Sheet Drawer (Hotkey F) ---------- */
  let drawerBackdrop = null;
  let drawerEl = null;

  function buildCheatDrawer() {
    if (drawerEl) return;

    drawerBackdrop = document.createElement("div");
    drawerBackdrop.className = "cheat-backdrop";
    drawerBackdrop.hidden = true;
    drawerBackdrop.addEventListener("click", closeCheatDrawer);

    drawerEl = document.createElement("aside");
    drawerEl.className = "cheat-drawer";
    drawerEl.setAttribute("aria-label", "Pocket OS Formula Sheet");
    drawerEl.hidden = true;

    drawerEl.innerHTML = [
      '<div class="cheat-drawer-head">',
      '  <h3><span class="ar-only">ورقة قوانين نظم التشغيل (OS Formula Sheet)</span><span class="en-only">Pocket OS Formula Sheet</span></h3>',
      '  <button type="button" class="icon-btn" id="os-cheat-close" aria-label="Close">✕</button>',
      '</div>',
      '<div class="cheat-drawer-body">',
      '  <div class="cheat-block">',
      '    <h4><span class="ar-only">1. جدولة المعالج (CPU Scheduling)</span><span class="en-only">1. CPU Scheduling Metrics</span></h4>',
      '    <math display="block"><mrow><mtext>TAT</mtext><mo>=</mo><msub><mi>T</mi><mtext>completion</mtext></msub><mo>−</mo><msub><mi>T</mi><mtext>arrival</mtext></msub></mrow></math>',
      '    <math display="block"><mrow><mtext>WT</mtext><mo>=</mo><mtext>TAT</mtext><mo>−</mo><msub><mi>T</mi><mtext>burst</mtext></msub></mrow></math>',
      '  </div>',
      '  <div class="cheat-block">',
      '    <h4><span class="ar-only">2. خوارزمية المصرفي (Banker&#39;s Algorithm)</span><span class="en-only">2. Banker&#39;s Safety &amp; Request</span></h4>',
      '    <math display="block"><mrow><mtext>Need</mtext><mo>[</mo><mi>i</mi><mo>]</mo><mo>=</mo><mtext>Max</mtext><mo>[</mo><mi>i</mi><mo>]</mo><mo>−</mo><mtext>Allocation</mtext><mo>[</mo><mi>i</mi><mo>]</mo></mrow></math>',
      '    <math display="block"><mrow><mtext>Need</mtext><mo>[</mo><mi>i</mi><mo>]</mo><mo>≤</mo><mtext>Work</mtext><mo>⇒</mo><mtext>Work</mtext><mo>=</mo><mtext>Work</mtext><mo>+</mo><mtext>Allocation</mtext><mo>[</mo><mi>i</mi><mo>]</mo></mrow></math>',
      '  </div>',
      '  <div class="cheat-block">',
      '    <h4><span class="ar-only">3. الذاكرة والصفحات و TLB (Paging EAT)</span><span class="en-only">3. Paging &amp; TLB Effective Access Time</span></h4>',
      '    <math display="block"><mrow><mtext>EAT</mtext><mo>=</mo><mi>α</mi><mo>(</mo><mi>t</mi><mo>+</mo><mi>m</mi><mo>)</mo><mo>+</mo><mo>(</mo><mn>1</mn><mo>−</mo><mi>α</mi><mo>)</mo><mo>(</mo><mi>t</mi><mo>+</mo><mn>2</mn><mi>m</mi><mo>)</mo></mrow></math>',
      '    <p style="font-size:0.84rem;color:var(--ink-muted);margin:0;"><span class="ar-only">حيث α نسبة إصابة TLB، و t زمن البحث في TLB، و m زمن الوصول للذاكرة.</span><span class="en-only">α = TLB hit ratio, t = TLB lookup time, m = memory access time.</span></p>',
      '  </div>',
      '  <div class="cheat-block">',
      '    <h4><span class="ar-only">4. الذاكرة الافتراضية (Page Fault EAT)</span><span class="en-only">4. Virtual Memory Demand Paging EAT</span></h4>',
      '    <math display="block"><mrow><mtext>EAT</mtext><mo>=</mo><mo>(</mo><mn>1</mn><mo>−</mo><mi>p</mi><mo>)</mo><mo>⋅</mo><mi>ma</mi><mo>+</mo><mi>p</mi><mo>⋅</mo><msub><mi>T</mi><mtext>page-fault</mtext></msub></mrow></math>',
      '  </div>',
      '  <div class="cheat-block">',
      '    <h4><span class="ar-only">5. جدولة القرص (Disk Head Movement)</span><span class="en-only">5. Disk Scheduling Total Head Movement</span></h4>',
      '    <math display="block"><mrow><mtext>Total Cylinders</mtext><mo>=</mo><munderover><mo>∑</mo><mrow><mi>k</mi><mo>=</mo><mn>1</mn></mrow><mi>n</mi></munderover><mrow><mo>|</mo><msub><mi>c</mi><mi>k</mi></msub><mo>−</mo><msub><mi>c</mi><mrow><mi>k</mi><mo>−</mo><mn>1</mn></mrow></msub><mo>|</mo></mrow></mrow></math>',
      '  </div>',
      '</div>'
    ].join("\n");

    document.body.appendChild(drawerBackdrop);
    document.body.appendChild(drawerEl);

    const closeBtn = drawerEl.querySelector("#os-cheat-close");
    if (closeBtn) closeBtn.addEventListener("click", closeCheatDrawer);

    const fab = document.createElement("button");
    fab.type = "button";
    fab.className = "cheat-fab";
    fab.id = "os-cheat-fab";
    fab.innerHTML = '<span class="ar-only">📐 ورقة القوانين</span><span class="en-only">📐 Formulas</span> <kbd>F</kbd>';
    fab.addEventListener("click", toggleCheatDrawer);
    document.body.appendChild(fab);
  }

  function openCheatDrawer() {
    buildCheatDrawer();
    drawerBackdrop.hidden = false;
    drawerEl.hidden = false;
  }

  function closeCheatDrawer() {
    if (drawerBackdrop) drawerBackdrop.hidden = true;
    if (drawerEl) drawerEl.hidden = true;
  }

  function toggleCheatDrawer() {
    if (!drawerEl || drawerEl.hidden) openCheatDrawer();
    else closeCheatDrawer();
  }

  /* ---------- Mastery Tracker ---------- */
  function setChapterMastery(chId, pct) {
    const map = getMasteryMap();
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    map[chId] = Math.max(map[chId] || 0, clamped);
    saveMasteryMap(map);
    refreshMasteryUI();
  }

  function refreshMasteryUI() {
    const map = getMasteryMap();
    let masteredCount = 0;
    let totalPct = 0;

    CHAPTER_IDS.forEach(function (id) {
      const v = Number(map[id] || 0);
      totalPct += v;
      if (v >= 80) masteredCount += 1;

      document.querySelectorAll('[data-mastery-fill="' + id + '"]').forEach(function (el) {
        el.style.width = v + "%";
      });
      document.querySelectorAll('[data-mastery-text="' + id + '"]').forEach(function (el) {
        el.textContent = v + "%";
      });
    });

    const overall = Math.round(totalPct / CHAPTER_IDS.length);
    document.querySelectorAll("[data-mastery-overall-fill]").forEach(function (el) {
      el.style.width = overall + "%";
    });
    document.querySelectorAll("[data-mastery-overall-text]").forEach(function (el) {
      el.textContent = masteredCount + " / " + CHAPTER_IDS.length + " (" + overall + "%)";
    });
  }

  /* ---------- Flashcards, MCQs, Self-Explain ---------- */
  function bindInteractivePrimitives() {
    document.querySelectorAll(".flashcard").forEach(function (card) {
      card.setAttribute("tabindex", "0");
      const toggle = function () { card.classList.toggle("is-flipped"); };
      card.addEventListener("click", toggle);
      card.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); }
      });
    });

    document.querySelectorAll("[data-reveal-target]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const target = document.getElementById(btn.getAttribute("data-reveal-target"));
        if (target) target.hidden = !target.hidden;
      });
    });

    const chId = document.body.getAttribute("data-chapter");
    const mcqCards = document.querySelectorAll(".mcq-card");
    let solvedCount = 0;

    mcqCards.forEach(function (card) {
      const opts = card.querySelectorAll(".mcq-opt");
      const exp = card.querySelector(".mcq-exp");
      let answered = false;

      opts.forEach(function (opt) {
        opt.addEventListener("click", function () {
          const isCorrect = opt.getAttribute("data-correct") === "1";
          opts.forEach(function (o) {
            o.classList.remove("is-correct", "is-wrong");
            if (o.getAttribute("data-correct") === "1") o.classList.add("is-correct");
          });
          if (!isCorrect) opt.classList.add("is-wrong");
          if (exp) exp.hidden = false;

          if (!answered) {
            answered = true;
            solvedCount += 1;
            if (chId && mcqCards.length > 0) {
              setChapterMastery(chId, Math.round((solvedCount / mcqCards.length) * 100));
            }
          }
        });
      });
    });

    document.querySelectorAll("[data-mark-mastered]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const id = btn.getAttribute("data-mark-mastered") || chId;
        if (id) {
          setChapterMastery(id, 100);
          btn.classList.add("btn-primary");
        }
      });
    });
  }

  function bindShortcuts() {
    document.addEventListener("keydown", function (e) {
      const tag = (e.target && e.target.tagName || "").toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      if (e.key === "l" || e.key === "L") {
        e.preventDefault();
        cycleLangMode();
      } else if (e.key === "f" || e.key === "F") {
        e.preventDefault();
        toggleCheatDrawer();
      } else if (e.key === "Escape") {
        closeCheatDrawer();
        hideTip();
      }
    });
  }

  function init() {
    const savedLang = safeGet(STORAGE.LANG, "ar");
    const savedBattle = safeGet(STORAGE.BATTLE, "0") === "1";
    const savedTheme = safeGet(STORAGE.THEME, "dark");

    applyLangMode(savedLang, savedBattle);
    applyTheme(savedTheme);

    const inChapters = window.location.pathname.indexOf("/chapters/") !== -1 ||
                       !!document.querySelector('link[href="../os-kernel.css"]');
    const logoSrc = inChapters ? "../assets/logo-mark.jpg" : "assets/logo-mark.jpg";
    if (!document.querySelector('link[rel="icon"]')) {
      const link = document.createElement("link");
      link.rel = "icon";
      link.type = "image/jpeg";
      link.href = logoSrc;
      document.head.appendChild(link);
    }
    document.querySelectorAll(".kernel-mark").forEach(function (el) {
      if (!el.querySelector("img")) el.innerHTML = '<img src="' + logoSrc + '" alt="OS 361" />';
    });

    document.querySelectorAll("[data-mode]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const m = btn.getAttribute("data-mode");
        if (m === "battle") applyLangMode("ar", true);
        else if (m === "en") applyLangMode("en", false);
        else applyLangMode("ar", false);
      });
    });

    document.querySelectorAll("[data-theme-toggle]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const cur = document.documentElement.getAttribute("data-theme") || "dark";
        applyTheme(cur === "paper" ? "dark" : "paper");
      });
    });

    document.querySelectorAll("[data-open-cheat]").forEach(function (btn) {
      btn.addEventListener("click", openCheatDrawer);
    });

    wrapTables();
    bindTooltips();
    buildCheatDrawer();
    bindInteractivePrimitives();
    bindShortcuts();
    refreshMasteryUI();
  }

  window.OS_UI = {
    getLang: function () { return document.documentElement.getAttribute("data-lang") || "ar"; },
    isBattle: function () { return document.documentElement.getAttribute("data-battle") === "1"; },
    getTheme: function () { return document.documentElement.getAttribute("data-theme") || "dark"; },
    getPalette: getPalette,
    applyLangMode: applyLangMode,
    applyTheme: applyTheme,
    setChapterMastery: setChapterMastery,
    openCheatDrawer: openCheatDrawer,
    closeCheatDrawer: closeCheatDrawer
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
