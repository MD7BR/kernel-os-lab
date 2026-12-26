/* ==========================================================================
   CPCS 361 — Chapter 05 Simulator: Contiguous Fit (FF/BF/WF) + Paging & TLB EAT
   ========================================================================== */
(function () {
  "use strict";

  const isAr = () => (window.OS_UI ? window.OS_UI.getLang() === "ar" : true);

  let tab = "fit";     // "fit" | "paging"
  let mode = "demo";   // "demo" | "diy"
  let fitPolicy = "first"; // "first" | "best" | "worst"

  let holes = [100, 500, 200, 300, 600];
  let procs = [212, 417, 112, 426];

  let pgState = {
    pageSize: 1024,
    logicalAddr: 2348,
    pageTable: [5, 1, 7, 3, 9],
    alpha: 0.8,
    t: 10,
    m: 100
  };

  function runFit(policy, holeList, procList) {
    const rem = holeList.slice();
    const allocs = [];
    procList.forEach((sz, pi) => {
      let chosen = -1;
      for (let h = 0; h < rem.length; h++) {
        if (rem[h] < sz) continue;
        if (policy === "first") { chosen = h; break; }
        if (policy === "best" && (chosen === -1 || rem[h] < rem[chosen])) chosen = h;
        if (policy === "worst" && (chosen === -1 || rem[h] > rem[chosen])) chosen = h;
      }
      if (chosen !== -1) rem[chosen] -= sz;
      allocs.push({ proc: `P${pi + 1} (${sz} KB)`, size: sz, hole: chosen, left: chosen !== -1 ? rem[chosen] : null });
    });
    return { allocs, rem };
  }

  function renderFit() {
    const paper = document.getElementById("mem-paper");
    const log = document.getElementById("mem-log");
    const hint = document.getElementById("mem-hint");
    const res = runFit(fitPolicy, holes, procs);

    if (hint) {
      hint.textContent = mode === "demo"
        ? (isAr() ? "اختر السياسة (First-Fit / Best-Fit / Worst-Fit) وشوف وين تنحط كل عملية وكم يبقى من كل فتحة!" : "Switch between First-Fit, Best-Fit, and Worst-Fit to compare hole placement and leftover fragments!")
        : (isAr() ? "جرّب بيدك: اختر الفتحة الصحيحة لكل عملية حسب السياسة المختارة ثم اضغط تحقق!" : "DIY Mode: Pick the exact hole index for each process under the selected policy, then click Check!");
    }

    const policyBtns = `
      <div class="sim-btn-row" style="margin-bottom:12px;">
        <button type="button" class="btn ${fitPolicy === "first" ? "btn-primary" : ""}" data-fit-p="first">First-Fit</button>
        <button type="button" class="btn ${fitPolicy === "best" ? "btn-primary" : ""}" data-fit-p="best">Best-Fit</button>
        <button type="button" class="btn ${fitPolicy === "worst" ? "btn-primary" : ""}" data-fit-p="worst">Worst-Fit</button>
      </div>`;

    const holeChips = holes.map((h, i) => `<code>H${i}: ${h} KB</code>`).join(" · ");
    const rows = res.allocs.map((a, idx) => {
      const targetCell = mode === "demo"
        ? (a.hole === -1
          ? `<td style="color:var(--red-ink); font-weight:700;">WAIT (No hole!)</td><td>—</td>`
          : `<td style="color:var(--green-ink); font-weight:700;">H${a.hole} (${holes[a.hole]} KB)</td><td>${a.left} KB</td>`)
        : `<td><select id="fit-sel-${idx}" style="width:100%;"><option value="">?</option>${holes.map((h, hi) => `<option value="${hi}">H${hi} (${h} KB)</option>`).join("")}<option value="-1">WAIT</option></select></td><td>—</td>`;
      return `<tr><td><strong>${a.proc}</strong></td>${targetCell}</tr>`;
    }).join("");

    paper.innerHTML = `
      <div class="exam-paper-head">
        <span>CONTIGUOUS ALLOCATION · ${fitPolicy.toUpperCase()}-FIT</span>
        <span>Holes: ${holeChips}</span>
      </div>
      ${policyBtns}
      <div class="table-scroll">
        <table class="spec-table">
          <thead><tr><th>Process</th><th>Assigned Hole</th><th>Remaining in Hole</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      ${mode === "diy" ? `<div style="margin-top:12px;"><button type="button" class="btn btn-primary" id="fit-diy-check">${isAr() ? "تحقق من التخصيص" : "Check Allocation"}</button></div>` : ""}
    `;

    paper.querySelectorAll("[data-fit-p]").forEach(btn => {
      btn.addEventListener("click", () => { fitPolicy = btn.getAttribute("data-fit-p"); render(); });
    });

    if (mode === "diy") {
      paper.querySelector("#fit-diy-check")?.addEventListener("click", () => {
        let score = 0;
        res.allocs.forEach((a, idx) => {
          const sel = document.getElementById("fit-sel-" + idx);
          const ok = sel.value !== "" && Number(sel.value) === a.hole;
          sel.classList.toggle("is-ok", ok);
          sel.classList.toggle("is-bad", !ok);
          if (ok) score++;
        });
        log.textContent = score === res.allocs.length
          ? (isAr() ? `✓ ممتاز! ${score}/${res.allocs.length} — تخصيص ${fitPolicy.toUpperCase()}-Fit صحيح 100%!` : `✓ Perfect ${score}/${res.allocs.length} for ${fitPolicy.toUpperCase()}-Fit!`)
          : (isAr() ? `جبت ${score}/${res.allocs.length} — تذكر المساحة المتبقية في الفتحة تنقص بعد كل عملية!` : `Got ${score}/${res.allocs.length} — remember each hole shrinks after an allocation!`);
      });
      log.textContent = isAr() ? "اختر الفتحة المناسبة لكل عملية بالترتيب ثم اضغط تحقق." : "Assign each process in order, then click Check.";
    } else {
      const waits = res.allocs.filter(a => a.hole === -1).length;
      log.textContent = isAr()
        ? `في ${fitPolicy.toUpperCase()}-Fit: ${waits === 0 ? "كل العمليات تم تخصيصها بنجاح!" : waits + " عملية ما لقت فتحة متجاورة كافية (External Fragmentation)!"}`
        : `Under ${fitPolicy.toUpperCase()}-Fit: ${waits === 0 ? "all processes allocated!" : waits + " process(es) must wait (External Fragmentation)!"}`;
    }
  }

  function renderPaging() {
    const paper = document.getElementById("mem-paper");
    const log = document.getElementById("mem-log");
    const hint = document.getElementById("mem-hint");
    const s = pgState;
    const p = Math.floor(s.logicalAddr / s.pageSize);
    const d = s.logicalAddr % s.pageSize;
    const f = s.pageTable[p];
    const phys = f * s.pageSize + d;
    const eat = Number((s.alpha * (s.t + s.m) + (1 - s.alpha) * (s.t + 2 * s.m)).toFixed(2));

    if (hint) {
      hint.textContent = mode === "demo"
        ? (isAr() ? "هنا ترجمة عنوان Paging الكاملة (p, d) → (f, d) + حساب TLB EAT بالقانون والتعويض والنتيجة!" : "Full Paging (p, d) → (f, d) translation + TLB EAT Formula → Substitution → Result!")
        : (isAr() ? "جرّب بيدك: احسب رقم الصفحة p، الإزاحة d، العنوان الفعلي، و TLB EAT ثم اضغط تحقق!" : "DIY Mode: Compute page p, offset d, physical address, and TLB EAT, then click Check!");
    }

    const ptRow = s.pageTable.map((fr, idx) => `<code>Page ${idx} → Frame ${fr}</code>`).join(" · ");

    const demoHtml = `
      <div style="margin-bottom:10px; font-family:var(--font-mono); font-size:0.86rem;">
        Logical Address = <strong>${s.logicalAddr}</strong> · Page Size = <strong>${s.pageSize} B</strong><br/>
        Page Table: ${ptRow}
      </div>
      <math display="block">
        <mi>p</mi><mo>=</mo><mo>⌊</mo><mfrac><mn>${s.logicalAddr}</mn><mn>${s.pageSize}</mn></mfrac><mo>⌋</mo><mo>=</mo><mn>${p}</mn>
        <mspace width="1.2em"/>
        <mi>d</mi><mo>=</mo><mn>${s.logicalAddr}</mn><mo>mod</mo><mn>${s.pageSize}</mn><mo>=</mo><mn>${d}</mn>
        <mspace width="1.2em"/>
        <mtext>Frame </mtext><mi>f</mi><mo>=</mo><mn>${f}</mn>
      </math>
      <math display="block">
        <mtext>Physical Addr</mtext><mo>=</mo><mi>f</mi><mo>×</mo><mtext>PageSize</mtext><mo>+</mo><mi>d</mi>
        <mo>=</mo><mn>${f}</mn><mo>×</mo><mn>${s.pageSize}</mn><mo>+</mo><mn>${d}</mn><mo>=</mo><mn>${phys}</mn>
      </math>
      <math display="block">
        <mtext>EAT</mtext><mo>=</mo><mi>α</mi><mo>(</mo><mi>t</mi><mo>+</mo><mi>m</mi><mo>)</mo><mo>+</mo><mo>(</mo><mn>1</mn><mo>−</mo><mi>α</mi><mo>)</mo><mo>(</mo><mi>t</mi><mo>+</mo><mn>2</mn><mi>m</mi><mo>)</mo>
      </math>
      <math display="block">
        <mo>=</mo><mn>${s.alpha}</mn><mo>(</mo><mn>${s.t}</mn><mo>+</mo><mn>${s.m}</mn><mo>)</mo><mo>+</mo><mn>${Number((1 - s.alpha).toFixed(2))}</mn><mo>(</mo><mn>${s.t}</mn><mo>+</mo><mn>${2 * s.m}</mn><mo>)</mo>
        <mo>=</mo><mn>${eat}</mn><mspace width="0.2em"/><mtext>ns</mtext>
      </math>
    `;

    const diyHtml = `
      <div style="margin-bottom:10px; font-family:var(--font-mono); font-size:0.86rem;">
        Logical = <strong>${s.logicalAddr}</strong> · Page Size = <strong>${s.pageSize} B</strong> · TLB α = <strong>${s.alpha}</strong>, t = <strong>${s.t} ns</strong>, m = <strong>${s.m} ns</strong><br/>
        Page Table: ${ptRow}
      </div>
      <div class="mem-diy-grid">
        <div class="mem-diy-cell"><label>Page Number (p)</label><input type="number" id="pg-in-p" placeholder="?" /></div>
        <div class="mem-diy-cell"><label>Offset (d)</label><input type="number" id="pg-in-d" placeholder="?" /></div>
        <div class="mem-diy-cell"><label>Physical Address</label><input type="number" id="pg-in-phys" placeholder="?" /></div>
        <div class="mem-diy-cell"><label>TLB EAT (ns)</label><input type="number" step="0.1" id="pg-in-eat" placeholder="?" /></div>
      </div>
      <div style="margin-top:12px;"><button type="button" class="btn btn-primary" id="pg-diy-check">${isAr() ? "تحقق من الحسابات" : "Check Calculations"}</button></div>
    `;

    paper.innerHTML = `
      <div class="exam-paper-head">
        <span>PAGING &amp; TLB EAT WORKSHEET</span>
        <span>α = ${Math.round(s.alpha * 100)}% · t = ${s.t}ns · m = ${s.m}ns</span>
      </div>
      ${mode === "demo" ? demoHtml : diyHtml}
    `;

    if (mode === "diy") {
      paper.querySelector("#pg-diy-check")?.addEventListener("click", () => {
        const checks = [
          ["pg-in-p", p, 0],
          ["pg-in-d", d, 0],
          ["pg-in-phys", phys, 0],
          ["pg-in-eat", eat, 0.2]
        ];
        let score = 0;
        checks.forEach(([id, exp, tol]) => {
          const el = document.getElementById(id);
          const ok = el.value.trim() !== "" && Math.abs(Number(el.value) - exp) <= tol;
          el.classList.toggle("is-ok", ok);
          el.classList.toggle("is-bad", !ok);
          if (ok) score++;
        });
        log.textContent = score === 4
          ? (isAr() ? `✓ بطل! 4/4 — العنوان الفعلي ${phys} و EAT = ${eat} ns.` : `✓ Perfect 4/4! Physical = ${phys}, EAT = ${eat} ns.`)
          : (isAr() ? `جبت ${score}/4 — راجع الخانات الحمراء!` : `Got ${score}/4 — check the red fields!`);
      });
      log.textContent = isAr() ? "احسب p و d والعنوان الفعلي و EAT ثم اضغط تحقق." : "Compute p, d, Physical Address, and EAT, then click Check.";
    } else {
      log.textContent = isAr()
        ? `ترجمة (${s.logicalAddr}) → (p=${p}, d=${d}) → Frame ${f} → العنوان الفعلي ${phys} · و EAT = ${eat} ns.`
        : `Logical ${s.logicalAddr} → (p=${p}, d=${d}) → Frame ${f} → Physical ${phys} · EAT = ${eat} ns.`;
    }
  }

  function render() {
    document.querySelectorAll("[data-mem-tab]").forEach(b => b.setAttribute("aria-pressed", b.getAttribute("data-mem-tab") === tab ? "true" : "false"));
    document.getElementById("mem-mode-demo")?.setAttribute("aria-pressed", mode === "demo" ? "true" : "false");
    document.getElementById("mem-mode-diy")?.setAttribute("aria-pressed", mode === "diy" ? "true" : "false");
    if (tab === "fit") renderFit();
    else renderPaging();
  }

  document.querySelectorAll("[data-mem-tab]").forEach(btn => {
    btn.addEventListener("click", () => { tab = btn.getAttribute("data-mem-tab"); render(); });
  });
  document.getElementById("mem-mode-demo")?.addEventListener("click", () => { mode = "demo"; render(); });
  document.getElementById("mem-mode-diy")?.addEventListener("click", () => { mode = "diy"; render(); });
  document.getElementById("mem-rand")?.addEventListener("click", () => {
    if (tab === "fit") {
      holes = [1,2,3,4,5].map(() => (1 + Math.floor(Math.random() * 6)) * 100);
      procs = [1,2,3,4].map(() => 80 + Math.floor(Math.random() * 360));
    } else {
      const pSizes = [1024, 2048, 4096];
      const ps = pSizes[Math.floor(Math.random() * pSizes.length)];
      const pIdx = Math.floor(Math.random() * 5);
      const off = 10 + Math.floor(Math.random() * (ps - 20));
      pgState = {
        pageSize: ps,
        logicalAddr: pIdx * ps + off,
        pageTable: [2, 5, 1, 8, 4].sort(() => Math.random() - 0.5),
        alpha: [0.7, 0.8, 0.9, 0.95][Math.floor(Math.random() * 4)],
        t: [10, 20][Math.floor(Math.random() * 2)],
        m: [100, 150, 200][Math.floor(Math.random() * 3)]
      };
    }
    render();
  });

  window.addEventListener("os:lang", render);
  window.addEventListener("os:theme", render);
  render();
})();
