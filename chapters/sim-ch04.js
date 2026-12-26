/* ==========================================================================
   CPCS 361 — Chapter 04 Simulator: Pen-and-Paper Banker's Algorithm Workbench
   Features: Need = Max - Alloc, Step-by-Step Safety Trace, Resource-Request Test,
   DIY Fill-Need & Safe-Sequence Check, Textbook Preset + Random Safe/Unsafe Matrix
   ========================================================================== */
(function () {
  "use strict";

  const isAr = () => (window.OS_UI ? window.OS_UI.getLang() === "ar" : true);

  const TEXTBOOK = {
    avail: [3, 3, 2],
    alloc: [[0,1,0], [2,0,0], [3,0,2], [2,1,1], [0,0,2]],
    max:   [[7,5,3], [3,2,2], [9,0,2], [2,2,2], [4,3,3]]
  };

  let state = cloneSys(TEXTBOOK);
  let mode = "demo"; // "demo" | "diy"
  let trace = [];
  let stepIdx = 0;

  function cloneSys(s) {
    return {
      avail: s.avail.slice(),
      alloc: s.alloc.map(r => r.slice()),
      max: s.max.map(r => r.slice())
    };
  }

  function calcNeed(sys) {
    return sys.max.map((row, i) => row.map((v, j) => v - sys.alloc[i][j]));
  }

  function leq(a, b) { return a.every((v, j) => v <= b[j]); }
  function add(a, b) { return a.map((v, j) => v + b[j]); }
  function sub(a, b) { return a.map((v, j) => v - b[j]); }

  function runSafety(sys) {
    const n = sys.alloc.length;
    const need = calcNeed(sys);
    let work = sys.avail.slice();
    const finish = Array(n).fill(false);
    const seq = [];
    const steps = [{
      work: work.slice(),
      finish: finish.slice(),
      picked: -1,
      seq: [],
      msgAr: `التهيئة: Work = Available = (${work.join(", ")})، وكل العمليات Finish = false.`,
      msgEn: `Init: Work = Available = (${work.join(", ")}), all Finish[i] = false.`
    }];

    for (let iter = 0; iter < n; iter++) {
      let found = -1;
      for (let i = 0; i < n; i++) {
        if (!finish[i] && leq(need[i], work)) {
          found = i;
          break;
        }
      }
      if (found === -1) break;
      const oldWork = work.slice();
      work = add(work, sys.alloc[found]);
      finish[found] = true;
      seq.push("P" + found);
      steps.push({
        work: work.slice(),
        finish: finish.slice(),
        picked: found,
        seq: seq.slice(),
        msgAr: `اخترنا P${found} لأن Need[${found}]=(${need[found].join(",")}) ≤ Work=(${oldWork.join(",")}) → Work الجديد = (${oldWork.join(",")}) + Alloc[${found}](${sys.alloc[found].join(",")}) = (${work.join(",")}).`,
        msgEn: `Picked P${found}: Need[${found}]=(${need[found].join(",")}) ≤ Work=(${oldWork.join(",")}) → New Work = (${oldWork.join(",")}) + (${sys.alloc[found].join(",")}) = (${work.join(",")}).`
      });
    }

    const safe = finish.every(Boolean);
    if (!safe) {
      steps.push({
        work: work.slice(),
        finish: finish.slice(),
        picked: -2,
        seq: seq.slice(),
        msgAr: `UNSAFE STATE! ما في أي عملية متبقية تحقق Need[i] ≤ Work=(${work.join(",")}).`,
        msgEn: `UNSAFE STATE! No remaining unfinished process satisfies Need[i] ≤ Work=(${work.join(",")}).`
      });
    }
    return { safe, seq, steps, need };
  }

  function rebuild() {
    trace = runSafety(state);
    stepIdx = 0;
    render();
  }

  function render() {
    const paper = document.getElementById("bk-paper");
    const log = document.getElementById("bk-log");
    const hint = document.getElementById("bk-hint");
    if (!paper) return;

    document.getElementById("bk-mode-demo")?.setAttribute("aria-pressed", mode === "demo" ? "true" : "false");
    document.getElementById("bk-mode-diy")?.setAttribute("aria-pressed", mode === "diy" ? "true" : "false");

    const cur = trace.steps[Math.min(stepIdx, trace.steps.length - 1)];
    const need = trace.need;

    if (hint) {
      hint.textContent = mode === "demo"
        ? (isAr() ? "طريقة الاستخدام: اضغط «الخطوة التالية» لمتابعة Work و Finish سطر بسطر، أو جرب اختبار طلب مورد جديد (Resource Request) تحت الجدول!" : "How to use: Click Next Step to trace Work & Finish step-by-step, or test a Resource Request below the table!")
        : (isAr() ? "جرّب بيدك: 1) عبّئ خلايا Need = Max − Allocation، ثم 2) اكتب تسلسل الأمان (مثل P1,P3,P4,P0,P2) أو UNSAFE واضغط تحقق!" : "DIY Mode: 1) Fill Need = Max − Allocation cells, then 2) enter a valid Safe Sequence (e.g., P1,P3,P4,P0,P2) or UNSAFE and click Check!");
    }

    let rows = "";
    state.alloc.forEach((aRow, i) => {
      const mRow = state.max[i];
      const nRow = need[i];
      const isDone = mode === "demo" && cur.finish[i];
      const isAct = mode === "demo" && cur.picked === i;
      const cls = isAct ? "is-active" : (isDone ? "is-done" : (mode === "demo" && cur.picked === -2 && !cur.finish[i] ? "is-fail" : ""));

      const needCell = mode === "demo"
        ? `<td>${nRow.join("  ")}</td>`
        : `<td>${nRow.map((_, j) => `<input type="number" class="need-inp" data-ni="${i}" data-nj="${j}" placeholder="?" />`).join(" ")}</td>`;

      rows += `<tr class="${cls}">
        <td><strong>P${i}</strong></td>
        <td>${aRow.join("  ")}</td>
        <td>${mRow.join("  ")}</td>
        ${needCell}
        <td>${mode === "demo" ? (cur.finish[i] ? "✓ true" : "false") : "—"}</td>
      </tr>`;
    });

    const seqBadge = mode === "demo" && stepIdx === trace.steps.length - 1
      ? (trace.safe
        ? `<span style="color:var(--green-ink);">SAFE: &lt;${trace.seq.join(", ")}&gt;</span>`
        : `<span style="color:var(--red-ink);">UNSAFE STATE</span>`)
      : `Work = (${cur.work.join(", ")})`;

    let extraHtml = "";
    if (mode === "demo") {
      const traceLines = trace.steps.slice(0, stepIdx + 1).map((st, idx) =>
        `<div><strong>Step ${idx}:</strong> ${isAr() ? st.msgAr : st.msgEn}</div>`
      ).join("");
      extraHtml = `
        <div class="trace-box">${traceLines}</div>
        <div class="req-bar">
          <strong>${isAr() ? "اختبر Resource-Request:" : "Test Resource-Request:"}</strong>
          <select id="bk-req-p">${state.alloc.map((_, i) => `<option value="${i}">P${i}</option>`).join("")}</select>
          <span>A:</span><input type="number" id="bk-req-a" class="need-inp" value="1" min="0" />
          <span>B:</span><input type="number" id="bk-req-b" class="need-inp" value="0" min="0" />
          <span>C:</span><input type="number" id="bk-req-c" class="need-inp" value="2" min="0" />
          <button type="button" class="btn btn-cyan" id="bk-req-btn">${isAr() ? "افحص الطلب" : "Check Request"}</button>
        </div>
        <div id="bk-req-out" style="margin-top:8px; font-weight:700; font-size:0.88rem;"></div>
      `;
    } else {
      extraHtml = `
        <div class="req-bar" style="margin-top:14px;">
          <label><strong>${isAr() ? "تسلسل الأمان (أو UNSAFE):" : "Safe Sequence (or UNSAFE):"}</strong>
          <input type="text" id="bk-diy-seq" style="min-width:210px; margin-inline-start:8px;" placeholder="P?,P?,P?,P?,P?" /></label>
          <button type="button" class="btn btn-primary" id="bk-diy-check">${isAr() ? "تحقق من الحل" : "Check Answer"}</button>
        </div>
      `;
    }

    paper.innerHTML = `
      <div class="exam-paper-head">
        <span>BANKER'S WORKSHEET · Available = (${state.avail.join(", ")})</span>
        <span>${seqBadge}</span>
      </div>
      <div class="table-scroll">
        <table class="spec-table banker-tbl">
          <thead>
            <tr><th>Proc</th><th>Allocation (A B C)</th><th>Max (A B C)</th><th>Need = Max − Alloc</th><th>Finish</th></tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      ${extraHtml}
    `;

    if (mode === "demo") {
      paper.querySelector("#bk-req-btn")?.addEventListener("click", () => {
        const pi = Number(document.getElementById("bk-req-p").value);
        const req = [
          Number(document.getElementById("bk-req-a").value || 0),
          Number(document.getElementById("bk-req-b").value || 0),
          Number(document.getElementById("bk-req-c").value || 0)
        ];
        const out = document.getElementById("bk-req-out");
        if (!leq(req, need[pi])) {
          out.style.color = "var(--red-ink)";
          out.textContent = isAr()
            ? `✗ خطأ! Request (${req.join(",")}) > Need[${pi}] (${need[pi].join(",")}) — العملية تجاوزت حدها الأقصى!`
            : `✗ ERROR! Request (${req.join(",")}) > Need[${pi}] (${need[pi].join(",")}) — exceeded max claim!`;
          return;
        }
        if (!leq(req, state.avail)) {
          out.style.color = "var(--amber-ink)";
          out.textContent = isAr()
            ? `⏳ تنتظر P${pi}: Request (${req.join(",")}) > Available (${state.avail.join(",")}) — الموارد غير متوفرة حاليا.`
            : `⏳ P${pi} MUST WAIT: Request (${req.join(",")}) > Available (${state.avail.join(",")}).`;
          return;
        }
        const simSys = cloneSys(state);
        simSys.avail = sub(simSys.avail, req);
        simSys.alloc[pi] = add(simSys.alloc[pi], req);
        const test = runSafety(simSys);
        if (test.safe) {
          out.style.color = "var(--green-ink)";
          out.textContent = isAr()
            ? `✓ مقبول (GRANTED)! الحالة الجديدة آمنة بتسلسل <${test.seq.join(", ")}> و Available جديد = (${simSys.avail.join(", ")}).`
            : `✓ GRANTED! Resulting state is SAFE with sequence <${test.seq.join(", ")}> and new Available = (${simSys.avail.join(", ")}).`;
        } else {
          out.style.color = "var(--red-ink)";
          out.textContent = isAr()
            ? `✗ مرفوض (DENIED — UNSAFE)! التخصيص المؤقت يدخل النظام في حالة غير آمنة فتنتظر P${pi}.`
            : `✗ DENIED (UNSAFE)! Pretend-allocation leads to an Unsafe state, so P${pi} must wait.`;
        }
      });
      if (log) log.textContent = isAr() ? cur.msgAr : cur.msgEn;
    } else {
      paper.querySelector("#bk-diy-check")?.addEventListener("click", () => {
        let okCells = 0, totCells = 0;
        paper.querySelectorAll(".need-inp").forEach(inp => {
          const i = Number(inp.dataset.ni), j = Number(inp.dataset.nj);
          const ok = inp.value.trim() !== "" && Number(inp.value) === need[i][j];
          inp.classList.toggle("is-ok", ok);
          inp.classList.toggle("is-bad", !ok);
          totCells++;
          if (ok) okCells++;
        });
        const rawSeq = (document.getElementById("bk-diy-seq").value || "").trim().toUpperCase();
        let seqOk = false;
        if (!trace.safe) {
          seqOk = rawSeq.includes("UNSAFE");
        } else {
          const parts = rawSeq.replace(/[<>]/g, "").split(/[\s,→-]+/).filter(Boolean);
          if (parts.length === state.alloc.length) {
            let w = state.avail.slice();
            const seen = new Set();
            seqOk = parts.every(tok => {
              const m = tok.match(/^P(\d)$/);
              if (!m) return false;
              const idx = Number(m[1]);
              if (idx < 0 || idx >= state.alloc.length || seen.has(idx)) return false;
              if (!leq(need[idx], w)) return false;
              seen.add(idx);
              w = add(w, state.alloc[idx]);
              return true;
            });
          }
        }
        const seqEl = document.getElementById("bk-diy-seq");
        seqEl.classList.toggle("is-ok", seqOk);
        seqEl.classList.toggle("is-bad", !seqOk);
        log.textContent = (okCells === totCells && seqOk)
          ? (isAr() ? "✓ وحش! مصفوفة Need وتسلسل الأمان صحيحين 100%!" : "✓ Perfect! Both the Need matrix and Safety verdict are 100% valid!")
          : (isAr() ? `Need: ${okCells}/${totCells} · التسلسل: ${seqOk ? "صح" : "راجع الترتيب (مثال آمن: " + (trace.safe ? trace.seq.join(",") : "UNSAFE") + ")"}` : `Need: ${okCells}/${totCells} · Sequence: ${seqOk ? "Valid" : "Check order (valid: " + (trace.safe ? trace.seq.join(",") : "UNSAFE") + ")"}`);
      });
      if (log) log.textContent = isAr() ? "احسب Need = Max − Alloc لكل عملية، ثم تحقق من تسلسل الأمان." : "Compute Need = Max − Alloc for each process, then verify a safe sequence.";
    }
  }

  document.getElementById("bk-mode-demo")?.addEventListener("click", () => { mode = "demo"; render(); });
  document.getElementById("bk-mode-diy")?.addEventListener("click", () => { mode = "diy"; render(); });
  document.getElementById("bk-step")?.addEventListener("click", () => {
    mode = "demo";
    stepIdx = Math.min(trace.steps.length - 1, stepIdx + 1);
    render();
  });
  document.getElementById("bk-run-all")?.addEventListener("click", () => {
    mode = "demo";
    stepIdx = trace.steps.length - 1;
    render();
  });
  document.getElementById("bk-reset")?.addEventListener("click", () => { stepIdx = 0; render(); });
  document.getElementById("bk-preset-classic")?.addEventListener("click", () => {
    state = cloneSys(TEXTBOOK);
    rebuild();
  });
  document.getElementById("bk-rand")?.addEventListener("click", () => {
    const n = 4;
    const alloc = [], max = [];
    for (let i = 0; i < n; i++) {
      const a = [0, 1, 2].map(() => Math.floor(Math.random() * 3));
      const m = a.map(v => v + Math.floor(Math.random() * 4));
      alloc.push(a);
      max.push(m);
    }
    const avail = [0, 1, 2].map(() => 1 + Math.floor(Math.random() * 3));
    state = { avail, alloc, max };
    rebuild();
  });

  window.addEventListener("os:lang", render);
  window.addEventListener("os:theme", render);
  rebuild();
})();
