/* ==========================================================================
   CPCS 361 — Timed 120:00 Applied 60-Mark OS Exam Simulator (sim-exam.js)
   Part 1: 6 procedural auto-graded problems (30 pts) with native MathML
           Formula -> Substitution -> Result feedback.
   Part 2: 5 written Makali problems (30 pts) with 0-6 self-grade rubrics.
   ========================================================================== */
(function () {
  "use strict";

  let problems = [];
  let p1Score = 0;
  let p2Score = 0;
  let secsLeft = 120 * 60;
  let timerId = null;

  function getLang() {
    return (window.OS_UI && window.OS_UI.getLang()) || "ar";
  }

  function rInt(min, max) {
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  function countFifoFaults(refs, frames) {
    const q = [];
    let faults = 0;
    refs.forEach(function (r) {
      if (q.indexOf(r) === -1) {
        faults += 1;
        if (q.length >= frames) q.shift();
        q.push(r);
      }
    });
    return faults;
  }

  function buildProceduralSet() {
    // Q1: FCFS Average Waiting Time (3 processes arriving at t=0)
    const b1 = rInt(4, 9), b2 = rInt(3, 8), b3 = rInt(3, 9);
    const wt1 = 0, wt2 = b1, wt3 = b1 + b2;
    const avgWT = Math.round(((wt1 + wt2 + wt3) / 3) * 100) / 100;

    // Q2: Banker's Need[i] for Resource A
    const maxA = rInt(5, 9), allocA = rInt(1, 4);
    const needA = maxA - allocA;

    // Q3: TLB Paging EAT = a*(t+m) + (1-a)*(t+2m)
    const alpha = [0.8, 0.85, 0.9][rInt(0, 2)];
    const tTlb = 20;
    const mMem = 100;
    const eat = Math.round((alpha * (tTlb + mMem) + (1 - alpha) * (tTlb + 2 * mMem)) * 10) / 10;

    // Q4: FIFO Page Faults with 3 frames
    const refs = [7, 0, 1, 2, 0, 3, 0, 4];
    if (Math.random() < 0.5) refs[7] = 2;
    const fifoFaults = countFifoFaults(refs, 3);

    // Q5: FCFS Disk Scheduling Total Head Movement (3 requests)
    const h0 = rInt(40, 80);
    const c1 = rInt(95, 145), c2 = rInt(15, 45), c3 = rInt(110, 175);
    const dTotal = Math.abs(c1 - h0) + Math.abs(c2 - c1) + Math.abs(c3 - c2);

    // Q6: Contiguous File Allocation Physical Block (Start + floor(LA/512))
    const fStart = rInt(2, 9);
    const fLA = rInt(600, 2200);
    const fQ = Math.floor(fLA / 512);
    const fPhys = fStart + fQ;

    problems = [
      {
        id: "q1", pts: 5, ans: avgWT, tol: 0.05,
        ar: "س1 (جدولة المعالج FCFS): ثلاث عمليات P1, P2, P3 وصلت عند t=0 بأزمنة تنفيذ (Burst) تساوي " + b1 + ", " + b2 + ", " + b3 + " ms. احسب متوسط زمن الانتظار (Avg WT):",
        en: "Q1 (FCFS CPU Scheduling): P1, P2, P3 arrive at t=0 with bursts " + b1 + ", " + b2 + ", " + b3 + " ms. Compute Average Waiting Time (Avg WT):",
        math: '<math display="block"><mrow><mtext>Avg WT</mtext><mo>=</mo><mfrac><mrow><mn>0</mn><mo>+</mo><mn>' + wt2 + '</mn><mo>+</mo><mn>' + wt3 + '</mn></mrow><mn>3</mn></mfrac><mo>=</mo><mn>' + avgWT + '</mn><mspace width="0.3em"/><mtext>ms</mtext></mrow></math>'
      },
      {
        id: "q2", pts: 5, ans: needA, tol: 0.01,
        ar: "س2 (خوارزمية المصرفي Banker's): للعملية P2 قيمة Max للمورد A هي " + maxA + " وقيمة Allocation الحالية هي " + allocA + ". احسب Need[2][A]:",
        en: "Q2 (Banker's Algorithm): Process P2 has Max[2][A] = " + maxA + " and Allocation[2][A] = " + allocA + ". Compute Need[2][A]:",
        math: '<math display="block"><mrow><mtext>Need</mtext><mo>=</mo><mtext>Max</mtext><mo>−</mo><mtext>Alloc</mtext><mo>=</mo><mn>' + maxA + '</mn><mo>−</mo><mn>' + allocA + '</mn><mo>=</mo><mn>' + needA + '</mn></mrow></math>'
      },
      {
        id: "q3", pts: 5, ans: eat, tol: 0.2,
        ar: "س3 (الذاكرة و TLB): زمن البحث في TLB هو t=" + tTlb + "ns وزمن الذاكرة m=" + mMem + "ns ونسبة الإصابة α=" + Math.round(alpha * 100) + "%. احسب زمن الوصول الفعال EAT (بوحدة ns):",
        en: "Q3 (Paging & TLB): TLB lookup t=" + tTlb + "ns, memory access m=" + mMem + "ns, hit ratio α=" + Math.round(alpha * 100) + "%. Compute EAT (ns):",
        math: '<math display="block"><mrow><mtext>EAT</mtext><mo>=</mo><mn>' + alpha + '</mn><mo>(</mo><mn>' + (tTlb + mMem) + '</mn><mo>)</mo><mo>+</mo><mn>' + (Math.round((1 - alpha) * 100) / 100) + '</mn><mo>(</mo><mn>' + (tTlb + 2 * mMem) + '</mn><mo>)</mo><mo>=</mo><mn>' + eat + '</mn><mspace width="0.3em"/><mtext>ns</mtext></mrow></math>'
      },
      {
        id: "q4", pts: 5, ans: fifoFaults, tol: 0.01,
        ar: "س4 (الذاكرة الافتراضية FIFO): كم عدد الـ Page Faults لسلسلة المراجع [" + refs.join(", ") + "] باستخدام 3 إطارات (Frames) وخوارزمية FIFO؟",
        en: "Q4 (Virtual Memory FIFO): How many Page Faults occur for reference string [" + refs.join(", ") + "] with 3 frames under FIFO?",
        math: '<math display="block"><mrow><mtext>FIFO Page Faults (3 frames)</mtext><mo>=</mo><mn>' + fifoFaults + '</mn></mrow></math>'
      },
      {
        id: "q5", pts: 5, ans: dTotal, tol: 0.01,
        ar: "س5 (جدولة القرص FCFS): رأس القرص عند الأسطوانة " + h0 + " والطابور [" + c1 + ", " + c2 + ", " + c3 + "]. احسب مجموع حركة الرأس الكلي (Total Cylinders) بـ FCFS:",
        en: "Q5 (Disk Scheduling FCFS): Head starts at " + h0 + ", queue = [" + c1 + ", " + c2 + ", " + c3 + "]. Compute Total Head Movement:",
        math: '<math display="block"><mrow><mtext>Total</mtext><mo>=</mo><mo>|</mo><mn>' + c1 + '</mn><mo>−</mo><mn>' + h0 + '</mn><mo>|</mo><mo>+</mo><mo>|</mo><mn>' + c2 + '</mn><mo>−</mo><mn>' + c1 + '</mn><mo>|</mo><mo>+</mo><mo>|</mo><mn>' + c3 + '</mn><mo>−</mo><mn>' + c2 + '</mn><mo>|</mo><mo>=</mo><mn>' + dTotal + '</mn></mrow></math>'
      },
      {
        id: "q6", pts: 5, ans: fPhys, tol: 0.01,
        ar: "س6 (تخصيص الملفات Contiguous): ملف يبدأ عند البلوك #" + fStart + " (حجم البلوك 512 بايت). ما رقم البلوك الفيزيائي للعنوان المنطقي LA = " + fLA + "؟",
        en: "Q6 (Contiguous File Allocation): File starts at Block #" + fStart + " (512B blocks). What is the physical block for LA = " + fLA + "?",
        math: '<math display="block"><mrow><mtext>Block</mtext><mo>=</mo><mn>' + fStart + '</mn><mo>+</mo><mrow><mo>⌊</mo><mfrac><mn>' + fLA + '</mn><mn>512</mn></mfrac><mo>⌋</mo></mrow><mo>=</mo><mn>' + fStart + '</mn><mo>+</mo><mn>' + fQ + '</mn><mo>=</mo><mn>' + fPhys + '</mn></mrow></math>'
      }
    ];
  }

  function updateScores() {
    document.getElementById("ex-p1-score").textContent = p1Score + " / 30";
    document.getElementById("ex-p2-score").textContent = p2Score + " / 30";
    document.getElementById("ex-total-score").textContent = (p1Score + p2Score) + "/60";
  }

  function renderPart1() {
    const host = document.getElementById("ex-p1-container");
    if (!host) return;
    const isAr = getLang() === "ar";
    host.innerHTML = problems.map(function (pr) {
      return [
        '<div class="exam-paper" style="margin-bottom:12px;">',
        '  <p style="margin:0 0 10px;font-weight:700;">' + (isAr ? pr.ar : pr.en) + '</p>',
        '  <div class="sim-btn-row">',
        '    <input type="number" step="any" id="ex-in-' + pr.id + '" placeholder="Enter numeric result" style="max-width:220px;" />',
        '    <span id="ex-st-' + pr.id + '" style="font-family:var(--font-mono);font-weight:800;"></span>',
        '  </div>',
        '  <div id="ex-fb-' + pr.id + '" hidden style="margin-top:8px;">' + pr.math + '</div>',
        '</div>'
      ].join("");
    }).join("");
  }

  function gradePart1() {
    let score = 0;
    problems.forEach(function (pr) {
      const inp = document.getElementById("ex-in-" + pr.id);
      const st = document.getElementById("ex-st-" + pr.id);
      const fb = document.getElementById("ex-fb-" + pr.id);
      const val = parseFloat(inp.value);
      const ok = !isNaN(val) && Math.abs(val - pr.ans) <= pr.tol;
      inp.classList.toggle("is-ok", ok);
      inp.classList.toggle("is-bad", !ok);
      st.textContent = ok ? ("✓ +" + pr.pts) : ("✕ (" + pr.ans + ")");
      st.style.color = ok ? "var(--green-ink)" : "var(--red-ink)";
      fb.hidden = false;
      if (ok) score += pr.pts;
    });
    p1Score = score;
    updateScores();
  }

  function formatTime(s) {
    const m = Math.floor(s / 60);
    const r = s % 60;
    return (m < 10 ? "0" : "") + m + ":" + (r < 10 ? "0" : "") + r;
  }

  function init() {
    if (!document.getElementById("ex-p1-container")) return;
    buildProceduralSet();
    renderPart1();

    document.getElementById("ex-grade-p1").addEventListener("click", gradePart1);
    document.getElementById("ex-new-set").addEventListener("click", function () {
      p1Score = 0;
      buildProceduralSet();
      renderPart1();
      updateScores();
    });

    document.querySelectorAll(".ex-w-grade").forEach(function (sel) {
      sel.addEventListener("change", function () {
        let sum = 0;
        document.querySelectorAll(".ex-w-grade").forEach(function (s) { sum += Number(s.value || 0); });
        p2Score = sum;
        updateScores();
      });
    });

    const badge = document.getElementById("ex-timer-badge");
    const startBtn = document.getElementById("ex-timer-start");
    startBtn.addEventListener("click", function () {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
        startBtn.textContent = getLang() === "ar" ? "▶ استئناف المؤقت" : "▶ Resume";
      } else {
        timerId = setInterval(function () {
          if (secsLeft > 0) secsLeft -= 1;
          badge.textContent = formatTime(secsLeft);
        }, 1000);
        startBtn.textContent = getLang() === "ar" ? "⏸ إيقاف مؤقت" : "⏸ Pause";
      }
    });

    document.getElementById("ex-timer-reset").addEventListener("click", function () {
      if (timerId) { clearInterval(timerId); timerId = null; }
      secsLeft = 120 * 60;
      badge.textContent = formatTime(secsLeft);
      startBtn.textContent = getLang() === "ar" ? "▶ ابدأ المؤقت" : "▶ Start Timer";
    });

    window.addEventListener("os:lang", renderPart1);
    updateScores();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
