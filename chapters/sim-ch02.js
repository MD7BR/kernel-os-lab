/* ==========================================================================
   CPCS 361 · Chapter 02 Simulator: Pen-and-Paper Gantt Chart & TAT/WT Solver
   Supports FCFS, SJF, SRTF, Priority (lower = higher), and Round Robin (q).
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

  let g = {
    mode: "demo",
    algo: "fcfs",
    q: 2,
    revealed: false,
    jobs: [
      { id: "P1", at: 0, bt: 6, pr: 2 },
      { id: "P2", at: 1, bt: 4, pr: 1 },
      { id: "P3", at: 2, bt: 2, pr: 3 },
      { id: "P4", at: 3, bt: 3, pr: 2 }
    ]
  };

  function solve(jobs, algo, q) {
    const list = jobs.map(j => ({ ...j, rem: j.bt, ct: 0 }));
    const segs = [];
    let t = 0;
    let done = 0;
    const n = list.length;

    if (algo === "fcfs" || algo === "sjf" || algo === "prio") {
      while (done < n) {
        const avail = list.filter(j => j.rem > 0 && j.at <= t);
        if (!avail.length) {
          const nextAt = Math.min(...list.filter(j => j.rem > 0).map(j => j.at));
          segs.push({ id: "IDLE", start: t, end: nextAt });
          t = nextAt;
          continue;
        }
        avail.sort((a, b) => {
          if (algo === "fcfs") return a.at - b.at;
          if (algo === "sjf") return a.bt - b.bt || a.at - b.at;
          return a.pr - b.pr || a.at - b.at;
        });
        const cur = avail[0];
        segs.push({ id: cur.id, start: t, end: t + cur.bt });
        t += cur.bt;
        cur.rem = 0;
        cur.ct = t;
        done++;
      }
    } else if (algo === "srtf") {
      while (done < n) {
        const avail = list.filter(j => j.rem > 0 && j.at <= t);
        if (!avail.length) {
          const nextAt = Math.min(...list.filter(j => j.rem > 0).map(j => j.at));
          segs.push({ id: "IDLE", start: t, end: nextAt });
          t = nextAt;
          continue;
        }
        avail.sort((a, b) => a.rem - b.rem || a.at - b.at);
        const cur = avail[0];
        if (segs.length && segs[segs.length - 1].id === cur.id) {
          segs[segs.length - 1].end = t + 1;
        } else {
          segs.push({ id: cur.id, start: t, end: t + 1 });
        }
        t++;
        cur.rem--;
        if (cur.rem === 0) { cur.ct = t; done++; }
      }
    } else {
      // Round Robin
      const sorted = list.slice().sort((a, b) => a.at - b.at);
      const queue = [];
      let idx = 0;
      const pushArrived = () => {
        while (idx < n && sorted[idx].at <= t) { queue.push(sorted[idx]); idx++; }
      };
      pushArrived();
      while (done < n) {
        if (!queue.length) {
          const nextAt = sorted[idx].at;
          segs.push({ id: "IDLE", start: t, end: nextAt });
          t = nextAt;
          pushArrived();
        }
        const cur = queue.shift();
        const run = Math.min(q, cur.rem);
        segs.push({ id: cur.id, start: t, end: t + run });
        t += run;
        cur.rem -= run;
        pushArrived();
        if (cur.rem > 0) queue.push(cur);
        else { cur.ct = t; done++; }
      }
    }

    const rows = list.map(j => {
      const tat = j.ct - j.at;
      const wt = tat - j.bt;
      return { ...j, tat, wt };
    });
    const sumTat = rows.reduce((s, r) => s + r.tat, 0);
    const sumWt = rows.reduce((s, r) => s + r.wt, 0);
    return {
      segs,
      rows,
      totalT: t,
      sumTat,
      sumWt,
      avgTat: Number((sumTat / n).toFixed(2)),
      avgWt: Number((sumWt / n).toFixed(2))
    };
  }

  function buildGanttSVG(res) {
    const p = pal();
    const colors = { P1: p.green, P2: p.cyan, P3: p.amber, P4: p.red, IDLE: p.muted };
    const W = 720, pad = 24, usable = W - pad * 2;
    let s = `<svg viewBox="0 0 ${W} 96" xmlns="http://www.w3.org/2000/svg" style="width:100%; height:auto; display:block;" font-family="ui-monospace, monospace">`;
    res.segs.forEach((seg, i) => {
      const x = pad + (seg.start / res.totalT) * usable;
      const w = Math.max(18, ((seg.end - seg.start) / res.totalT) * usable);
      const col = colors[seg.id] || p.green;
      s += `<rect x="${x.toFixed(1)}" y="18" width="${w.toFixed(1)}" height="42" fill="${col}" fill-opacity="0.22" stroke="${col}" stroke-width="1.8"/>`;
      s += `<text x="${(x + w / 2).toFixed(1)}" y="44" text-anchor="middle" fill="${p.ink}" font-size="11.5" font-weight="800">${seg.id}</text>`;
      if (i === 0) {
        s += `<text x="${x.toFixed(1)}" y="78" text-anchor="middle" fill="${p.muted}" font-size="10.5" font-weight="700">${seg.start}</text>`;
      }
      s += `<text x="${(x + w).toFixed(1)}" y="78" text-anchor="middle" fill="${p.muted}" font-size="10.5" font-weight="700">${seg.end}</text>`;
    });
    s += `</svg>`;
    return s;
  }

  function render() {
    const paper = document.getElementById("g-paper");
    const ux = document.getElementById("g-ux-bar");
    const diyBar = document.getElementById("g-diy-bar");
    const log = document.getElementById("g-log");
    const qLbl = document.getElementById("g-q-lbl");
    if (!paper) return;
    if (qLbl) qLbl.textContent = String(g.q);
    if (diyBar) diyBar.hidden = g.mode !== "diy";

    const res = solve(g.jobs, g.algo, g.q);
    const algoName = g.algo === "rr" ? `Round Robin (q=${g.q})` : g.algo.toUpperCase();
    const showSol = g.mode === "demo" || g.revealed;

    if (ux) {
      ux.textContent = g.mode === "demo"
        ? T("كيف تستخدم المحاكي: اختر أي خوارزمية من الأعلى (FCFS / SJF / SRTF / Priority / RR) وشاهد مخطط جانت وتعويض القوانين فورا.", "How to use: Pick any scheduling algorithm above to inspect its Gantt Chart and exact TAT/WT MathML substitution.")
        : T("وضع التدريب (جرّب بيدك): ارسم مخطط جانت للجدول على ورقتك، احسب Avg TAT و Avg WT واكتبهم تحت ثم اضغط تحقق!", "DIY Mode: Draw the Gantt chart on paper, compute Avg TAT & Avg WT below, and click Check Answer!");
    }

    let html = `<div class="exam-paper-head">
      <span>${T("ورقة جدولة المعالج", "CPU Scheduling Worksheet")} · ${algoName}</span>
      <span style="font-family:var(--font-mono); font-size:0.8rem; color:var(--cyan-ink);">LOWER PRIORITY # = HIGHER PRIORITY</span>
    </div>`;

    // Process Table
    html += `<table class="swiss-table"><thead><tr>
      <th>PID</th><th>AT</th><th>BT</th><th>Priority</th>
      ${showSol ? "<th>CT</th><th>TAT = CT − AT</th><th>WT = TAT − BT</th>" : ""}
    </tr></thead><tbody>`;
    res.rows.forEach(r => {
      html += `<tr>
        <td><strong>${r.id}</strong></td><td>${r.at}</td><td>${r.bt}</td><td>${r.pr}</td>
        ${showSol ? `<td><code>${r.ct}</code></td><td><code>${r.ct} − ${r.at} = ${r.tat}</code></td><td><code>${r.tat} − ${r.bt} = ${r.wt}</code></td>` : ""}
      </tr>`;
    });
    html += `</tbody></table>`;

    if (showSol) {
      html += `<div style="margin:12px 0;">
        <div style="font-family:var(--font-mono); font-size:0.8rem; font-weight:800; color:var(--green-ink); margin-bottom:6px;">GANTT CHART (${algoName})</div>
        ${buildGanttSVG(res)}
      </div>`;
      const tatSum = res.rows.map(r => `<mn>${r.tat}</mn>`).join("<mo>+</mo>");
      const wtSum = res.rows.map(r => `<mn>${r.wt}</mn>`).join("<mo>+</mo>");
      html += `
        <math display="block">
          <mrow>
            <mtext>Avg TAT</mtext><mo>=</mo>
            <mfrac><mrow>${tatSum}</mrow><mn>${res.rows.length}</mn></mfrac>
            <mo>=</mo><mfrac><mn>${res.sumTat}</mn><mn>${res.rows.length}</mn></mfrac>
            <mo>=</mo><mn style="color:var(--green-ink);font-weight:800;">${res.avgTat}</mn>
          </mrow>
        </math>
        <math display="block">
          <mrow>
            <mtext>Avg WT</mtext><mo>=</mo>
            <mfrac><mrow>${wtSum}</mrow><mn>${res.rows.length}</mn></mfrac>
            <mo>=</mo><mfrac><mn>${res.sumWt}</mn><mn>${res.rows.length}</mn></mfrac>
            <mo>=</mo><mn style="color:var(--cyan-ink);font-weight:800;">${res.avgWt}</mn>
          </mrow>
        </math>`;
    }

    paper.innerHTML = html;
    if (log) {
      log.textContent = showSol
        ? T(`تم الحل لخوارزمية ${algoName}: Avg TAT = ${res.avgTat} و Avg WT = ${res.avgWt}.`, `Solved for ${algoName}: Avg TAT = ${res.avgTat}, Avg WT = ${res.avgWt}.`)
        : T("احسب Avg TAT و Avg WT على ورقتك واكتبهم تحت ثم اضغط تحقق.", "Compute Avg TAT and Avg WT on paper, enter them below, then click Check Answer.");
    }
  }

  document.getElementById("g-mode-demo")?.addEventListener("click", () => {
    g.mode = "demo"; g.revealed = false;
    document.getElementById("g-mode-demo").setAttribute("aria-pressed", "true");
    document.getElementById("g-mode-diy").setAttribute("aria-pressed", "false");
    render();
  });
  document.getElementById("g-mode-diy")?.addEventListener("click", () => {
    g.mode = "diy"; g.revealed = false;
    document.getElementById("g-mode-diy").setAttribute("aria-pressed", "true");
    document.getElementById("g-mode-demo").setAttribute("aria-pressed", "false");
    ["g-in-tat", "g-in-wt"].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.value = ""; el.classList.remove("is-ok", "is-bad"); }
    });
    render();
  });
  document.querySelectorAll("[data-algo]").forEach(btn => {
    btn.addEventListener("click", () => {
      g.algo = btn.getAttribute("data-algo");
      g.revealed = false;
      document.querySelectorAll("[data-algo]").forEach(b => b.classList.toggle("btn-primary", b === btn));
      render();
    });
  });
  document.getElementById("g-q-btn")?.addEventListener("click", () => {
    g.q = g.q === 2 ? 3 : (g.q === 3 ? 4 : 2);
    g.revealed = false;
    render();
  });
  document.getElementById("g-rand-btn")?.addEventListener("click", () => {
    g.jobs = [0, 1, 2, 3].map(i => ({
      id: "P" + (i + 1),
      at: i === 0 ? 0 : Math.floor(Math.random() * 5),
      bt: 2 + Math.floor(Math.random() * 7),
      pr: 1 + Math.floor(Math.random() * 4)
    }));
    g.revealed = false;
    ["g-in-tat", "g-in-wt"].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.value = ""; el.classList.remove("is-ok", "is-bad"); }
    });
    render();
  });
  document.getElementById("g-reveal-btn")?.addEventListener("click", () => { g.revealed = true; render(); });
  document.getElementById("g-check-btn")?.addEventListener("click", () => {
    const res = solve(g.jobs, g.algo, g.q);
    const iTat = document.getElementById("g-in-tat");
    const iWt = document.getElementById("g-in-wt");
    const okTat = Math.abs(parseFloat(iTat?.value) - res.avgTat) <= 0.06;
    const okWt = Math.abs(parseFloat(iWt?.value) - res.avgWt) <= 0.06;
    iTat?.classList.toggle("is-ok", okTat); iTat?.classList.toggle("is-bad", !okTat);
    iWt?.classList.toggle("is-ok", okWt); iWt?.classList.toggle("is-bad", !okWt);
    const log = document.getElementById("g-log");
    if (okTat && okWt) {
      g.revealed = true;
      render();
      if (log) log.innerHTML = `<span style="color:var(--green-ink); font-weight:700;">✓ ${T(`كفو! حلك صح 100%: Avg TAT = ${res.avgTat} و Avg WT = ${res.avgWt}.`, `Spot on! Avg TAT = ${res.avgTat}, Avg WT = ${res.avgWt}.`)}</span>`;
    } else if (log) {
      log.innerHTML = `<span style="color:var(--red-ink); font-weight:700;">✗ ${T(`راجع الخانات الحمراء (تذكر: TAT = CT − AT و WT = TAT − BT). الجواب: Avg TAT=${res.avgTat}, Avg WT=${res.avgWt}.`, `Check red fields (TAT = CT − AT, WT = TAT − BT). Expected: Avg TAT=${res.avgTat}, Avg WT=${res.avgWt}.`)}</span>`;
    }
  });

  window.addEventListener("os:lang", render);
  window.addEventListener("os:theme", render);
  render();
})();
