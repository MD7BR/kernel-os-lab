/* ==========================================================================
   CPCS 361 · Chapter 01 Simulator: 5-State Process Lifecycle & Context Switch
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

  const STATES = [
    { id: "New", x: 82, y: 80, col: "muted" },
    { id: "Ready", x: 266, y: 80, col: "amber" },
    { id: "Running", x: 474, y: 80, col: "green" },
    { id: "Terminated", x: 656, y: 80, col: "red" },
    { id: "Waiting", x: 370, y: 212, col: "cyan" }
  ];

  const EDGES = [
    { id: "e1", from: "New", to: "Ready", ev: "admit", label: "admitted", pc: "0x0100", modeBit: 0, ctx: false },
    { id: "e2", from: "Ready", to: "Running", ev: "dispatch", label: "scheduler dispatch", pc: "0x0104", modeBit: 1, ctx: true },
    { id: "e3", from: "Running", to: "Ready", ev: "interrupt", label: "interrupt / timeout", pc: "0x0118", modeBit: 0, ctx: true },
    { id: "e4", from: "Running", to: "Waiting", ev: "io_wait", label: "I/O or event wait", pc: "0x0120", modeBit: 0, ctx: true },
    { id: "e5", from: "Waiting", to: "Ready", ev: "io_done", label: "I/O or event complete", pc: "0x0120", modeBit: 0, ctx: false },
    { id: "e6", from: "Running", to: "Terminated", ev: "exit", label: "exit()", pc: "0x01FF", modeBit: 0, ctx: false }
  ];

  const AUTO_SEQ = ["admit", "dispatch", "io_wait", "io_done", "dispatch", "interrupt", "dispatch", "exit"];

  let st = {
    mode: "demo",
    cur: "New",
    pc: "0x0000",
    modeBit: 0,
    ctxSwitches: 0,
    lastEdge: null,
    playing: false,
    autoIdx: 0,
    timer: null,
    raf: null,
    diyQ: null
  };

  function stopPlay() {
    st.playing = false;
    if (st.timer) { clearTimeout(st.timer); st.timer = null; }
    const pb = document.getElementById("p1-play-btn");
    if (pb) pb.innerHTML = '<span class="ar-only">▶ تشغيل تلقائي</span><span class="en-only">▶ Auto-Run</span>';
  }

  function stateColor(cKey, p) {
    if (cKey === "green") return p.green;
    if (cKey === "amber") return p.amber;
    if (cKey === "cyan") return p.cyan;
    if (cKey === "red") return p.red;
    return p.muted;
  }

  function makeDiyQ() {
    const e = EDGES[Math.floor(Math.random() * EDGES.length)];
    st.cur = e.from;
    st.diyQ = e;
  }

  function edgePath(sMap, e) {
    const a = sMap[e.from], b = sMap[e.to];
    if (e.id === "e2") return { d: `M ${a.x + 56} ${a.y - 10} Q 370 40 ${b.x - 56} ${b.y - 10}`, lx: 370, ly: 48 };
    if (e.id === "e3") return { d: `M ${a.x - 56} ${a.y + 10} Q 370 120 ${b.x + 56} ${b.y + 10}`, lx: 370, ly: 118 };
    if (e.id === "e4") return { d: `M ${a.x} ${a.y + 24} Q 466 196 ${b.x + 56} ${b.y}`, lx: 486, ly: 174 };
    if (e.id === "e5") return { d: `M ${a.x - 56} ${a.y} Q 272 196 ${b.x} ${b.y + 24}`, lx: 254, ly: 174 };
    const x1 = a.x + 56, x2 = b.x - 56;
    return { d: `M ${x1} ${a.y} L ${x2} ${b.y}`, lx: (x1 + x2) / 2, ly: a.y - 14 };
  }

  function render(animEdgeId) {
    const p = pal();
    const svg = document.getElementById("p1-svg");
    const pcb = document.getElementById("p1-pcb");
    const evBar = document.getElementById("p1-events");
    const log = document.getElementById("p1-log");
    const ux = document.getElementById("p1-ux-bar");
    if (!svg || !pcb || !evBar) return;
    if (st.raf) { cancelAnimationFrame(st.raf); st.raf = null; }

    if (ux) {
      ux.textContent = st.mode === "demo"
        ? T("كيف تستخدم المحاكي: اضغط أزرار أحداث النواة تحت الرسمة (أو «▶ تشغيل تلقائي») لمتابعة انتقال العملية وتحديث سجلات PCB.", "How to use: Click kernel event buttons below (or '▶ Auto-Run') to watch the process transition & PCB update live.")
        : T("وضع التدريب (جرّب بيدك): اقرأ الحالة الحالية والحدث، ثم اختر الحالة التالية من الأزرار تحت أو اضغط مربعها مباشرة!", "DIY Mode: Read the current state & kernel event, then pick the next state button below OR click its box on the diagram!");
    }

    pcb.innerHTML = `
      <div class="pcb-cell"><span>PID</span><strong>P1 (0x04A2)</strong></div>
      <div class="pcb-cell"><span>Process State</span><strong>${st.cur}</strong></div>
      <div class="pcb-cell"><span>Program Counter (PC)</span><strong>${st.pc}</strong></div>
      <div class="pcb-cell"><span>Mode Bit</span><strong style="color:${st.modeBit === 0 ? "var(--cyan-ink)" : "var(--green-ink)"};">${st.modeBit} (${st.modeBit === 0 ? "Kernel" : "User"})</strong></div>
      <div class="pcb-cell"><span>Context Switches</span><strong style="color:var(--amber-ink);">${st.ctxSwitches}</strong></div>
    `;

    const sMap = {};
    STATES.forEach(s => { sMap[s.id] = s; });

    let html = `<defs>
      <marker id="p1-arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M 0 1 L 10 5 L 0 9 z" fill="${p.muted}"/></marker>
      <marker id="p1-arr-hi" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M 0 1 L 10 5 L 0 9 z" fill="${p.green}"/></marker>
    </defs>`;

    EDGES.forEach(e => {
      const g = edgePath(sMap, e);
      const isLast = e.id === st.lastEdge;
      html += `<path id="p1-edge-${e.id}" d="${g.d}" fill="none" stroke="${isLast ? p.green : p.muted}" stroke-width="${isLast ? 3 : 1.7}" marker-end="url(#${isLast ? "p1-arr-hi" : "p1-arr"})"/>`;
      html += `<text x="${g.lx}" y="${g.ly}" text-anchor="middle" fill="${isLast ? p.green : p.ink}" font-family="ui-monospace, monospace" font-size="9.5" font-weight="700">${e.label}</text>`;
    });

    STATES.forEach(s => {
      const isCur = s.id === st.cur;
      const col = stateColor(s.col, p);
      const cls = st.mode === "diy" ? "os-state-node is-clickable" : "os-state-node";
      const dash = (st.mode === "diy" && !isCur) ? ' stroke-dasharray="5 3"' : "";
      html += `<g class="${cls}" data-state="${s.id}">`;
      html += `<rect x="${s.x - 56}" y="${s.y - 24}" width="112" height="48" rx="4" fill="${isCur ? col : p.sheet}" fill-opacity="${isCur ? 0.24 : 1}" stroke="${isCur ? col : p.border}" stroke-width="${isCur ? 2.8 : 1.7}"${dash}/>`;
      html += `<text x="${s.x}" y="${s.y + 4}" text-anchor="middle" fill="${p.ink}" font-family="ui-monospace, monospace" font-size="12" font-weight="800">${s.id}</text>`;
      html += `</g>`;
    });

    html += `<circle id="p1-tok" cx="0" cy="0" r="7" fill="${p.green}" stroke="${p.inset}" stroke-width="2" visibility="hidden"/>`;
    svg.innerHTML = html;

    if (animEdgeId) {
      const pathEl = document.getElementById(`p1-edge-${animEdgeId}`);
      const tok = document.getElementById("p1-tok");
      if (pathEl && tok) {
        const len = pathEl.getTotalLength();
        tok.setAttribute("visibility", "visible");
        const t0 = performance.now();
        const dur = 500;
        const ease = u => 1 - Math.pow(1 - u, 3);
        const tick = now => {
          const raw = Math.min(1, (now - t0) / dur);
          const pt = pathEl.getPointAtLength(len * ease(raw));
          tok.setAttribute("cx", pt.x.toFixed(1));
          tok.setAttribute("cy", pt.y.toFixed(1));
          if (raw < 1) st.raf = requestAnimationFrame(tick);
          else st.raf = null;
        };
        st.raf = requestAnimationFrame(tick);
      }
    }

    if (st.mode === "demo") {
      const outs = EDGES.filter(e => e.from === st.cur);
      if (!outs.length) {
        evBar.innerHTML = `<span style="color:var(--green-ink); font-weight:700;">${T("العملية وصلت Terminated! اضغط «إعادة».", "Process reached Terminated! Click Reset.")}</span>`;
      } else {
        evBar.innerHTML = `<span style="font-weight:700; font-size:0.86rem; align-self:center;">${T("حدث النواة:", "Kernel Event:")}</span>` +
          outs.map(e => `<button type="button" class="btn btn-primary" data-fire="${e.id}">${e.label}</button>`).join("");
        evBar.querySelectorAll("[data-fire]").forEach(btn => {
          btn.addEventListener("click", () => { stopPlay(); fireEdge(btn.getAttribute("data-fire")); });
        });
      }
    } else {
      if (!st.diyQ) makeDiyQ();
      const handlePick = picked => {
        if (picked === st.diyQ.to) {
          st.cur = st.diyQ.to;
          st.lastEdge = st.diyQ.id;
          log.innerHTML = `<span style="color:var(--green-ink); font-weight:700;">✓ ${T(
            `صح عليك! ${st.diyQ.from} —[${st.diyQ.label}]→ ${st.diyQ.to}. اضغط 🎲 لتحدي جديد.`,
            `Correct! ${st.diyQ.from} —[${st.diyQ.label}]→ ${st.diyQ.to}. Click 🎲 for another.`
          )}</span>`;
          render(st.diyQ.id);
        } else {
          log.innerHTML = `<span style="color:var(--red-ink); font-weight:700;">✗ ${T(
            `مو ${picked}! تذكر: بعد انتهاء I/O ترجع العملية إلى Ready وليس Running مباشرة.`,
            `Not ${picked}! Remember: after I/O completes, a process returns to Ready, never directly to Running.`
          )}</span>`;
        }
      };
      evBar.innerHTML = `<div style="width:100%; font-weight:700; color:var(--amber-ink);">${T(
        `تحدي DIY: العملية حاليا في <code>${st.diyQ.from}</code> وحصل الحدث <code>${st.diyQ.label}</code>. لأي حالة تنتقل؟`,
        `DIY: Process is in <code>${st.diyQ.from}</code> and event <code>${st.diyQ.label}</code> fires. Next state?`
      )}</div>` + STATES.map(s => `<button type="button" class="btn" data-pick-st="${s.id}">${s.id}</button>`).join("");
      evBar.querySelectorAll("[data-pick-st]").forEach(btn => btn.addEventListener("click", () => handlePick(btn.getAttribute("data-pick-st"))));
      svg.querySelectorAll(".os-state-node").forEach(g => g.addEventListener("click", () => handlePick(g.getAttribute("data-state"))));
    }
  }

  function fireEdge(id) {
    const e = EDGES.find(x => x.id === id);
    if (!e) return;
    st.cur = e.to;
    st.pc = e.pc;
    st.modeBit = e.modeBit;
    if (e.ctx) st.ctxSwitches += 1;
    st.lastEdge = e.id;
    const log = document.getElementById("p1-log");
    if (log) {
      log.innerHTML = `<strong>${e.from}</strong> —<code>${e.label}</code>→ <strong>${e.to}</strong>` +
        (e.ctx ? ` · <span style="color:var(--amber-ink);">${T("تم تنفيذ Context Switch (حفظ/تحميل PCB)", "Context Switch executed (PCB save/restore)")}</span>` : "");
    }
    render(e.id);
  }

  function stepAuto() {
    if (!st.playing) return;
    if (st.autoIdx >= AUTO_SEQ.length) { stopPlay(); return; }
    const ev = AUTO_SEQ[st.autoIdx];
    const e = EDGES.find(x => x.from === st.cur && x.ev === ev);
    if (!e) { stopPlay(); return; }
    st.autoIdx++;
    fireEdge(e.id);
    st.timer = setTimeout(st.autoIdx < AUTO_SEQ.length ? stepAuto : stopPlay, 1150);
  }

  function reset() {
    stopPlay();
    st.cur = "New"; st.pc = "0x0000"; st.modeBit = 0; st.ctxSwitches = 0; st.lastEdge = null; st.autoIdx = 0; st.diyQ = null;
    const log = document.getElementById("p1-log");
    if (log) log.textContent = T("العملية P1 في حالة New — اضغط admitted لبدء رحلتها.", "Process P1 starts in New — click admitted to begin.");
    render(null);
  }

  document.getElementById("p1-mode-demo")?.addEventListener("click", () => {
    st.mode = "demo";
    document.getElementById("p1-mode-demo").setAttribute("aria-pressed", "true");
    document.getElementById("p1-mode-diy").setAttribute("aria-pressed", "false");
    reset();
  });
  document.getElementById("p1-mode-diy")?.addEventListener("click", () => {
    stopPlay(); st.mode = "diy";
    document.getElementById("p1-mode-diy").setAttribute("aria-pressed", "true");
    document.getElementById("p1-mode-demo").setAttribute("aria-pressed", "false");
    makeDiyQ();
    render(null);
  });
  document.getElementById("p1-play-btn")?.addEventListener("click", () => {
    if (st.playing) { stopPlay(); return; }
    if (st.mode !== "demo") {
      st.mode = "demo";
      document.getElementById("p1-mode-demo").setAttribute("aria-pressed", "true");
      document.getElementById("p1-mode-diy").setAttribute("aria-pressed", "false");
    }
    reset();
    st.playing = true;
    const pb = document.getElementById("p1-play-btn");
    if (pb) pb.innerHTML = '<span class="ar-only">⏸ إيقاف</span><span class="en-only">⏸ Pause</span>';
    stepAuto();
  });
  document.getElementById("p1-reset-btn")?.addEventListener("click", reset);
  document.getElementById("p1-rand-btn")?.addEventListener("click", () => {
    stopPlay(); st.mode = "diy";
    document.getElementById("p1-mode-diy").setAttribute("aria-pressed", "true");
    document.getElementById("p1-mode-demo").setAttribute("aria-pressed", "false");
    makeDiyQ();
    render(null);
  });

  window.addEventListener("os:lang", () => render(null));
  window.addEventListener("os:theme", () => render(null));
  reset();
})();
