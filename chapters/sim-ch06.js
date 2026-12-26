/* ==========================================================================
   CPCS 361 — Chapter 06 Simulator: Pen-and-Paper Page Replacement (FIFO/OPT/LRU)
   Includes Belady's Anomaly preset (3 vs 4 frames), DIY Fault/Hit Check & Random
   ========================================================================== */
(function () {
  "use strict";

  const isAr = () => (window.OS_UI ? window.OS_UI.getLang() === "ar" : true);

  let algo = "fifo"; // "fifo" | "opt" | "lru"
  let mode = "demo"; // "demo" | "diy"
  let numFrames = 3;
  let refStr = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2];

  function simulate(ref, framesCount, alg) {
    const frames = Array(framesCount).fill(null);
    const fifoQueue = [];
    const lastUsed = new Map();
    const cols = [];
    let faults = 0, hits = 0;

    ref.forEach((page, step) => {
      const idx = frames.indexOf(page);
      let isFault = false;
      let changedSlot = -1;
      let victim = null;

      if (idx !== -1) {
        hits++;
        lastUsed.set(page, step);
      } else {
        isFault = true;
        faults++;
        const emptyIdx = frames.indexOf(null);
        if (emptyIdx !== -1) {
          frames[emptyIdx] = page;
          changedSlot = emptyIdx;
          fifoQueue.push(emptyIdx);
        } else if (alg === "fifo") {
          const slot = fifoQueue.shift();
          victim = frames[slot];
          frames[slot] = page;
          changedSlot = slot;
          fifoQueue.push(slot);
        } else if (alg === "lru") {
          let lruSlot = 0, oldest = Infinity;
          frames.forEach((pg, s) => {
            const lu = lastUsed.has(pg) ? lastUsed.get(pg) : -1;
            if (lu < oldest) { oldest = lu; lruSlot = s; }
          });
          victim = frames[lruSlot];
          frames[lruSlot] = page;
          changedSlot = lruSlot;
        } else {
          // Optimal: pick frame whose page is used farthest in future (or never)
          let optSlot = 0, farthest = -1;
          frames.forEach((pg, s) => {
            const nxt = ref.indexOf(pg, step + 1);
            const dist = nxt === -1 ? Infinity : nxt;
            if (dist > farthest) { farthest = dist; optSlot = s; }
          });
          victim = frames[optSlot];
          frames[optSlot] = page;
          changedSlot = optSlot;
        }
        lastUsed.set(page, step);
      }

      cols.push({
        page,
        snap: frames.slice(),
        isFault,
        changedSlot,
        victim
      });
    });

    return { cols, faults, hits };
  }

  function render() {
    const paper = document.getElementById("pr-paper");
    const log = document.getElementById("pr-log");
    const hint = document.getElementById("pr-hint");
    const fBtn = document.getElementById("pr-frames-toggle");
    if (!paper) return;

    document.querySelectorAll("[data-pr-algo]").forEach(b => b.setAttribute("aria-pressed", b.getAttribute("data-pr-algo") === algo ? "true" : "false"));
    document.getElementById("pr-mode-demo")?.setAttribute("aria-pressed", mode === "demo" ? "true" : "false");
    document.getElementById("pr-mode-diy")?.setAttribute("aria-pressed", mode === "diy" ? "true" : "false");
    if (fBtn) fBtn.textContent = isAr() ? `الإطارات: ${numFrames}` : `Frames: ${numFrames}`;

    const res = simulate(refStr, numFrames, algo);
    const faultRate = Math.round((res.faults / refStr.length) * 100);

    if (hint) {
      hint.textContent = mode === "demo"
        ? (isAr() ? "بدّل بين FIFO و Optimal و LRU أو اضغط «فخ Belady» ثم بدّل الإطارات بين 3 و 4 وشوف كيف تزيد الأخطاء في FIFO!" : "Switch between FIFO, OPT, and LRU, or click Belady Preset and toggle 3 ↔ 4 frames to see FIFO faults jump from 9 to 10!")
        : (isAr() ? "جرّب بيدك: تتبع سلسلة الصفحات بالورقة والقلم ثم أدخل إجمالي الـ Page Faults و Hits واضغط تحقق!" : "DIY Mode: Trace the reference string on paper, then enter total Page Faults and Hits and click Check!");
    }

    const headCols = refStr.map(p => `<th>${p}</th>`).join("");
    let frameRows = "";
    for (let f = 0; f < numFrames; f++) {
      frameRows += `<tr><td><strong>F${f}</strong></td>`;
      res.cols.forEach(c => {
        if (mode === "diy") {
          frameRows += `<td>?</td>`;
        } else {
          const val = c.snap[f] === null ? "—" : c.snap[f];
          const cls = c.isFault && c.changedSlot === f ? "is-new" : "";
          frameRows += `<td class="${cls}">${val}</td>`;
        }
      });
      frameRows += `</tr>`;
    }

    const statusRow = `<tr><td><strong>H/F</strong></td>${res.cols.map(c =>
      mode === "diy"
        ? `<td>?</td>`
        : `<td class="${c.isFault ? "is-fault" : "is-hit"}">${c.isFault ? "F" : "✓"}</td>`
    ).join("")}</tr>`;

    const summaryHtml = mode === "demo"
      ? `<math display="block">
          <mtext>Total Faults (${algo.toUpperCase()})</mtext><mo>=</mo><mn>${res.faults}</mn>
          <mspace width="1.2em"/>
          <mtext>Hits</mtext><mo>=</mo><mn>${res.hits}</mn>
          <mspace width="1.2em"/>
          <mtext>Fault Rate</mtext><mo>=</mo><mfrac><mn>${res.faults}</mn><mn>${refStr.length}</mn></mfrac><mo>=</mo><mn>${faultRate}%</mn>
        </math>`
      : `<div class="pr-diy-bar">
          <label><strong>${isAr() ? "إجمالي Page Faults:" : "Total Page Faults:"}</strong> <input type="number" id="pr-in-f" style="width:90px;" placeholder="?" /></label>
          <label><strong>${isAr() ? "إجمالي Hits:" : "Total Hits:"}</strong> <input type="number" id="pr-in-h" style="width:90px;" placeholder="?" /></label>
          <button type="button" class="btn btn-primary" id="pr-diy-check">${isAr() ? "تحقق من الحل" : "Check Answer"}</button>
        </div>`;

    paper.innerHTML = `
      <div class="exam-paper-head">
        <span>PAGE REPLACEMENT · ${algo.toUpperCase()} (${numFrames} FRAMES)</span>
        <span>Ref Len = ${refStr.length}</span>
      </div>
      <div class="table-scroll">
        <table class="spec-table pr-tbl">
          <thead><tr><th>Ref</th>${headCols}</tr></thead>
          <tbody>${frameRows}${statusRow}</tbody>
        </table>
      </div>
      ${summaryHtml}
    `;

    if (mode === "diy") {
      paper.querySelector("#pr-diy-check")?.addEventListener("click", () => {
        const fEl = document.getElementById("pr-in-f");
        const hEl = document.getElementById("pr-in-h");
        const okF = fEl.value.trim() !== "" && Number(fEl.value) === res.faults;
        const okH = hEl.value.trim() !== "" && Number(hEl.value) === res.hits;
        fEl.classList.toggle("is-ok", okF); fEl.classList.toggle("is-bad", !okF);
        hEl.classList.toggle("is-ok", okH); hEl.classList.toggle("is-bad", !okH);
        log.textContent = (okF && okH)
          ? (isAr() ? `✓ ممتاز! ${res.faults} Page Faults و ${res.hits} Hits في ${algo.toUpperCase()}!` : `✓ Spot on! ${res.faults} Page Faults and ${res.hits} Hits under ${algo.toUpperCase()}!`)
          : (isAr() ? `راجع الخانات الحمراء — تذكر مجموع Faults + Hits = ${refStr.length}!` : `Check the red boxes — remember Faults + Hits = ${refStr.length}!`);
      });
      log.textContent = isAr() ? "احسب عدد الـ Page Faults و الـ Hits ثم اضغط تحقق." : "Compute total Page Faults and Hits, then click Check.";
    } else {
      log.textContent = isAr()
        ? `في ${algo.toUpperCase()} مع ${numFrames} إطارات: حصل ${res.faults} Page Faults و ${res.hits} Hits (نسبة الخطأ ${faultRate}%).`
        : `Under ${algo.toUpperCase()} with ${numFrames} frames: ${res.faults} Page Faults and ${res.hits} Hits (${faultRate}% fault rate).`;
    }
  }

  document.querySelectorAll("[data-pr-algo]").forEach(btn => {
    btn.addEventListener("click", () => { algo = btn.getAttribute("data-pr-algo"); render(); });
  });
  document.getElementById("pr-mode-demo")?.addEventListener("click", () => { mode = "demo"; render(); });
  document.getElementById("pr-mode-diy")?.addEventListener("click", () => { mode = "diy"; render(); });
  document.getElementById("pr-frames-toggle")?.addEventListener("click", () => {
    numFrames = numFrames === 3 ? 4 : 3;
    render();
  });
  document.getElementById("pr-belady")?.addEventListener("click", () => {
    algo = "fifo";
    refStr = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
    mode = "demo";
    render();
  });
  document.getElementById("pr-rand")?.addEventListener("click", () => {
    refStr = Array.from({ length: 12 }, () => Math.floor(Math.random() * 6));
    render();
  });

  window.addEventListener("os:lang", render);
  window.addEventListener("os:theme", render);
  render();
})();
