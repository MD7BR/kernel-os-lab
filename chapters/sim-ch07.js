/* ==========================================================================
   CPCS 361 — Ch 07 Interactive Disk Scheduling Simulator (sim-ch07.js)
   Animates FCFS, SSTF, SCAN, C-SCAN, LOOK, C-LOOK on a ruled cylinder track
   with native MathML Formula -> Substitution -> Result, Demo/DIY & Random.
   ========================================================================== */
(function () {
  "use strict";

  const PRESETS = {
    s6: { maxCyl: 199, head: 53, dir: "down", queue: [98, 183, 37, 122, 14, 124, 65, 67] },
    s13: { maxCyl: 4999, head: 143, dir: "up", queue: [130, 1750, 1022, 1509, 948, 1774, 913, 1470, 86] }
  };

  let cur = { maxCyl: 199, head: 53, dir: "down", queue: PRESETS.s6.queue.slice() };
  let algo = "SCAN";
  let mode = "demo";
  let stepIdx = 0;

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

  function computePath(algorithm, head, queue, maxCyl, dir) {
    const seq = [head];
    const q = queue.slice();

    if (algorithm === "FCFS") {
      q.forEach(function (c) { seq.push(c); });
    } else if (algorithm === "SSTF") {
      let pos = head;
      const rem = q.slice();
      while (rem.length) {
        let bestIdx = 0;
        let bestDist = Math.abs(rem[0] - pos);
        for (let i = 1; i < rem.length; i++) {
          const d = Math.abs(rem[i] - pos);
          if (d < bestDist) { bestDist = d; bestIdx = i; }
        }
        pos = rem.splice(bestIdx, 1)[0];
        seq.push(pos);
      }
    } else {
      const left = q.filter(function (c) { return c < head; }).sort(function (a, b) { return a - b; });
      const right = q.filter(function (c) { return c >= head; }).sort(function (a, b) { return a - b; });

      if (algorithm === "SCAN") {
        if (dir === "down") {
          left.slice().reverse().forEach(function (c) { seq.push(c); });
          if (right.length) { seq.push(0); right.forEach(function (c) { seq.push(c); }); }
        } else {
          right.forEach(function (c) { seq.push(c); });
          if (left.length) { seq.push(maxCyl); left.slice().reverse().forEach(function (c) { seq.push(c); }); }
        }
      } else if (algorithm === "LOOK") {
        if (dir === "down") {
          left.slice().reverse().forEach(function (c) { seq.push(c); });
          right.forEach(function (c) { seq.push(c); });
        } else {
          right.forEach(function (c) { seq.push(c); });
          left.slice().reverse().forEach(function (c) { seq.push(c); });
        }
      } else if (algorithm === "CSCAN") {
        if (dir === "up") {
          right.forEach(function (c) { seq.push(c); });
          if (left.length) { seq.push(maxCyl); seq.push(0); left.forEach(function (c) { seq.push(c); }); }
        } else {
          left.slice().reverse().forEach(function (c) { seq.push(c); });
          if (right.length) { seq.push(0); seq.push(maxCyl); right.slice().reverse().forEach(function (c) { seq.push(c); }); }
        }
      } else if (algorithm === "CLOOK") {
        if (dir === "up") {
          right.forEach(function (c) { seq.push(c); });
          left.forEach(function (c) { seq.push(c); });
        } else {
          left.slice().reverse().forEach(function (c) { seq.push(c); });
          right.slice().reverse().forEach(function (c) { seq.push(c); });
        }
      }
    }

    let total = 0;
    const hops = [];
    for (let i = 1; i < seq.length; i++) {
      const dist = Math.abs(seq[i] - seq[i - 1]);
      total += dist;
      hops.push({ from: seq[i - 1], to: seq[i], dist: dist });
    }
    return { seq: seq, hops: hops, total: total };
  }

  function renderSVG(res, visibleSteps) {
    const svg = document.getElementById("d7-svg");
    if (!svg) return;
    const p = getPalette();
    const padL = 44;
    const padR = 44;
    const trackW = 820 - padL - padR;
    const topY = 48;
    const rowH = Math.min(28, Math.max(18, Math.floor(245 / Math.max(1, res.seq.length - 1))));

    const xOf = function (c) { return Math.round(padL + (c / cur.maxCyl) * trackW); };
    const parts = [
      '<rect x="2" y="2" width="816" height="316" rx="4" fill="' + p.sheet + '" stroke="' + p.border + '" stroke-width="1.5"/>',
      // Top cylinder ruler
      '<line x1="' + padL + '" y1="' + topY + '" x2="' + (820 - padR) + '" y2="' + topY + '" stroke="' + p.ink + '" stroke-width="2"/>'
    ];

    const ticks = [0, Math.round(cur.maxCyl * 0.25), Math.round(cur.maxCyl * 0.5), Math.round(cur.maxCyl * 0.75), cur.maxCyl];
    ticks.forEach(function (t) {
      const x = xOf(t);
      parts.push('<line x1="' + x + '" y1="' + (topY - 6) + '" x2="' + x + '" y2="302" stroke="' + p.border + '" stroke-width="1" stroke-dasharray="3 4"/>');
      parts.push('<text x="' + x + '" y="30" text-anchor="middle" fill="' + p.muted + '" font-size="11.5" font-weight="700" font-family="monospace">' + t + '</text>');
    });

    // Plot visited trajectory up to visibleSteps
    const limit = Math.min(res.seq.length - 1, visibleSteps);
    for (let i = 1; i <= limit; i++) {
      const x1 = xOf(res.seq[i - 1]);
      const y1 = topY + (i - 1) * rowH;
      const x2 = xOf(res.seq[i]);
      const y2 = topY + i * rowH;
      const isLast = (i === limit);
      const col = isLast ? p.amber : p.green;
      parts.push('<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + col + '" stroke-width="' + (isLast ? 3 : 2.2) + '"/>');
    }

    for (let i = 0; i <= limit; i++) {
      const c = res.seq[i];
      const x = xOf(c);
      const y = topY + i * rowH;
      const isStart = (i === 0);
      const isCurr = (i === limit);
      const fill = isStart ? p.cyan : (isCurr ? p.amber : p.green);
      parts.push('<circle cx="' + x + '" cy="' + y + '" r="' + (isCurr ? 6.5 : 4.5) + '" fill="' + fill + '" stroke="' + p.sheet + '" stroke-width="1.5"/>');
      parts.push('<text x="' + (x + (x > 740 ? -10 : 10)) + '" y="' + (y + 4) + '" text-anchor="' + (x > 740 ? 'end' : 'start') + '" fill="' + p.ink + '" font-size="11" font-weight="800" font-family="monospace">' + c + '</text>');
    }

    svg.innerHTML = parts.join("");
  }

  function renderMathPaper(res, visibleSteps) {
    const el = document.getElementById("d7-math-paper");
    if (!el) return;
    const isAr = getLang() === "ar";
    if (mode === "diy" && visibleSteps === 0) {
      el.innerHTML = '<div class="exam-paper-head"><span>' +
        (isAr ? "ورقة المعادلات (تظهر بعد التحقق أو كشف الحل)" : "MathML Solution Trace (revealed after Check / Reveal)") +
        '</span></div>';
      return;
    }

    const limit = Math.min(res.hops.length, visibleSteps);
    const shownHops = res.hops.slice(0, limit);
    let partialSum = 0;
    const termXml = shownHops.map(function (h) {
      partialSum += h.dist;
      return '<mrow><mo>|</mo><mn>' + h.to + '</mn><mo>−</mo><mn>' + h.from + '</mn><mo>|</mo></mrow>';
    }).join('<mo>+</mo>');

    const distXml = shownHops.map(function (h) {
      return '<mn>' + h.dist + '</mn>';
    }).join('<mo>+</mo>');

    el.innerHTML = [
      '<div class="exam-paper-head">',
      '  <span>' + (isAr ? 'ورقة الحساب اليدوي — ' : 'Pen-and-Paper Trace — ') + algo + '</span>',
      '  <span style="font-family:var(--font-mono);color:var(--green-ink);">' + partialSum + ' cylinders</span>',
      '</div>',
      '<math display="block"><mrow><mtext>Total</mtext><mo>=</mo><munderover><mo>∑</mo><mrow><mi>k</mi><mo>=</mo><mn>1</mn></mrow><mi>n</mi></munderover><mrow><mo>|</mo><msub><mi>c</mi><mi>k</mi></msub><mo>−</mo><msub><mi>c</mi><mrow><mi>k</mi><mo>−</mo><mn>1</mn></mrow></msub><mo>|</mo></mrow></mrow></math>',
      (shownHops.length
        ? '<math display="block"><mrow><mo>=</mo>' + termXml + '</mrow></math>' +
          '<math display="block"><mrow><mo>=</mo>' + distXml + '<mo>=</mo><mn>' + partialSum + '</mn><mspace width="0.4em"/><mtext>cylinders</mtext></mrow></math>'
        : '<p style="margin:0;font-size:0.88rem;color:var(--ink-muted);">' + (isAr ? 'اضغط الخطوة التالية أو عرض المسار كامل لرؤية التعويض.' : 'Click Next Hop or Show Full Path to see substitution.') + '</p>')
    ].join("");
  }

  function render() {
    const res = computePath(algo, cur.head, cur.queue, cur.maxCyl, cur.dir);
    const isAr = getLang() === "ar";
    const info = document.getElementById("d7-info-bar");
    const badge = document.getElementById("d7-step-badge");
    const log = document.getElementById("d7-log");
    const demoCtrls = document.getElementById("d7-demo-controls");
    const diyPanel = document.getElementById("d7-diy-panel");

    if (info) {
      info.innerHTML =
        '<strong>Range:</strong> 0–' + cur.maxCyl +
        ' &nbsp;|&nbsp; <strong>Head:</strong> ' + cur.head +
        ' &nbsp;|&nbsp; <strong>Dir:</strong> ' + (cur.dir === "down" ? "← 0" : "→ " + cur.maxCyl) +
        ' &nbsp;|&nbsp; <strong>Queue:</strong> [' + cur.queue.join(", ") + ']';
    }

    const vis = mode === "demo" ? stepIdx : (diyPanel && diyPanel.dataset.revealed === "1" ? res.hops.length : 0);
    renderSVG(res, vis);
    renderMathPaper(res, vis);

    if (mode === "demo") {
      demoCtrls.hidden = false;
      diyPanel.hidden = true;
      badge.textContent = stepIdx + " / " + res.hops.length;
      if (stepIdx === 0) {
        log.textContent = isAr
          ? "نبدأ من الأسطوانة " + cur.head + ". اضغط «الخطوة التالية» أو «عرض المسار كامل»."
          : "Starting at cylinder " + cur.head + ". Click Next Hop or Show Full Path.";
      } else {
        const h = res.hops[stepIdx - 1];
        log.textContent = isAr
          ? "الخطوة " + stepIdx + ": انتقال الرأس من " + h.from + " إلى " + h.to + " (مسافة = " + h.dist + " أسطوانة)."
          : "Hop " + stepIdx + ": head moves " + h.from + " → " + h.to + " (distance = " + h.dist + " cylinders).";
      }
    } else {
      demoCtrls.hidden = true;
      diyPanel.hidden = false;
      if (diyPanel.dataset.revealed !== "1") {
        log.textContent = isAr
          ? "احسب بالورقة والقلم أول أسطوانة يزورها الرأس + المجموع الكلي لخوارزمية " + algo + " ثم اضغط تحقق."
          : "Compute the first visited cylinder and Total Head Movement for " + algo + ", then click Check Answer.";
      }
    }
  }

  function resetDiy() {
    const p = document.getElementById("d7-diy-panel");
    if (p) p.dataset.revealed = "0";
    ["d7-ans-next", "d7-ans-total"].forEach(function (id) {
      const el = document.getElementById(id);
      if (el) { el.value = ""; el.classList.remove("is-ok", "is-bad"); }
    });
    const sc = document.getElementById("d7-diy-score");
    if (sc) sc.textContent = "";
  }

  function setMode(m) {
    mode = m;
    const bDemo = document.getElementById("d7-mode-demo");
    const bDiy = document.getElementById("d7-mode-diy");
    bDemo.setAttribute("aria-pressed", mode === "demo" ? "true" : "false");
    bDemo.classList.toggle("btn-primary", mode === "demo");
    bDiy.setAttribute("aria-pressed", mode === "diy" ? "true" : "false");
    bDiy.classList.toggle("btn-primary", mode === "diy");
    resetDiy();
    render();
  }

  function init() {
    if (!document.getElementById("ch07-disk-sim")) return;

    const algoSel = document.getElementById("d7-algo");
    const dirSel = document.getElementById("d7-dir");

    document.getElementById("d7-mode-demo").addEventListener("click", function () { setMode("demo"); });
    document.getElementById("d7-mode-diy").addEventListener("click", function () { setMode("diy"); });

    algoSel.addEventListener("change", function () {
      algo = algoSel.value;
      stepIdx = computePath(algo, cur.head, cur.queue, cur.maxCyl, cur.dir).hops.length;
      resetDiy();
      render();
    });
    dirSel.addEventListener("change", function () {
      cur.dir = dirSel.value;
      stepIdx = computePath(algo, cur.head, cur.queue, cur.maxCyl, cur.dir).hops.length;
      resetDiy();
      render();
    });

    document.getElementById("d7-preset-s6").addEventListener("click", function () {
      cur = { maxCyl: 199, head: 53, dir: "down", queue: PRESETS.s6.queue.slice() };
      dirSel.value = cur.dir;
      stepIdx = computePath(algo, cur.head, cur.queue, cur.maxCyl, cur.dir).hops.length;
      resetDiy();
      render();
    });

    document.getElementById("d7-preset-s13").addEventListener("click", function () {
      cur = { maxCyl: 4999, head: 143, dir: "up", queue: PRESETS.s13.queue.slice() };
      dirSel.value = cur.dir;
      stepIdx = computePath(algo, cur.head, cur.queue, cur.maxCyl, cur.dir).hops.length;
      resetDiy();
      render();
    });

    document.getElementById("d7-random").addEventListener("click", function () {
      const set = new Set();
      while (set.size < 7) set.add(10 + Math.floor(Math.random() * 180));
      cur = {
        maxCyl: 199,
        head: 30 + Math.floor(Math.random() * 130),
        dir: Math.random() < 0.5 ? "down" : "up",
        queue: Array.from(set)
      };
      dirSel.value = cur.dir;
      stepIdx = mode === "demo" ? computePath(algo, cur.head, cur.queue, cur.maxCyl, cur.dir).hops.length : 0;
      resetDiy();
      render();
    });

    document.getElementById("d7-prev").addEventListener("click", function () { if (stepIdx > 0) stepIdx -= 1; render(); });
    document.getElementById("d7-next").addEventListener("click", function () {
      const res = computePath(algo, cur.head, cur.queue, cur.maxCyl, cur.dir);
      if (stepIdx < res.hops.length) stepIdx += 1;
      render();
    });
    document.getElementById("d7-all").addEventListener("click", function () {
      stepIdx = computePath(algo, cur.head, cur.queue, cur.maxCyl, cur.dir).hops.length;
      render();
    });

    document.getElementById("d7-check").addEventListener("click", function () {
      const res = computePath(algo, cur.head, cur.queue, cur.maxCyl, cur.dir);
      const aNext = document.getElementById("d7-ans-next");
      const aTot = document.getElementById("d7-ans-total");
      const sc = document.getElementById("d7-diy-score");
      const log = document.getElementById("d7-log");
      const isAr = getLang() === "ar";

      const ok1 = Number(aNext.value) === res.seq[1];
      const ok2 = Number(aTot.value) === res.total;
      aNext.classList.toggle("is-ok", ok1); aNext.classList.toggle("is-bad", !ok1);
      aTot.classList.toggle("is-ok", ok2); aTot.classList.toggle("is-bad", !ok2);

      const pts = (ok1 ? 1 : 0) + (ok2 ? 1 : 0);
      sc.textContent = pts + " / 2";
      if (pts === 2) {
        document.getElementById("d7-diy-panel").dataset.revealed = "1";
        render();
        log.textContent = isAr ? "ممتاز! 2/2 صح — المسار والمجموع الكلي دقيق 100%." : "Perfect 2/2! First hop and total movement verified.";
        if (window.OS_UI) window.OS_UI.setChapterMastery("ch07", 70);
      } else {
        log.textContent = isAr ? "راجع الخانة الحمراء (انتبه لاتجاه الرأس ولمس الطرف في SCAN/C-SCAN)." : "Check the red box (watch direction and boundary rules).";
      }
    });

    document.getElementById("d7-reveal").addEventListener("click", function () {
      const res = computePath(algo, cur.head, cur.queue, cur.maxCyl, cur.dir);
      const aNext = document.getElementById("d7-ans-next");
      const aTot = document.getElementById("d7-ans-total");
      aNext.value = res.seq[1];
      aTot.value = res.total;
      aNext.classList.remove("is-bad"); aNext.classList.add("is-ok");
      aTot.classList.remove("is-bad"); aTot.classList.add("is-ok");
      document.getElementById("d7-diy-panel").dataset.revealed = "1";
      render();
    });

    // Start Demo showing full Slide 6 SCAN trace immediately
    stepIdx = computePath(algo, cur.head, cur.queue, cur.maxCyl, cur.dir).hops.length;
    window.addEventListener("os:lang", render);
    window.addEventListener("os:theme", render);
    render();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
