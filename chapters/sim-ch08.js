/* ==========================================================================
   CPCS 361 — Ch 08 Interactive File Allocation Simulator (sim-ch08.js)
   Visualizes Contiguous, Linked, and Indexed (i-node) allocation on a 16-block
   disk grid + Contiguous LA/512 -> (Start + Q, R) native MathML solver.
   ========================================================================== */
(function () {
  "use strict";

  let method = "contiguous";
  let mode = "demo";
  let curStart = 3;
  let curLen = 5;
  let curLA = 1200;

  function getLang() {
    return (window.OS_UI && window.OS_UI.getLang()) || "ar";
  }

  function getPalette() {
    if (window.OS_UI && window.OS_UI.getPalette) return window.OS_UI.getPalette();
    return {
      bg: "#101514", sheet: "#161d1c", card: "#1d2624", inset: "#0b100f",
      border: "#485954", ink: "#e6ecea", muted: "#a1b0ab",
      green: "#22c55e", amber: "#f59e0b", red: "#ef4444", cyan: "#38bdf8"
    };
  }

  function renderSVG() {
    const svg = document.getElementById("f8-svg");
    if (!svg) return;
    const p = getPalette();

    const blocks = [];
    for (let i = 0; i < 16; i++) blocks.push({ idx: i, role: "free", label: "" });

    const q = Math.floor(curLA / 512);
    const targetContig = curStart + q;

    if (method === "contiguous") {
      for (let i = curStart; i < Math.min(16, curStart + curLen); i++) {
        blocks[i].role = (i === targetContig && mode === "demo") ? "target" : "data";
        blocks[i].label = "D" + (i - curStart);
      }
    } else if (method === "linked") {
      const chain = [2, 5, 9, 12, 14];
      chain.forEach(function (b, k) {
        blocks[b].role = "data";
        blocks[b].label = k < chain.length - 1 ? "→" + chain[k + 1] : "nil";
      });
    } else {
      blocks[1].role = "index";
      blocks[1].label = "IDX";
      [4, 7, 10, 13, 15].forEach(function (b, k) {
        blocks[b].role = "data";
        blocks[b].label = "P" + k;
      });
    }

    const parts = [
      '<rect x="2" y="2" width="816" height="216" rx="4" fill="' + p.sheet + '" stroke="' + p.border + '" stroke-width="1.5"/>',
      '<text x="20" y="26" fill="' + p.muted + '" font-size="12.5" font-weight="800" font-family="monospace">16-BLOCK DISK VOLUME · MODE: ' + method.toUpperCase() + '</text>'
    ];

    blocks.forEach(function (b, i) {
      const col = i % 8;
      const row = Math.floor(i / 8);
      const x = 22 + col * 98;
      const y = 44 + row * 82;
      let fill = p.inset;
      let stroke = p.border;
      if (b.role === "data") { fill = p.card; stroke = p.green; }
      else if (b.role === "index") { fill = p.card; stroke = p.amber; }
      else if (b.role === "target") { fill = p.card; stroke = p.cyan; }

      parts.push('<rect x="' + x + '" y="' + y + '" width="86" height="66" rx="3" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (b.role === "free" ? 1.2 : 2.5) + '"/>');
      parts.push('<text x="' + (x + 8) + '" y="' + (y + 18) + '" fill="' + p.muted + '" font-size="11" font-family="monospace">#' + i + '</text>');
      if (b.label) {
        parts.push('<text x="' + (x + 43) + '" y="' + (y + 46) + '" text-anchor="middle" fill="' + stroke + '" font-size="14" font-weight="800" font-family="monospace">' + b.label + '</text>');
      }
    });

    svg.innerHTML = parts.join("");
  }

  function renderMath() {
    const el = document.getElementById("f8-math-paper");
    if (!el) return;
    const isAr = getLang() === "ar";
    const diy = document.getElementById("f8-diy-panel");
    if (mode === "diy" && diy && diy.dataset.revealed !== "1") {
      el.innerHTML = '<div class="exam-paper-head"><span>' +
        (isAr ? "ورقة التحويل (تظهر بعد التحقق أو كشف الحل)" : "Mapping Solution (revealed after Check / Reveal)") +
        '</span></div>';
      return;
    }

    const q = Math.floor(curLA / 512);
    const r = curLA % 512;
    const phys = curStart + q;

    el.innerHTML = [
      '<div class="exam-paper-head"><span>' + (isAr ? 'تحويل العنوان المنطقي في Contiguous Allocation (سلايد 22)' : 'Contiguous Logical-to-Physical Mapping (Slide 22)') + '</span></div>',
      '<math display="block"><mrow><mi>Q</mi><mo>=</mo><mrow><mo>⌊</mo><mfrac><mtext>LA</mtext><mn>512</mn></mfrac><mo>⌋</mo></mrow><mo>=</mo><mrow><mo>⌊</mo><mfrac><mn>' + curLA + '</mn><mn>512</mn></mfrac><mo>⌋</mo></mrow><mo>=</mo><mn>' + q + '</mn><mspace width="1.2em"/><mo>,</mo><mspace width="1.2em"/><mi>R</mi><mo>=</mo><mn>' + curLA + '</mn><mo>mod</mo><mn>512</mn><mo>=</mo><mn>' + r + '</mn></mrow></math>',
      '<math display="block"><mrow><mtext>Physical Block</mtext><mo>=</mo><mtext>Start</mtext><mo>+</mo><mi>Q</mi><mo>=</mo><mn>' + curStart + '</mn><mo>+</mo><mn>' + q + '</mn><mo>=</mo><mn>' + phys + '</mn><mspace width="1.2em"/><mtext>(Offset = ' + r + ' B)</mtext></mrow></math>'
    ].join("");
  }

  function render() {
    const isAr = getLang() === "ar";
    const diy = document.getElementById("f8-diy-panel");
    const prompt = document.getElementById("f8-diy-prompt");
    const log = document.getElementById("f8-log");

    renderSVG();
    renderMath();

    if (mode === "demo") {
      diy.hidden = true;
      if (method === "contiguous") {
        log.textContent = isAr
          ? "التخصيص المتجاور: الملف يبدأ من البلوك #" + curStart + " بطول " + curLen + " بلوكات. العنوان LA=" + curLA + " يقع في البلوك #" + (curStart + Math.floor(curLA / 512)) + "."
          : "Contiguous: File starts at #" + curStart + " (len " + curLen + "). LA=" + curLA + " maps directly to Block #" + (curStart + Math.floor(curLA / 512)) + ".";
      } else if (method === "linked") {
        log.textContent = isAr
          ? "التخصيص المترابط (Linked): السلسلة #2 → #5 → #9 → #12 → #14 (nil). لا تجزئة خارجية لكن الوصول العشوائي بطيء."
          : "Linked: Chain #2 → #5 → #9 → #12 → #14 (nil). Zero external fragmentation, slow direct access.";
      } else {
        log.textContent = isAr
          ? "التخصيص المفهرس (Indexed): البلوك #1 (IDX) يحتوي مؤشرات البلوكات [#4, #7, #10, #13, #15] — وصول مباشر سريع بدون تجزئة خارجية!"
          : "Indexed: Block #1 (IDX) stores pointers [#4, #7, #10, #13, #15] — fast direct access, zero external fragmentation!";
      }
    } else {
      diy.hidden = false;
      prompt.textContent = isAr
        ? "ملف مخصص بطريقة Contiguous يبدأ عند البلوك #" + curStart + " (بطول " + curLen + " بلوكات). أين يقع العنوان المنطقي LA = " + curLA + " بايت؟"
        : "A Contiguous file starts at Block #" + curStart + " (length " + curLen + "). Where does Logical Address LA = " + curLA + " bytes map?";
      if (diy.dataset.revealed !== "1") {
        log.textContent = isAr ? "اقسم LA على 512 لإيجاد Q و R، ثم اجمع Start + Q واضغط تحقق." : "Divide LA by 512 for Q and R, then compute Start + Q and click Check.";
      }
    }
  }

  function resetDiy() {
    const diy = document.getElementById("f8-diy-panel");
    if (diy) diy.dataset.revealed = "0";
    ["f8-ans-blk", "f8-ans-off"].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) { el.value = ""; el.classList.remove("is-ok", "is-bad"); }
    });
    const sc = document.getElementById("f8-diy-score");
    if (sc) sc.textContent = "";
  }

  function setMode(m) {
    mode = m;
    const bDemo = document.getElementById("f8-mode-demo");
    const bDiy = document.getElementById("f8-mode-diy");
    bDemo.setAttribute("aria-pressed", mode === "demo" ? "true" : "false");
    bDemo.classList.toggle("btn-primary", mode === "demo");
    bDiy.setAttribute("aria-pressed", mode === "diy" ? "true" : "false");
    bDiy.classList.toggle("btn-primary", mode === "diy");
    if (mode === "diy") {
      method = "contiguous";
      document.getElementById("f8-method").value = "contiguous";
    }
    resetDiy();
    render();
  }

  function init() {
    if (!document.getElementById("ch08-file-sim")) return;

    document.getElementById("f8-mode-demo").addEventListener("click", function () { setMode("demo"); });
    document.getElementById("f8-mode-diy").addEventListener("click", function () { setMode("diy"); });
    document.getElementById("f8-method").addEventListener("change", function (e) {
      method = e.target.value;
      render();
    });
    document.getElementById("f8-random").addEventListener("click", function () {
      curStart = 1 + Math.floor(Math.random() * 8);
      curLen = 4 + Math.floor(Math.random() * 4);
      curLA = 100 + Math.floor(Math.random() * (curLen * 512 - 120));
      resetDiy();
      render();
    });

    document.getElementById("f8-check").addEventListener("click", function () {
      const q = Math.floor(curLA / 512);
      const r = curLA % 512;
      const phys = curStart + q;
      const aBlk = document.getElementById("f8-ans-blk");
      const aOff = document.getElementById("f8-ans-off");
      const sc = document.getElementById("f8-diy-score");
      const log = document.getElementById("f8-log");
      const isAr = getLang() === "ar";

      const ok1 = Number(aBlk.value) === phys;
      const ok2 = Number(aOff.value) === r;
      aBlk.classList.toggle("is-ok", ok1); aBlk.classList.toggle("is-bad", !ok1);
      aOff.classList.toggle("is-ok", ok2); aOff.classList.toggle("is-bad", !ok2);

      const pts = (ok1 ? 1 : 0) + (ok2 ? 1 : 0);
      sc.textContent = pts + " / 2";
      if (pts === 2) {
        document.getElementById("f8-diy-panel").dataset.revealed = "1";
        render();
        log.textContent = isAr ? "ممتاز! 2/2 صح — التحويل الفيزيائي دقيق 100%." : "Spot on 2/2! Physical block and offset verified.";
        if (window.OS_UI) window.OS_UI.setChapterMastery("ch08", 70);
      } else {
        log.textContent = isAr ? "راجع الخانة الحمراء (تذكر: Q = ⌊LA / 512⌋ و R = LA mod 512)." : "Check red box (Q = floor(LA/512), R = LA mod 512).";
      }
    });

    document.getElementById("f8-reveal").addEventListener("click", function () {
      const q = Math.floor(curLA / 512);
      const r = curLA % 512;
      const aBlk = document.getElementById("f8-ans-blk");
      const aOff = document.getElementById("f8-ans-off");
      aBlk.value = curStart + q;
      aOff.value = r;
      aBlk.classList.remove("is-bad"); aBlk.classList.add("is-ok");
      aOff.classList.remove("is-bad"); aOff.classList.add("is-ok");
      document.getElementById("f8-diy-panel").dataset.revealed = "1";
      render();
    });

    window.addEventListener("os:lang", render);
    window.addEventListener("os:theme", render);
    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
