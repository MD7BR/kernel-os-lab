/* ==========================================================================
   CPCS 361 · Chapter 03 Simulator: Blocking Semaphore Execution Tracer
   ========================================================================== */
(function () {
  "use strict";

  const isEn = () => (window.OS_UI ? window.OS_UI.getLang() === "en" : false);
  const T = (ar, en) => (isEn() ? en : ar);
  const pal = () => (window.OS_UI ? window.OS_UI.getPalette() : {
    bg: "#101514", sheet: "#161d1c", card: "#1d2624", inset: "#0b100f",
    border: "#485954", ink: "#e6ecea", muted: "#a1b0ab",
    green: "#22c55e", amber: "#f59e0b", red: "#ef4444", cyan: "#38bdf8"
  });

  let sem = {
    mode: "demo",
    initVal: 2,
    val: 2,
    nextPid: 1,
    inside: [],
    blocked: [],
    diyQ: null
  };

  function makeDiy() {
    const s0 = 1 + Math.floor(Math.random() * 6);
    const pOps = 3 + Math.floor(Math.random() * 8);
    const vOps = 1 + Math.floor(Math.random() * 6);
    const ans = s0 - pOps + vOps;
    sem.diyQ = { s0, pOps, vOps, ans };
  }

  function render() {
    const p = pal();
    const meters = document.getElementById("sem-meters");
    const svg = document.getElementById("sem-svg");
    const ux = document.getElementById("sem-ux-bar");
    const demoCtrls = document.getElementById("sem-demo-ctrls");
    const diyBar = document.getElementById("sem-diy-bar");
    const log = document.getElementById("sem-log");
    if (!meters || !svg) return;

    if (demoCtrls) demoCtrls.hidden = sem.mode !== "demo";
    if (diyBar) diyBar.hidden = sem.mode !== "diy";

    if (ux) {
      ux.textContent = sem.mode === "demo"
        ? T("كيف تستخدم المحاكي: اضغط wait(S) لإدخال عملية (ولاحظ تحوّل S لسالب وحجب العمليات!) ثم اضغط signal(S) لإيقاظ أول عملية منتظرة.", "How to use: Click wait(S) to enter CS (watch S go negative & block processes!) and signal(S) to wake the first blocked process.")
        : T("وضع التدريب (جرّب بيدك): احسب القيمة النهائية للسيمافور باستخدام القانون S_final = S₀ − P + V واختر الجواب الصح!", "DIY Mode: Compute the final semaphore value using S_final = S₀ − P + V and pick the right answer!");
    }

    const negCls = sem.val < 0 ? " is-neg" : "";
    meters.innerHTML = `
      <div class="sem-meter${negCls}"><span>S.value</span><strong>${sem.val}</strong></div>
      <div class="sem-meter"><span>${T("داخل القسم الحرج", "In Critical Section")}</span><strong style="color:var(--green-ink);">${sem.inside.length}</strong></div>
      <div class="sem-meter"><span>${T("محجوبة في الطابور", "Blocked in Queue")}</span><strong style="color:var(--amber-ink);">${sem.blocked.length}</strong></div>
    `;

    // Render live SVG showing Critical Section box vs Blocked Waiting Queue
    let s = `<rect x="8" y="10" width="336" height="170" rx="4" fill="${p.sheet}" stroke="${p.green}" stroke-width="1.8"/>`;
    s += `<text x="176" y="32" text-anchor="middle" fill="${p.green}" font-family="ui-monospace, monospace" font-size="11.5" font-weight="800">CRITICAL SECTION (Active: ${sem.inside.length}/${sem.initVal})</text>`;
    sem.inside.forEach((pid, i) => {
      const x = 28 + (i % 4) * 76;
      const y = 54 + Math.floor(i / 4) * 52;
      s += `<rect x="${x}" y="${y}" width="64" height="38" rx="4" fill="${p.green}" fill-opacity="0.22" stroke="${p.green}" stroke-width="1.8"/>`;
      s += `<text x="${x + 32}" y="${y + 23}" text-anchor="middle" fill="${p.ink}" font-family="ui-monospace, monospace" font-size="12" font-weight="800">${pid}</text>`;
    });

    s += `<rect x="376" y="10" width="336" height="170" rx="4" fill="${p.sheet}" stroke="${sem.blocked.length ? p.red : p.amber}" stroke-width="1.8"/>`;
    s += `<text x="544" y="32" text-anchor="middle" fill="${sem.blocked.length ? p.red : p.amber}" font-family="ui-monospace, monospace" font-size="11.5" font-weight="800">BLOCKED WAITING QUEUE (|S| = ${sem.blocked.length})</text>`;
    sem.blocked.forEach((pid, i) => {
      const x = 396 + (i % 4) * 76;
      const y = 54 + Math.floor(i / 4) * 52;
      s += `<rect x="${x}" y="${y}" width="64" height="38" rx="4" fill="${p.red}" fill-opacity="0.22" stroke="${p.red}" stroke-width="1.8"/>`;
      s += `<text x="${x + 32}" y="${y + 23}" text-anchor="middle" fill="${p.ink}" font-family="ui-monospace, monospace" font-size="12" font-weight="800">${pid}</text>`;
    });
    svg.innerHTML = s;

    if (sem.mode === "diy") {
      if (!sem.diyQ) makeDiy();
      const q = sem.diyQ;
      const choices = Array.from(new Set([q.ans, q.ans + 2, q.ans - 2, q.s0 + q.pOps - q.vOps])).sort((a, b) => a - b);
      diyBar.innerHTML = `<div style="width:100%; font-weight:700; color:var(--amber-ink);">${T(
        `تحدي DIY: سيمافور بدأ بقيمة <code>S₀ = ${q.s0}</code>، ثم تنفذت <code>${q.pOps} wait (P)</code> و <code>${q.vOps} signal (V)</code>. كم <code>S.value</code> النهائية؟`,
        `DIY: Semaphore starts at <code>S₀ = ${q.s0}</code>, followed by <code>${q.pOps} wait (P)</code> and <code>${q.vOps} signal (V)</code>. Final <code>S.value</code>?`
      )}</div>` + choices.map(c => `<button type="button" class="btn" data-sem-ans="${c}" style="font-family:var(--font-mono);">${c}</button>`).join("");
      diyBar.querySelectorAll("[data-sem-ans]").forEach(btn => {
        btn.addEventListener("click", () => {
          const picked = parseInt(btn.getAttribute("data-sem-ans"), 10);
          const ok = picked === q.ans;
          log.innerHTML = ok
            ? `<span style="color:var(--green-ink); font-weight:700;">✓ ${T(`كفو! ${q.s0} − ${q.pOps} + ${q.vOps} = ${q.ans}${q.ans < 0 ? ` (يعني ${Math.abs(q.ans)} عمليات محجوبة!)` : ""}. اضغط 🎲 لتحدي ثاني.`, `Correct! ${q.s0} − ${q.pOps} + ${q.vOps} = ${q.ans}. Click 🎲 for another.`)}</span>`
            : `<span style="color:var(--red-ink); font-weight:700;">✗ ${T(`احسبها بالقانون: S₀ − P + V = ${q.s0} − ${q.pOps} + ${q.vOps} = ${q.ans}.`, `Use S₀ − P + V = ${q.s0} − ${q.pOps} + ${q.vOps} = ${q.ans}.`)}</span>`;
        });
      });
    }
  }

  function doWait() {
    const pid = "P" + sem.nextPid++;
    sem.val -= 1;
    const log = document.getElementById("sem-log");
    if (sem.val < 0) {
      sem.blocked.push(pid);
      if (log) log.innerHTML = `<span style="color:var(--red-ink); font-weight:700;">wait(S) by ${pid}</span> → <code>S.value = ${sem.val} (&lt; 0)</code> · ${T(`العملية ${pid} انحجبت في طابور الانتظار!`, `Process ${pid} BLOCKED in waiting queue!`)}`;
    } else {
      sem.inside.push(pid);
      if (log) log.innerHTML = `<span style="color:var(--green-ink); font-weight:700;">wait(S) by ${pid}</span> → <code>S.value = ${sem.val}</code> · ${T(`العملية ${pid} دخلت القسم الحرج بنجاح.`, `Process ${pid} entered Critical Section.`)}`;
    }
    render();
  }

  function doSignal() {
    const log = document.getElementById("sem-log");
    if (!sem.inside.length && !sem.blocked.length) {
      if (log) log.textContent = T("ما فيه عملية داخل القسم الحرج تسوي signal(S) — اضغط wait(S) أولا.", "No process inside CS to call signal(S) — click wait(S) first.");
      return;
    }
    const exiting = sem.inside.shift() || "P?";
    sem.val += 1;
    if (sem.val <= 0 && sem.blocked.length) {
      const woken = sem.blocked.shift();
      sem.inside.push(woken);
      if (log) log.innerHTML = `<span style="color:var(--cyan-ink); font-weight:700;">signal(S) by ${exiting}</span> → <code>S.value = ${sem.val} (≤ 0)</code> · ${T(`أيقظ العملية ${woken} من الطابور ودخلها القسم الحرج!`, `Woke ${woken} from blocked queue into CS!`)}`;
    } else {
      if (log) log.innerHTML = `<span style="color:var(--cyan-ink); font-weight:700;">signal(S) by ${exiting}</span> → <code>S.value = ${sem.val}</code> · ${T("خرجت العملية وتوفرت خانة جديدة.", "Process exited; semaphore incremented.")}`;
    }
    render();
  }

  function reset() {
    sem.val = sem.initVal;
    sem.nextPid = 1;
    sem.inside = [];
    sem.blocked = [];
    const log = document.getElementById("sem-log");
    if (log) log.textContent = T(`السيمافور جاهز بقيمة S = ${sem.initVal}. اضغط wait(S) لمحاكاة دخول العمليات.`, `Semaphore initialized to S = ${sem.initVal}. Click wait(S) to simulate processes entering.`);
    render();
  }

  document.getElementById("sem-mode-demo")?.addEventListener("click", () => {
    sem.mode = "demo";
    document.getElementById("sem-mode-demo").setAttribute("aria-pressed", "true");
    document.getElementById("sem-mode-diy").setAttribute("aria-pressed", "false");
    reset();
  });
  document.getElementById("sem-mode-diy")?.addEventListener("click", () => {
    sem.mode = "diy";
    document.getElementById("sem-mode-diy").setAttribute("aria-pressed", "true");
    document.getElementById("sem-mode-demo").setAttribute("aria-pressed", "false");
    makeDiy();
    render();
  });
  document.getElementById("sem-wait-btn")?.addEventListener("click", doWait);
  document.getElementById("sem-sig-btn")?.addEventListener("click", doSignal);
  document.getElementById("sem-init-btn")?.addEventListener("click", () => {
    sem.initVal = sem.initVal === 1 ? 2 : (sem.initVal === 2 ? 3 : 1);
    reset();
  });
  document.getElementById("sem-reset-btn")?.addEventListener("click", reset);
  document.getElementById("sem-rand-btn")?.addEventListener("click", () => {
    sem.mode = "diy";
    document.getElementById("sem-mode-diy").setAttribute("aria-pressed", "true");
    document.getElementById("sem-mode-demo").setAttribute("aria-pressed", "false");
    makeDiy();
    render();
  });

  window.addEventListener("os:lang", render);
  window.addEventListener("os:theme", render);
  reset();
})();
