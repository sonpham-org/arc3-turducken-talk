/* ==========================================================================
   Stuffing the Turducken — Slide Engine, Data & Interactive SVG Visuals
   All numbers verbatim from docs/writeups/turducken/charts/original/source-data.json
   ========================================================================== */

(() => {
  "use strict";

  const DATA = {
    LADDER: [
      { d: "22 Sep", n: "vLLM, no drafting", tok: 296, lanes: 7 },
      { d: "1 Oct", n: "Daniel's notebook", tok: 605, lanes: 10 },
      { d: "3 Oct", n: "RAM cache tier", tok: 648, lanes: 10 },
      { d: "6 Oct", n: "8-bit, exact kernels", tok: 992, lanes: 12 },
      { d: "11 Oct", n: "32 games, expert cut", tok: 1873, lanes: 32 },
      { d: "18 Oct", n: "52.82 config", tok: 1934, lanes: 32 },
      { d: "23 Oct", n: "56.02 config", tok: 2150, lanes: 32, star: true },
      { d: "1 Nov", n: "After 56.02 (not shipped)", tok: 2441, lanes: 32, ghost: true }
    ],

    TIME: [
      { d: "1 Oct", n: "Daniel's notebook", tok: 605, lanes: 10, acc: 2.69, step: 32.3, p: { decode: 1138, fresh: 147.5, reread: 111.8, perread: 103, idle: 152.2 } },
      { d: "3 Oct", n: "+ RAM tier, tuned drafter", tok: 648, lanes: 10, acc: 2.89, step: 32.7, p: { decode: 1086.9, fresh: 141.8, reread: 96.7, perread: 103.4, idle: 113.8 } },
      { d: "6 Oct", n: "+ 8-bit weights, exact kernels", tok: 992, lanes: 12, acc: 3.06, step: 28.3, p: { decode: 761.3, fresh: 83.6, reread: 86.2, perread: 54.8, idle: 22.9 } },
      { d: "11 Oct", n: "+ 32 games, 1/3 experts cut", tok: 1873, lanes: 32, acc: 3.05, step: 37.8, p: { decode: 384.5, fresh: 37.9, reread: 62.5, perread: 36.8, idle: 12.1 } },
      { d: "18 Oct", n: "52.82 config (140k, M180)", tok: 1934, lanes: 32, acc: 3.05, step: 36.6, p: { decode: 363.8, fresh: 37.1, reread: 45.7, perread: 34.6, idle: 36.1 } },
      { d: "23 Oct", n: "56.02 config (34/32, 4-step)", tok: 2150, lanes: 32, acc: 3.25, step: 35.1, p: { decode: 330, fresh: 36, reread: 37.9, perread: 32.7, idle: 28.7 }, star: true },
      { d: "1 Nov", n: "After 56.02 (not shipped)", tok: 2441, lanes: 32, acc: 3.21, step: 34.0, p: { decode: 331.4, fresh: 24.5, reread: 17.3, perread: 32, idle: 4.6 }, ghost: true }
    ],

    WF: {
      decode: {
        color: "#2a78d6",
        label: "Decode ms per 1,000 generated tokens (1,138 → 330 ms, −71%)",
        max: 1200,
        steps: [
          ["1 Oct", "Daniel's notebook", 1138.0],
          ["3 Oct", "Tuned drafter", 1086.9],
          ["6 Oct", "8-bit weights, exact kernels, 12g", 761.3],
          ["11 Oct", "32g: experts cut, NVFP4 KV", 384.5],
          ["18 Oct", "Mamba 180, 140k window", 363.8],
          ["23 Oct", "kvd, 4 draft steps, 3 experts", 330.0]
        ]
      },
      prefill: {
        color: "#eb6834",
        label: "Prefill ms per 1,000 generated tokens (259 → 74 ms, −72%)",
        max: 280,
        steps: [
          ["1 Oct", "Daniel's notebook", 259.3],
          ["3 Oct", "Host-RAM cache tier", 238.5],
          ["6 Oct", "8-bit weights, prefill experts", 169.8],
          ["11 Oct", "Verbatim history, prompt kernels", 100.4],
          ["18 Oct", "140k window, pinned checkpoints", 82.8],
          ["23 Oct", "52k keep, fused prompt glue", 73.9]
        ]
      },
      overhead: {
        color: "#6250d6",
        label: "Overhead ms per 1,000 generated tokens (255 → 61 ms, −76%)",
        max: 280,
        steps: [
          ["1 Oct", "Daniel's notebook", 255.2],
          ["3 Oct", "Harness: fewer idle lanes", 217.2],
          ["6 Oct", "SHA-256 off loop, zero-copy kshm", 77.7],
          ["11 Oct", "Prompt CUDA graphs, 32 games", 48.9],
          ["18 Oct", "Longer runs (more tail idle)", 70.7],
          ["23 Oct", "34 games over 32 lanes", 61.4]
        ]
      }
    },

    STEP: [
      ["Experts (20 GB read @ 92% BW)", 15.80],
      ["8-bit dense layers + output head", 3.30],
      ["Draft chain & gaps", 2.70],
      ["Attention + indexer", 1.85],
      ["Hyper-connection mix", 1.60],
      ["Expert routing", 0.70],
      ["Linear attention", 0.70],
      ["Hyper-connection combine", 0.60],
      ["16-bit leftovers", 0.57]
    ],

    LANES: [
      [13, 24.0],
      [20, 30.2],
      [24, 33.4],
      [28, 36.5],
      [32, 38.5],
      [40, 47.3],
      [48, 52.5]
    ],

    MEM: [
      { d: "22 Sep", n: "vLLM", p: [76.0, 0, 13.76, 0, 5.21], kv: "984k", lanes: 7 },
      { d: "3 Oct", n: "SGLang + draft", p: [69.85, 4.75, 11.58, 3.40, 5.39], kv: "1.01M", lanes: 10 },
      { d: "11 Oct", n: "1/5 experts cut", p: [54.29, 5.19, 17.76, 9.58, 8.15], kv: "2.76M", lanes: 24 },
      { d: "11 Oct", n: "1/3 experts cut", p: [46.21, 5.89, 22.36, 11.81, 8.70], kv: "3.47M", lanes: 32 },
      { d: "17 Oct", n: "56.02 config", p: [46.21, 6.19, 24.48, 10.05, 8.04], kv: "3.80M", lanes: 32, star: true }
    ],

    DELTA2: [
      ["Notes memory + exact acceptance", 2.75, 8.80, "60.8 vs 58.1 (4 vs 2 runs)", "38.45 → 47.25", true],
      ["Mamba 180, 140k window, T=0.5", 4.30, 5.37, "32-game 54.7 vs 50.4", "47.45 → 52.82", true],
      ["Speed stack (56.02)", -1.00, 3.20, "62.1 vs 63.1", "52.82 → 56.02", true],
      ["Notes head+tail, OOM fixes", 1.30, 1.67, "62.1 vs 60.8 (3 vs 4 runs)", "47.25 → 48.92", true],
      ["Goal first", 2.90, -1.47, "1 run, 65.0 vs 62.1", "48.92 → 47.45", false],
      ["RL LoRA merged at load", null, -1.70, "no matching board test", "52.82 → 51.12", false],
      ["Expert rounding + keep-alive + gate", 0.20, -2.32, "62.9 vs 62.7", "56.02 → 53.70", false],
      ["Same package resubmitted (noise)", null, -3.36, "board SD 1.9", "53.70 → 50.34", null],
      ["Relaxed acceptance 0.7 + drafter", 5.00, -3.52, "49.75 vs 44.8", "41.97 → 38.45", false],
      ["Vocab trim", -0.20, -3.82, "66.1 vs 66.2 (4 vs 6 runs)", "53.70 → 49.88", false],
      ["Summary when window fills", 0.65, -4.41, "45.5 vs 44.8", "41.97 → 37.56", false],
      ["Predict before acting (2nd try)", 2.30, -4.63, "63.9 vs 61.7", "53.70 → 49.07", false],
      ["Splice + vocab trim", 0.40, -5.33, "64.6 vs 64.2", "53.70 → 48.37", false],
      ["Second RL LoRA", null, -8.14, "no matching board test", "52.82 → 44.68", false],
      ["Splice + keep-alive", 2.60, -8.69, "64.7 vs 62.1", "56.02 → 47.33", false],
      ["Lean turns + vocab trim", 1.90, -9.61, "66.1 vs 64.2", "56.02 → 46.41", false],
      ["Predict before acting (1st try)", 0.70, -11.45, "copycats 60.2 vs 59.5", "52.82 → 41.37", false]
    ],

    THINK: [
      { label: "8-bit Mamba states", dx: -19.3, dy: -0.5, note: "961/778 vs 1,044/1,111 tok/move; board 60.2 vs 60.7", anchor: "end", ox: -10, oy: -10 },
      { label: "3-bit + 8-bit states", dx: -36.9, dy: -5.9, note: "639/769 vs 1,056/1,177 tok/move; board 45.4/43.8 vs 51.9/49.0", anchor: "middle", ox: -22, oy: -14 },
      { label: "RL5 (3 waves)", dx: -47.3, dy: -22.0, note: "median reply 2,657 → 1,401 tok; 32-game 51.5 → 29.5", anchor: "start", ox: 12, oy: 4 },
      { label: "3-bit + corrector LoRA", dx: 45.0, dy: -8.8, note: "1,514/1,659 vs 1,037/1,151 tok/move; board 40.2/43.1 vs 51.9/49.0", anchor: "end", ox: -10, oy: 20 },
      { label: "3-bit + corrector (med)", dx: 50.8, dy: -8.6, note: "1,592/1,707 vs 1,037/1,151 tok/move; board 40.4/43.3 vs 51.9/49.0", anchor: "end", ox: -4, oy: -18 }
    ],

    KAGGLE: [
      ["2026-09-21", 7.36, "b", "First Flash-Next notebook (vLLM)"],
      ["2026-09-22", 5.60, "h", "Prompt deletions"],
      ["2026-09-23", 6.17, "x", "Same notebook as 22 Sep, resubmitted"],
      ["2026-09-24", 6.74, "x", "Same notebook again"],
      ["2026-09-25", 6.47, "h", "Compact prompt v5"],
      ["2026-09-26", 4.83, "x", "Compact v5 resubmitted"],
      ["2026-09-27", 8.23, "i", "Moved to SGLang"],
      ["2026-09-28", 12.21, "i", "SGLang + expert pruning"],
      ["2026-09-29", 15.68, "b", "Pruning + T=0.8 + tuned drafter"],
      ["2026-09-30", 18.99, "b", "More pruning, T=0.6"],
      ["2026-10-01", 8.14, "i", "Different expert set (336)"],
      ["2026-10-02", 3.93, "h", "Our harness + Franzen tool fixes"],
      ["2026-10-03", 28.94, "b", "Daniel's notebook + our drafter + anim"],
      ["2026-10-04", 27.79, "b", "4-bit cache, 13 games"],
      ["2026-10-05", 31.63, "i", "Host-RAM cache tier + fused 8-bit attn"],
      ["2026-10-06", 33.74, "i", "8-bit dense weights"],
      ["2026-10-07", 31.11, "i", "16-bit line, 11 games"],
      ["2026-10-08", 35.45, "i", "8-bit v3, 13 games"],
      ["2026-10-09", 35.32, "x", "8-bit v3 resubmitted"],
      ["2026-10-10", 39.24, "b", "20 games, 8/4-bit cache, fresh eyes"],
      ["2026-10-11", 41.69, "i", "1/3 experts cut, 28 games"],
      ["2026-10-12", 41.97, "i", "32 games, 8-bit activations"],
      ["2026-10-13", 37.56, "h", "Summary when window fills"],
      ["2026-10-14", 38.45, "i", "Relaxed acceptance 0.7 + cache pinning"],
      ["2026-10-15", 47.25, "b", "Notes memory + exact acceptance + drafter"],
      ["2026-10-16", 48.92, "b", "Notes head + tail, OOM fixes"],
      ["2026-10-17", 47.45, "h", "Goal first"],
      ["2026-10-18", 52.82, "b", "Mamba 180, 140k window, T=0.5"],
      ["2026-10-19", 41.37, "h", "Predict before acting"],
      ["2026-10-20", 51.12, "h", "RL LoRA merged at load"],
      ["2026-10-21", 44.68, "h", "Second RL LoRA"],
      ["2026-10-22", 0.00, "x", "Speed stack: 66-min load closed scorecard!"],
      ["2026-10-23", 56.02, "i", "56.02 PEAK: kvd, 4 draft steps, 34 over 32"],
      ["2026-10-24", 47.33, "i", "+ splice + keep-alive"],
      ["2026-10-25", 45.49, "b", "+ splice v3 + game log"],
      ["2026-10-26", 49.34, "i", "Splice v3 stack alone"],
      ["2026-10-28", 53.70, "i", "Expert rounding + keep-alive + game gate"],
      ["2026-10-29", 49.07, "h", "+ predict before acting"],
      ["2026-10-30", 50.34, "x", "53.70 package resubmitted"],
      ["2026-10-31", 46.41, "b", "Lean turns + vocab trim"],
      ["2026-11-01", 48.37, "i", "53.70 + splice + vocab trim"],
      ["2026-11-02", 49.88, "i", "53.70 + vocab trim"]
    ]
  };

  /* ------------------------------------------------------------------------
     Tooltip Helper
     ------------------------------------------------------------------------ */
  const tip = document.getElementById("chartTooltip");
  function showTip(evt, html) {
    tip.innerHTML = html;
    tip.classList.add("show");
    moveTip(evt);
  }
  function moveTip(evt) {
    const pad = 14;
    let x = evt.clientX + pad;
    let y = evt.clientY + pad;
    const rect = tip.getBoundingClientRect();
    if (x + rect.width > window.innerWidth - 10) x = evt.clientX - rect.width - pad;
    if (y + rect.height > window.innerHeight - 10) y = evt.clientY - rect.height - pad;
    tip.style.left = `${Math.max(8, x)}px`;
    tip.style.top = `${Math.max(8, y)}px`;
  }
  function hideTip() {
    tip.classList.remove("show");
  }

  function svgEl(tag, attrs = {}, text = null) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    if (text !== null) el.textContent = text;
    return el;
  }

  function bindTip(el, html) {
    el.style.cursor = "pointer";
    el.addEventListener("mouseenter", (e) => showTip(e, html));
    el.addEventListener("mousemove", moveTip);
    el.addEventListener("mouseleave", hideTip);
  }

  /* ------------------------------------------------------------------------
     Interactive #1 · Slide 2: 3-Layer Turducken Stack
     ------------------------------------------------------------------------ */
  function initTurduckenStack() {
    const stack = document.getElementById("turduckenStack");
    const detail = document.getElementById("turduckenDetail");
    if (!stack || !detail) return;
    const copy = {
      turkey: "<strong>Turkey impact:</strong> Cut wall-clock per 1k tokens from <code>1,653 ms → 465 ms</code> (−72%), scaled live decoding from <code>10 → 32 games</code>, and climbed from <code>28.94 → 56.02</code> on Kaggle.",
      duck: "<strong>Duck foundation:</strong> Daniel Franzen shared his Oct 1 Milestone 2 notebook (<code>605 tok/s</code>, <code>10 lanes</code>, <code>Qwen3.8-Flash-Next</code> W4A16 + SGLang MTP drafting) — our jump from 18.99 to 28.94 started here.",
      chicken: "<strong>Chicken core:</strong> Tufa Labs' June 30 milestone-winning tool-using loop over TAAF gave the agent a clean Python + visual-frame experiment cycle for rule discovery."
    };
    stack.querySelectorAll(".nest-layer").forEach((btn) => {
      btn.addEventListener("click", () => {
        stack.querySelectorAll(".nest-layer").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        detail.innerHTML = copy[btn.dataset.layer] || "";
      });
    });
  }

  /* ------------------------------------------------------------------------
     Interactive #2 · Slide 6: Trim / Swap / Wipe Context Stepper
     ------------------------------------------------------------------------ */
  function initCtxStepper() {
    const cards = document.getElementById("ctxCards");
    const bar = document.getElementById("ctxBar");
    const title = document.getElementById("ctxVizTitle");
    const note = document.getElementById("ctxVizNote");
    if (!cards || !bar) return;

    const states = {
      trim: {
        title: "TRIM · Prompt hits 140k → drop oldest ~88k, re-read 52k tail + notes",
        note: "Half of all prompt tokens come from trims (~340 trims/run × ~46k tok), yet trims consume only 8% of the 9-hour clock.",
        segs: [
          { w: 12, bg: "#2b8a3e", fg: "#fff", txt: "Sys + Notes" },
          { w: 48, bg: "#fdeee7", fg: "#b8461a", txt: "Dropped ~88k old turns", border: "1.5px dashed #eb6834" },
          { w: 32, bg: "#2a78d6", fg: "#fff", txt: "Kept 52k (re-read cleanly)" },
          { w: 8, bg: "#eceee7", fg: "#434a52", txt: "Free" }
        ]
      },
      swap: {
        title: "SWAP · Trimmed game yields slot for free → 1 of 76 queued games rotates in",
        note: "A game only yields its slot right after a trim when its old KV cache is already cold — zero wasted cache! 24 GB RAM write-through copy cut surprise evictions from 9 → 0.",
        segs: [
          { w: 12, bg: "#2b8a3e", fg: "#fff", txt: "Sys + Notes" },
          { w: 34, bg: "#1baf7a", fg: "#fff", txt: "New/Resuming Game (34 active slots)" },
          { w: 24, bg: "#e6f7f0", fg: "#0f6848", txt: "24 GB Host-RAM Copy", border: "1.5px solid #1baf7a" },
          { w: 30, bg: "#eceee7", fg: "#434a52", txt: "76 Games in Priority Queue" }
        ]
      },
      wipe: {
        title: "WIPE (Fresh Eyes) · 120k tokens stuck on 1 level → ≤400-word handover, clear thread",
        note: "Breaks repetitive tunnel vision (35% of moves revisited old states) while keeping board state, level progress, and harness notes intact. Capped at 3 wipes per level.",
        segs: [
          { w: 14, bg: "#2b8a3e", fg: "#fff", txt: "Sys + Notes" },
          { w: 16, bg: "#6250d6", fg: "#fff", txt: "≤400w Handover" },
          { w: 70, bg: "#efedfc", fg: "#4b3cb8", txt: "Cleared stale thread (120k stuck tokens wiped) — fresh start on same board", border: "1.5px dashed #6250d6" }
        ]
      }
    };

    function render(mode) {
      const s = states[mode];
      title.textContent = s.title;
      note.textContent = s.note;
      bar.innerHTML = "";
      s.segs.forEach((seg) => {
        const d = document.createElement("div");
        d.className = "ctx-seg";
        d.style.width = `${seg.w}%`;
        d.style.background = seg.bg;
        d.style.color = seg.fg;
        if (seg.border) d.style.border = seg.border;
        d.textContent = seg.txt;
        bar.appendChild(d);
      });
    }

    cards.querySelectorAll(".ctx-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        cards.querySelectorAll(".ctx-card").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        render(btn.dataset.mode);
      });
    });
    render("trim");
  }

  /* ------------------------------------------------------------------------
     Interactive #3 · Slide 7: One-Char Blank-Line Cache Bug Toggle
     ------------------------------------------------------------------------ */
  function initCacheToggle() {
    const toggle = document.getElementById("cacheToggle");
    if (!toggle) return;
    const headline = document.getElementById("cacheHeadline");
    const tokCached = document.getElementById("tokCached");
    const tokResent = document.getElementById("tokResent");
    const tokTail = document.getElementById("tokTail");
    const brHit = document.getElementById("brHit");
    const brMiss = document.getElementById("brMiss");

    function setMode(state) {
      if (state === "bug") {
        headline.textContent = "Before fix: squeezed blank line busts prefix cache mid-answer";
        tokCached.className = "tok-chip";
        tokResent.className = "tok-chip bad";
        tokResent.textContent = "\\n · 198";
        tokTail.className = "tok-chip bad grow";
        tokTail.textContent = "re-read every turn!";
        brHit.style.flex = "5.5";
        brHit.textContent = "Reused from KV cache";
        brMiss.style.flex = "3.5";
        brMiss.style.borderTopColor = "#eb6834";
        brMiss.style.color = "#eb6834";
        brMiss.textContent = "First mismatch → recomputed every turn";
      } else {
        headline.textContent = "After fix: byte-for-byte verbatim history extends cached prefix cleanly";
        tokCached.className = "tok-chip ok-hi";
        tokResent.className = "tok-chip ok-hi";
        tokResent.textContent = "\\n\\n · 271";
        tokTail.className = "tok-chip grow";
        tokTail.textContent = "rest of answer (HIT!)";
        brHit.style.flex = "8.1";
        brHit.textContent = "95–100% reused from KV cache (+8% whole-run tok/s)";
        brMiss.style.flex = "1.1";
        brMiss.style.borderTopColor = "#767e86";
        brMiss.style.color = "#767e86";
        brMiss.textContent = "Only new turn";
      }
    }

    toggle.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        toggle.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        setMode(btn.dataset.state);
      });
    });
    setMode("bug");
  }

  /* ------------------------------------------------------------------------
     Interactive #4 · Slide 8: Board vs Kaggle Paired Delta Chart (DELTA2)
     ------------------------------------------------------------------------ */
  function renderDelta2(filter = "all") {
    const wrap = document.getElementById("chartDelta2");
    if (!wrap) return;
    wrap.innerHTML = "";

    const rows = DATA.DELTA2.filter((r) => {
      if (filter === "wins") return r[2] > 0;
      if (filter === "disagree") return r[1] !== null && r[1] > 0 && r[2] < 0;
      return true;
    });

    const W = 1120;
    const rowH = Math.min(34, Math.max(24, Math.floor(420 / rows.length)));
    const padT = 26, padB = 28, padL = 300, padR = 135;
    const H = padT + padB + rows.length * rowH;

    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMid meet" });
    const minX = -12.5, maxX = 10.0;
    const xOf = (v) => padL + ((v - minX) / (maxX - minX)) * (W - padL - padR);

    // Defs for arrow markers
    const defs = svgEl("defs");
    [["arr-blue", "#2a78d6"], ["arr-orange", "#eb6834"], ["arr-grey", "#858b91"]].forEach(([id, col]) => {
      const m = svgEl("marker", { id, viewBox: "0 0 10 10", refX: "8", refY: "5", markerWidth: "6", markerHeight: "6", orient: "auto-start-reverse" });
      m.appendChild(svgEl("path", { d: "M 0 1.5 L 9 5 L 0 8.5 z", fill: col }));
      defs.appendChild(m);
    });
    svg.appendChild(defs);

    // Vertical grid lines
    [-12, -8, -4, 0, 4, 8].forEach((t) => {
      const x = xOf(t);
      svg.appendChild(svgEl("line", {
        x1: x, y1: padT - 6, x2: x, y2: H - padB,
        stroke: t === 0 ? "#858b91" : "#e5e8e2",
        "stroke-width": t === 0 ? 1.5 : 1,
        "stroke-dasharray": t === 0 ? "none" : "3 3"
      }));
      svg.appendChild(svgEl("text", {
        x, y: padT - 11, "text-anchor": "middle",
        fill: t === 0 ? "#14171a" : "#767e86",
        "font-family": "JetBrains Mono, monospace", "font-size": 11, "font-weight": t === 0 ? 700 : 500
      }, t > 0 ? `+${t}` : String(t)));
    });

    // Noise band around 0 (±1.9 board SD)
    svg.appendChild(svgEl("rect", {
      x: xOf(-1.9), y: padT - 4, width: xOf(1.9) - xOf(-1.9), height: H - padT - padB + 4,
      fill: "#14171a", opacity: 0.045
    }));

    rows.forEach((r, i) => {
      const [name, b, k, bNote, kNote] = r;
      const y = padT + i * rowH + rowH / 2;
      const isDisagree = b !== null && b > 0 && k < 0;
      const isWin = k > 0;
      const color = isDisagree ? "#eb6834" : isWin ? "#2a78d6" : "#767e86";
      const marker = isDisagree ? "url(#arr-orange)" : isWin ? "url(#arr-blue)" : "url(#arr-grey)";

      const g = svgEl("g");
      if (isDisagree) {
        g.appendChild(svgEl("rect", {
          x: 4, y: y - rowH / 2 + 1, width: W - 8, height: rowH - 2, rx: 4,
          fill: "#fdeee7", opacity: 0.72
        }));
      } else if (i % 2 === 1) {
        g.appendChild(svgEl("rect", {
          x: 4, y: y - rowH / 2 + 1, width: W - 8, height: rowH - 2, rx: 4,
          fill: "#f7f8f5", opacity: 0.8
        }));
      }

      // Row label
      g.appendChild(svgEl("text", {
        x: padL - 12, y: y + 4, "text-anchor": "end",
        fill: isDisagree ? "#8a2f0e" : "#14171a",
        "font-family": "Inter, sans-serif", "font-size": 12.5, "font-weight": isWin || isDisagree ? 600 : 500
      }, name));

      const xk = xOf(k);
      if (b !== null) {
        const xb = xOf(b);
        const dir = xk > xb ? 1 : -1;
        const dist = Math.abs(xk - xb);
        if (dist > 10) {
          g.appendChild(svgEl("line", {
            x1: xb + dir * 4, y1: y, x2: xk - dir * 8, y2: y,
            stroke: color, "stroke-width": 2.2, "marker-end": marker
          }));
        }
        g.appendChild(svgEl("circle", { cx: xb, cy: y, r: 4.5, fill: color }));
      }
      g.appendChild(svgEl("circle", { cx: xk, cy: y, r: 5.5, fill: "#ffffff", stroke: color, "stroke-width": 2.4 }));

      // Right numeric summary
      const kStr = (k > 0 ? "+" : "") + k.toFixed(1);
      const bStr = b === null ? "n/a" : (b > 0 ? "+" : "") + b.toFixed(1);
      g.appendChild(svgEl("text", {
        x: W - 12, y: y + 4, "text-anchor": "end",
        fill: isWin ? "#157347" : isDisagree ? "#b8461a" : "#767e86",
        "font-family": "JetBrains Mono, monospace", "font-size": 11.5, "font-weight": 700
      }, `${bStr} → ${kStr}`));

      bindTip(g, `<b>${name}</b><br>Board Δ: <b>${bStr}</b> <span class="tt-sub">${bNote}</span>Kaggle Δ: <b>${kStr}</b> <span class="tt-sub">${kNote}</span>`);
      svg.appendChild(g);
    });

    // Bottom axis label
    svg.appendChild(svgEl("text", {
      x: xOf(0), y: H - 6, "text-anchor": "middle", fill: "#767e86",
      "font-family": "JetBrains Mono, monospace", "font-size": 10.5
    }, "Score delta vs. control package (grey band = ±1.9 board SD)"));

    wrap.appendChild(svg);
  }

  /* ------------------------------------------------------------------------
     Slide 9: Whole-Run Throughput Ladder (LADDER)
     ------------------------------------------------------------------------ */
  function renderLadder() {
    const wrap = document.getElementById("chartLadder");
    if (!wrap) return;
    wrap.innerHTML = "";

    const W = 580, H = 370;
    const padL = 175, padR = 92, padT = 16, padB = 26;
    const rowH = (H - padT - padB) / DATA.LADDER.length;
    const maxV = 2600;
    const wOf = (v) => (v / maxV) * (W - padL - padR);

    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMid meet" });
    const defs = svgEl("defs");
    const pat = svgEl("pattern", { id: "hatchPat", width: 8, height: 8, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" });
    pat.appendChild(svgEl("rect", { width: 8, height: 8, fill: "#f4f5f0" }));
    pat.appendChild(svgEl("line", { x1: 0, y1: 0, x2: 0, y2: 8, stroke: "#8f959a", "stroke-width": 2.4 }));
    defs.appendChild(pat);
    svg.appendChild(defs);

    [0, 500, 1000, 1500, 2000, 2500].forEach((t) => {
      const x = padL + wOf(t);
      svg.appendChild(svgEl("line", { x1: x, y1: padT, x2: x, y2: H - padB, stroke: "#e5e8e2", "stroke-dasharray": t ? "3 3" : "none" }));
      svg.appendChild(svgEl("text", {
        x, y: H - 7, "text-anchor": "middle", fill: "#767e86",
        "font-family": "JetBrains Mono, monospace", "font-size": 10.5
      }, t === 0 ? "0" : t.toLocaleString()));
    });

    DATA.LADDER.forEach((r, i) => {
      const y = padT + i * rowH;
      const bh = Math.min(26, rowH - 12);
      const by = y + (rowH - bh) / 2;
      const bw = wOf(r.tok);
      const g = svgEl("g");

      g.appendChild(svgEl("text", {
        x: padL - 10, y: by + bh / 2 - 2, "text-anchor": "end",
        fill: r.star ? "#14171a" : "#434a52",
        "font-family": "Inter, sans-serif", "font-size": 11.5, "font-weight": r.star ? 700 : 500
      }, r.n));
      g.appendChild(svgEl("text", {
        x: padL - 10, y: by + bh / 2 + 11, "text-anchor": "end",
        fill: "#767e86", "font-family": "JetBrains Mono, monospace", "font-size": 10
      }, `${r.d} · ${r.lanes}g`));

      g.appendChild(svgEl("rect", {
        x: padL, y: by, width: bw, height: bh, rx: 4,
        fill: r.ghost ? "url(#hatchPat)" : r.star ? "#2b8a3e" : "#2a78d6",
        stroke: r.ghost ? "#8f959a" : "none",
        "stroke-width": r.ghost ? 1.3 : 0
      }));

      g.appendChild(svgEl("text", {
        x: padL + bw + 7, y: by + bh / 2 + 4,
        fill: r.star ? "#1f6b30" : r.ghost ? "#767e86" : "#14171a",
        "font-family": "JetBrains Mono, monospace", "font-size": 12, "font-weight": 700
      }, `${r.tok.toLocaleString()}${r.star ? " ★" : ""}`));

      bindTip(g, `<b>${r.d} · ${r.n}</b><br>Whole-run speed: <b>${r.tok.toLocaleString()} tok/s</b><br>Concurrent decoding games: <b>${r.lanes}</b>${r.ghost ? '<span class="tt-sub">Faster build after 56.02 — scored lower on Kaggle.</span>' : ""}`);
      svg.appendChild(g);
    });

    wrap.appendChild(svg);
  }

  /* ------------------------------------------------------------------------
     Interactive #5 · Slide 10: Wall-Clock Breakdown + Stage Waterfalls
     ------------------------------------------------------------------------ */
  function renderTimeChart(mode = "stacked") {
    const wrap = document.getElementById("chartTime");
    const legend = document.getElementById("timeLegend");
    if (!wrap) return;
    wrap.innerHTML = "";

    if (mode === "stacked") {
      legend.style.visibility = "visible";
      const W = 1120, H = 310;
      const padL = 220, padR = 130, padT = 14, padB = 26;
      const rowH = (H - padT - padB) / DATA.TIME.length;
      const maxMs = 1750;
      const wOf = (ms) => (ms / maxMs) * (W - padL - padR);
      const colors = { decode: "#2a78d6", fresh: "#eb6834", reread: "#1baf7a", perread: "#6250d6", idle: "#eda100" };
      const keys = ["decode", "fresh", "reread", "perread", "idle"];
      const labels = { decode: "Decode", fresh: "New turn", reread: "Re-read", perread: "Per-read + stalls", idle: "Idle lanes" };

      const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMid meet" });
      [0, 400, 800, 1200, 1600].forEach((t) => {
        const x = padL + wOf(t);
        svg.appendChild(svgEl("line", { x1: x, y1: padT, x2: x, y2: H - padB, stroke: "#e5e8e2", "stroke-dasharray": t ? "3 3" : "none" }));
        svg.appendChild(svgEl("text", {
          x, y: H - 6, "text-anchor": "middle", fill: "#767e86",
          "font-family": "JetBrains Mono, monospace", "font-size": 11
        }, `${t} ms`));
      });

      DATA.TIME.forEach((r, i) => {
        const y = padT + i * rowH;
        const bh = Math.min(26, rowH - 10);
        const by = y + (rowH - bh) / 2;
        const g = svgEl("g");
        if (r.star) {
          g.appendChild(svgEl("rect", { x: 4, y: y + 1, width: W - 8, height: rowH - 2, rx: 5, fill: "#eaf5ec" }));
        }

        g.appendChild(svgEl("text", {
          x: padL - 12, y: by + bh / 2 + 4, "text-anchor": "end",
          fill: r.star ? "#1f6b30" : r.ghost ? "#767e86" : "#14171a",
          "font-family": "Inter, sans-serif", "font-size": 12.5, "font-weight": r.star ? 700 : 500
        }, `${r.d} · ${r.n}`));

        let curX = padL;
        let total = 0;
        keys.forEach((k) => {
          const v = r.p[k];
          total += v;
          const segW = wOf(v);
          const rect = svgEl("rect", {
            x: curX, y: by, width: Math.max(1, segW - 1), height: bh, rx: 2,
            fill: colors[k], opacity: r.ghost ? 0.55 : 1
          });
          bindTip(rect, `<b>${r.d} · ${r.n}</b><br>${labels[k]}: <b>${v.toFixed(1)} ms / 1k tok</b><br>Total: <b>${Math.round(total)} ms</b> (${r.tok.toLocaleString()} tok/s · ${r.lanes}g · ${r.acc} tok/pass)`);
          g.appendChild(rect);
          curX += segW;
        });

        g.appendChild(svgEl("text", {
          x: curX + 8, y: by + bh / 2 + 4,
          fill: r.star ? "#1f6b30" : "#14171a",
          "font-family": "JetBrains Mono, monospace", "font-size": 11.5, "font-weight": 700
        }, `${Math.round(total)} ms · ${r.tok.toLocaleString()} tok/s`));

        svg.appendChild(g);
      });
      wrap.appendChild(svg);
      return;
    }

    // Waterfall mode
    legend.style.visibility = "hidden";
    const wf = DATA.WF[mode];
    const W = 1120, H = 310;
    const padL = 62, padR = 24, padT = 34, padB = 56;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const yOf = (v) => padT + plotH - (v / wf.max) * plotH;

    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMid meet" });
    svg.appendChild(svgEl("text", {
      x: padL, y: 18, fill: "#14171a", "font-family": "Inter, sans-serif", "font-size": 13.5, "font-weight": 700
    }, wf.label));

    const ticks = mode === "decode" ? [0, 300, 600, 900, 1200] : [0, 70, 140, 210, 280];
    ticks.forEach((t) => {
      const y = yOf(t);
      svg.appendChild(svgEl("line", { x1: padL, y1: y, x2: W - padR, y2: y, stroke: "#e5e8e2", "stroke-dasharray": t ? "3 3" : "none" }));
      svg.appendChild(svgEl("text", {
        x: padL - 8, y: y + 4, "text-anchor": "end", fill: "#767e86",
        "font-family": "JetBrains Mono, monospace", "font-size": 10.5
      }, String(t)));
    });

    // Build waterfall columns: Start, then each delta, then End
    const cols = [];
    cols.push({ d: wf.steps[0][0], label: wf.steps[0][1], y0: 0, y1: wf.steps[0][2], val: wf.steps[0][2], type: "total" });
    for (let i = 1; i < wf.steps.length; i++) {
      const prev = wf.steps[i - 1][2];
      const curr = wf.steps[i][2];
      const delta = curr - prev;
      cols.push({ d: wf.steps[i][0], label: wf.steps[i][1], y0: Math.min(prev, curr), y1: Math.max(prev, curr), val: delta, curr, type: delta <= 0 ? "drop" : "rise" });
    }
    const last = wf.steps[wf.steps.length - 1];
    cols.push({ d: "23 Oct", label: "56.02 final", y0: 0, y1: last[2], val: last[2], type: "final" });

    const stepW = plotW / cols.length;
    const barW = Math.min(92, stepW * 0.56);

    cols.forEach((c, i) => {
      const cx = padL + i * stepW + stepW / 2;
      const top = yOf(c.y1);
      const bot = yOf(c.y0);
      const bh = Math.max(4, bot - top);
      const fill = c.type === "total" ? wf.color : c.type === "final" ? "#2b8a3e" : c.type === "drop" ? "#1baf7a" : "#eb6834";

      const g = svgEl("g");
      g.appendChild(svgEl("rect", { x: cx - barW / 2, y: top, width: barW, height: bh, rx: 4, fill }));

      // Connector line from previous
      if (i > 0 && i < cols.length) {
        const prevLevel = i === cols.length - 1 ? last[2] : wf.steps[i - 1][2];
        const py = yOf(prevLevel);
        svg.appendChild(svgEl("line", {
          x1: cx - stepW + barW / 2, y1: py, x2: cx - barW / 2, y2: py,
          stroke: "#b8beb5", "stroke-dasharray": "3 2", "stroke-width": 1.2
        }));
      }

      const txt = (c.type === "total" || c.type === "final") ? `${Math.round(c.val)} ms` : `${c.val > 0 ? "+" : ""}${c.val.toFixed(1)}`;
      g.appendChild(svgEl("text", {
        x: cx, y: top - 7, "text-anchor": "middle",
        fill: c.type === "rise" ? "#b8461a" : c.type === "final" ? "#1f6b30" : "#14171a",
        "font-family": "JetBrains Mono, monospace", "font-size": 12, "font-weight": 700
      }, txt));

      g.appendChild(svgEl("text", {
        x: cx, y: H - 34, "text-anchor": "middle", fill: "#14171a",
        "font-family": "JetBrains Mono, monospace", "font-size": 11, "font-weight": 700
      }, c.d));
      // Short wrapped label
      const short = c.label.length > 22 ? c.label.slice(0, 21) + "…" : c.label;
      g.appendChild(svgEl("text", {
        x: cx, y: H - 17, "text-anchor": "middle", fill: "#434a52",
        "font-family": "Inter, sans-serif", "font-size": 10.5
      }, short));

      bindTip(g, `<b>${c.d} · ${c.label}</b><br>${c.type === "drop" || c.type === "rise" ? `Delta: <b>${c.val > 0 ? "+" : ""}${c.val.toFixed(1)} ms</b> (now ${c.curr.toFixed(1)} ms)` : `Level: <b>${c.val.toFixed(1)} ms / 1k tok</b>`}`);
      svg.appendChild(g);
    });

    wrap.appendChild(svg);
  }

  /* ------------------------------------------------------------------------
     Slide 11: Decode Step Profile (STEP), Lanes Curve (LANES), Memory (MEM)
     ------------------------------------------------------------------------ */
  function renderStep() {
    const wrap = document.getElementById("chartStep");
    if (!wrap) return;
    wrap.innerHTML = "";
    const W = 540, H = 230;
    const padL = 195, padR = 68, padT = 6, padB = 10;
    const rowH = (H - padT - padB) / DATA.STEP.length;
    const maxV = 16.5;
    const total = DATA.STEP.reduce((s, x) => s + x[1], 0);
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMid meet" });

    DATA.STEP.forEach(([name, ms], i) => {
      const y = padT + i * rowH;
      const bh = Math.min(16, rowH - 6);
      const by = y + (rowH - bh) / 2;
      const bw = (ms / maxV) * (W - padL - padR);
      const pct = Math.round((ms / total) * 100);
      const g = svgEl("g");
      g.appendChild(svgEl("text", {
        x: padL - 8, y: by + bh / 2 + 4, "text-anchor": "end",
        fill: i === 0 ? "#14171a" : "#434a52",
        "font-family": "Inter, sans-serif", "font-size": 11.2, "font-weight": i === 0 ? 700 : 500
      }, name));
      g.appendChild(svgEl("rect", {
        x: padL, y: by, width: Math.max(3, bw), height: bh, rx: 3,
        fill: i === 0 ? "#2a78d6" : i < 3 ? "#629ee6" : "#b5c2d1"
      }));
      g.appendChild(svgEl("text", {
        x: padL + bw + 6, y: by + bh / 2 + 4,
        fill: i === 0 ? "#19539b" : "#434a52",
        "font-family": "JetBrains Mono, monospace", "font-size": 10.8, "font-weight": i === 0 ? 700 : 500
      }, `${ms.toFixed(2)} ms (${pct}%)`));
      bindTip(g, `<b>${name}</b><br>${ms.toFixed(2)} ms · <b>${pct}%</b> of 27.8 ms step`);
      svg.appendChild(g);
    });
    wrap.appendChild(svg);
  }

  function renderLanes() {
    const wrap = document.getElementById("chartLanes");
    if (!wrap) return;
    wrap.innerHTML = "";
    const W = 540, H = 230;
    const padL = 52, padR = 26, padT = 16, padB = 34;
    const xOf = (g) => padL + ((g - 10) / 40) * (W - padL - padR);
    const yOf = (ms) => padT + (1 - ms / 95) * (H - padT - padB);
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMid meet" });

    [0, 25, 50, 75].forEach((t) => {
      const y = yOf(t);
      svg.appendChild(svgEl("line", { x1: padL, y1: y, x2: W - padR, y2: y, stroke: "#e5e8e2", "stroke-dasharray": t ? "3 3" : "none" }));
      svg.appendChild(svgEl("text", { x: padL - 8, y: y + 4, "text-anchor": "end", fill: "#767e86", "font-family": "JetBrains Mono, monospace", "font-size": 10.5 }, `${t} ms`));
    });
    [13, 20, 24, 28, 32, 40, 48].forEach((g) => {
      const x = xOf(g);
      svg.appendChild(svgEl("text", { x, y: H - 14, "text-anchor": "middle", fill: g === 32 ? "#1f6b30" : "#767e86", "font-family": "JetBrains Mono, monospace", "font-size": 10.5, "font-weight": g === 32 ? 700 : 500 }, `${g}g`));
    });

    // Shaded savings polygon between linear and measured
    const linPts = DATA.LANES.map(([g]) => [xOf(g), yOf(24.0 * (g / 13))]);
    const meaPts = DATA.LANES.map(([g, ms]) => [xOf(g), yOf(ms)]);
    const polyPts = [...linPts, ...meaPts.slice().reverse()].map((p) => p.join(",")).join(" ");
    svg.appendChild(svgEl("polygon", { points: polyPts, fill: "#2a78d6", opacity: 0.10 }));

    // Linear dashed line
    svg.appendChild(svgEl("polyline", {
      points: linPts.map((p) => p.join(",")).join(" "),
      fill: "none", stroke: "#8f959a", "stroke-width": 1.8, "stroke-dasharray": "5 4"
    }));
    // Measured line
    svg.appendChild(svgEl("polyline", {
      points: meaPts.map((p) => p.join(",")).join(" "),
      fill: "none", stroke: "#2a78d6", "stroke-width": 2.8
    }));

    // Annotation at 32 lanes (positioned cleanly clear of both lines)
    svg.appendChild(svgEl("text", {
      x: xOf(32) - 18, y: yOf(59.1) - 12, "text-anchor": "end",
      fill: "#666e75", "font-family": "JetBrains Mono, monospace", "font-size": 10.2,
      "paint-order": "stroke", stroke: "#ffffff", "stroke-width": 4
    }, "linear: 59.1 ms"));
    svg.appendChild(svgEl("text", {
      x: xOf(32) + 8, y: yOf(38.5) + 18, "text-anchor": "start",
      fill: "#1f6b30", "font-family": "JetBrains Mono, monospace", "font-size": 11, "font-weight": 700,
      "paint-order": "stroke", stroke: "#ffffff", "stroke-width": 4
    }, "32g: 38.5 ms (−35%)"));

    DATA.LANES.forEach(([games, ms]) => {
      const lin = (24.0 * games / 13).toFixed(1);
      const c = svgEl("circle", {
        cx: xOf(games), cy: yOf(ms), r: games === 32 ? 5.5 : 4,
        fill: games === 32 ? "#2b8a3e" : "#2a78d6", stroke: "#fff", "stroke-width": 1.8
      });
      bindTip(c, `<b>${games} concurrent games</b><br>Measured step: <b>${ms} ms</b><br>Linear scaling would be: <b>${lin} ms</b>`);
      svg.appendChild(c);
    });

    wrap.appendChild(svg);
  }

  function renderMem() {
    const wrap = document.getElementById("chartMem");
    if (!wrap) return;
    wrap.innerHTML = "";
    const W = 1120, H = 138;
    const padL = 175, padR = 148, padT = 4, padB = 4;
    const rowH = (H - padT - padB) / DATA.MEM.length;
    const colors = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#c2c7cc"];
    const names = ["Weights", "Draft + cache", "History KV", "Mamba", "Buffers"];
    const maxG = 95.5;
    const wOf = (g) => (g / maxG) * (W - padL - padR);
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMid meet" });

    DATA.MEM.forEach((m, i) => {
      const y = padT + i * rowH;
      const bh = Math.min(18, rowH - 6);
      const by = y + (rowH - bh) / 2;
      const g = svgEl("g");
      g.appendChild(svgEl("text", {
        x: padL - 10, y: by + bh / 2 + 4, "text-anchor": "end",
        fill: m.star ? "#1f6b30" : "#434a52",
        "font-family": "Inter, sans-serif", "font-size": 11.5, "font-weight": m.star ? 700 : 500
      }, `${m.d} · ${m.n}`));

      let cx = padL;
      m.p.forEach((val, idx) => {
        if (val <= 0) return;
        const sw = wOf(val);
        const r = svgEl("rect", { x: cx, y: by, width: Math.max(1, sw - 1.5), height: bh, rx: 2, fill: colors[idx] });
        bindTip(r, `<b>${m.d} · ${m.n}</b><br>${names[idx]}: <b>${val.toFixed(2)} GiB</b><br>KV capacity: <b>${m.kv} tok</b> · <b>${m.lanes} games</b>`);
        g.appendChild(r);
        cx += sw;
      });

      g.appendChild(svgEl("text", {
        x: padL + wOf(95.5) + 10, y: by + bh / 2 + 4,
        fill: m.star ? "#1f6b30" : "#14171a",
        "font-family": "JetBrains Mono, monospace", "font-size": 11, "font-weight": m.star ? 700 : 600
      }, `${m.kv} tok · ${m.lanes}g`));

      svg.appendChild(g);
    });
    wrap.appendChild(svg);
  }

  /* ------------------------------------------------------------------------
     Slide 13: Thinking Length vs Score Change (THINK)
     ------------------------------------------------------------------------ */
  function renderThink() {
    const wrap = document.getElementById("chartThink");
    if (!wrap) return;
    wrap.innerHTML = "";
    const W = 560, H = 315;
    const padL = 56, padR = 24, padT = 22, padB = 42;
    const xOf = (v) => padL + ((v + 56) / 118) * (W - padL - padR);
    const yOf = (v) => padT + ((4 - v) / 29) * (H - padT - padB);
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMid meet" });

    // ±1.9 SD band
    svg.appendChild(svgEl("rect", {
      x: padL, y: yOf(1.9), width: W - padL - padR, height: yOf(-1.9) - yOf(1.9),
      fill: "#14171a", opacity: 0.06
    }));

    // Grid
    [-50, -25, 0, 25, 50].forEach((t) => {
      const x = xOf(t);
      svg.appendChild(svgEl("line", { x1: x, y1: padT, x2: x, y2: H - padB, stroke: t === 0 ? "#858b91" : "#e5e8e2", "stroke-width": t === 0 ? 1.4 : 1, "stroke-dasharray": t === 0 ? "none" : "3 3" }));
      svg.appendChild(svgEl("text", { x, y: H - 22, "text-anchor": "middle", fill: "#767e86", "font-family": "JetBrains Mono, monospace", "font-size": 10.5 }, `${t > 0 ? "+" : ""}${t}%`));
    });
    [0, -5, -10, -15, -20, -25].forEach((t) => {
      const y = yOf(t);
      svg.appendChild(svgEl("line", { x1: padL, y1: y, x2: W - padR, y2: y, stroke: t === 0 ? "#858b91" : "#e5e8e2", "stroke-width": t === 0 ? 1.4 : 1, "stroke-dasharray": t === 0 ? "none" : "3 3" }));
      svg.appendChild(svgEl("text", { x: padL - 8, y: y + 4, "text-anchor": "end", fill: "#767e86", "font-family": "JetBrains Mono, monospace", "font-size": 10.5 }, String(t)));
    });

    // Origin dot (base model)
    svg.appendChild(svgEl("circle", { cx: xOf(0), cy: yOf(0), r: 5.5, fill: "#2b8a3e", stroke: "#fff", "stroke-width": 2 }));
    svg.appendChild(svgEl("text", {
      x: xOf(0) + 9, y: yOf(0) - 7, fill: "#1f6b30",
      "font-family": "JetBrains Mono, monospace", "font-size": 10.5, "font-weight": 700
    }, "Base model (0, 0)"));

    DATA.THINK.forEach((pt) => {
      const x = xOf(pt.dx), y = yOf(pt.dy);
      const g = svgEl("g");
      g.appendChild(svgEl("line", { x1: xOf(0), y1: yOf(0), x2: x, y2: y, stroke: "#eb6834", "stroke-width": 1.2, "stroke-dasharray": "3 3", opacity: 0.5 }));
      g.appendChild(svgEl("circle", { cx: x, cy: y, r: 6.5, fill: "#eb6834", stroke: "#fff", "stroke-width": 2 }));
      g.appendChild(svgEl("text", {
        x: x + pt.ox, y: y + pt.oy, "text-anchor": pt.anchor,
        fill: "#14171a", "font-family": "Inter, sans-serif", "font-size": 11.2, "font-weight": 600,
        "paint-order": "stroke", stroke: "#ffffff", "stroke-width": 4.5, "stroke-linejoin": "round"
      }, `${pt.label} (${pt.dy})`));
      bindTip(g, `<b>${pt.label}</b><br>Thinking/move: <b>${pt.dx > 0 ? "+" : ""}${pt.dx}%</b><br>Score Δ: <b>${pt.dy}</b><span class="tt-sub">${pt.note}</span>`);
      svg.appendChild(g);
    });

    svg.appendChild(svgEl("text", { x: (padL + W - padR) / 2, y: H - 4, "text-anchor": "middle", fill: "#434a52", "font-family": "JetBrains Mono, monospace", "font-size": 10.5 }, "← Shorter thinking per move   |   Longer thinking per move →"));
    wrap.appendChild(svg);
  }

  /* ------------------------------------------------------------------------
     Interactive #6 · Slide 14: 37-Submission Public LB Staircase (KAGGLE)
     ------------------------------------------------------------------------ */
  function renderKaggle() {
    const wrap = document.getElementById("chartKaggle");
    if (!wrap) return;
    wrap.innerHTML = "";
    const W = 720, H = 376;
    const padL = 44, padR = 24, padT = 34, padB = 34;

    const parseD = (s) => new Date(s + "T12:00:00Z").getTime();
    const tMin = parseD("2026-09-20");
    const tMax = parseD("2026-11-03");
    const xOf = (ds) => padL + ((parseD(ds) - tMin) / (tMax - tMin)) * (W - padL - padR);
    const yOf = (v) => padT + (1 - v / 66) * (H - padT - padB);

    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMid meet" });

    // Era background bands with labels cleanly above the plot area
    const band = (d1, d2, fill, label, lblCol) => {
      const x1 = xOf(d1), x2 = xOf(d2);
      svg.appendChild(svgEl("rect", { x: x1, y: padT, width: x2 - x1, height: H - padT - padB, fill, opacity: 0.45 }));
      svg.appendChild(svgEl("text", {
        x: (x1 + x2) / 2, y: padT - 10, "text-anchor": "middle", fill: lblCol,
        "font-family": "JetBrains Mono, monospace", "font-size": 10.2, "font-weight": 700
      }, label));
    };
    band("2026-09-20", "2026-10-13", "#e8f1fc", "SPEED ERA", "#19539b");
    band("2026-10-13", "2026-10-23", "#eaf5ec", "HARNESS ERA", "#1f6b30");
    band("2026-10-23", "2026-11-03", "#fdeee7", "PLATEAU (9 DROPS)", "#b8461a");

    // Y grid
    [0, 15, 30, 45, 60].forEach((t) => {
      const y = yOf(t);
      svg.appendChild(svgEl("line", { x1: padL, y1: y, x2: W - padR, y2: y, stroke: "#dfe3dc", "stroke-dasharray": t ? "3 3" : "none" }));
      svg.appendChild(svgEl("text", { x: padL - 8, y: y + 4, "text-anchor": "end", fill: "#767e86", "font-family": "JetBrains Mono, monospace", "font-size": 10.5 }, String(t)));
    });

    // X date ticks
    [["2026-09-21", "21 Sep"], ["2026-10-01", "1 Oct"], ["2026-10-12", "12 Oct"], ["2026-10-23", "23 Oct"], ["2026-11-02", "2 Nov"]].forEach(([d, lbl]) => {
      const x = xOf(d);
      svg.appendChild(svgEl("text", { x, y: H - 10, "text-anchor": "middle", fill: "#767e86", "font-family": "JetBrains Mono, monospace", "font-size": 10.5 }, lbl));
    });

    // Running best staircase
    let best = -1;
    const stair = [];
    DATA.KAGGLE.forEach(([d, s]) => {
      const x = xOf(d);
      if (s > best) {
        if (stair.length) stair.push([x, yOf(best)]);
        best = s;
        stair.push([x, yOf(best)]);
      } else {
        stair.push([x, yOf(best)]);
      }
    });
    svg.appendChild(svgEl("polyline", {
      points: stair.map((p) => p.join(",")).join(" "),
      fill: "none", stroke: "#2a78d6", "stroke-width": 2.4
    }));

    // Callout labels with crisp leader lines & white stroke halos so zero lines overlap text
    const callouts = [
      { d: "2026-10-03", s: 28.94, txt: "28.94 Daniel+draft", lx: -16, ly: -28, anchor: "end" },
      { d: "2026-10-12", s: 41.97, txt: "41.97 (32g)", lx: -16, ly: -26, anchor: "end" },
      { d: "2026-10-18", s: 52.82, txt: "52.82 (140k, T=.5)", lx: -18, ly: -22, anchor: "end" },
      { d: "2026-10-23", s: 56.02, txt: "56.02 PEAK ★", lx: 0, ly: -19, anchor: "middle" },
      { d: "2026-10-22", s: 0.00, txt: "0.00 (66m load)", lx: -14, ly: -14, anchor: "end" }
    ];
    callouts.forEach((c) => {
      const px = xOf(c.d), py = yOf(c.s);
      const tx = px + c.lx, ty = py + c.ly;
      svg.appendChild(svgEl("line", {
        x1: px, y1: py - 5, x2: tx + (c.anchor === "end" ? 2 : 0), y2: ty + 4,
        stroke: c.s === 56.02 ? "#2b8a3e" : c.s === 0 ? "#eb6834" : "#8f959a",
        "stroke-width": 1.1, "stroke-dasharray": "2 2"
      }));
      svg.appendChild(svgEl("text", {
        x: tx, y: ty, "text-anchor": c.anchor,
        fill: c.s === 56.02 ? "#1f6b30" : c.s === 0 ? "#b8461a" : "#14171a",
        "font-family": "JetBrains Mono, monospace", "font-size": c.s === 56.02 ? 11.5 : 10, "font-weight": 700,
        "paint-order": "stroke", stroke: "#ffffff", "stroke-width": 4.5, "stroke-linejoin": "round"
      }, c.txt));
    });

    // Points
    let runBest = -1;
    DATA.KAGGLE.forEach(([d, s, cat, desc]) => {
      const isNewBest = s > runBest;
      if (isNewBest) runBest = s;
      const isPeak = s === 56.02;
      const cx = xOf(d), cy = yOf(s);
      const c = svgEl("circle", {
        cx, cy,
        r: isPeak ? 6.5 : isNewBest ? 4.8 : 4.2,
        fill: isPeak ? "#2b8a3e" : isNewBest ? "#2a78d6" : "#ffffff",
        stroke: isPeak ? "#ffffff" : isNewBest ? "#ffffff" : "#eb6834",
        "stroke-width": isPeak ? 2.2 : isNewBest ? 1.5 : 2
      });
      bindTip(c, `<b>${d} · ${s.toFixed(2)}</b>${isPeak ? " ★ PEAK" : isNewBest ? " (New Best)" : ""}<span class="tt-sub">${desc}</span>`);
      svg.appendChild(c);
    });

    wrap.appendChild(svg);
  }

  /* ------------------------------------------------------------------------
     Deck Navigation, Speaker Notes, Overview Grid & Fullscreen
     ------------------------------------------------------------------------ */
  const slides = Array.from(document.querySelectorAll(".slide"));
  const total = slides.length;
  let current = 0;

  const progressFill = document.getElementById("progressFill");
  const hudSection = document.getElementById("hudSection");
  const hudCounter = document.getElementById("hudCounter");
  const btnPrev = document.getElementById("btnPrev");
  const btnNext = document.getElementById("btnNext");
  const btnNotes = document.getElementById("btnNotes");
  const btnOverview = document.getElementById("btnOverview");
  const btnFullscreen = document.getElementById("btnFullscreen");
  const notesDrawer = document.getElementById("notesDrawer");
  const notesBody = document.getElementById("notesBody");
  const notesSlideMeta = document.getElementById("notesSlideMeta");
  const notesTiming = document.getElementById("notesTiming");
  const overviewModal = document.getElementById("overviewModal");
  const overviewGrid = document.getElementById("overviewGrid");
  const closeOverview = document.getElementById("closeOverview");

  function pad2(n) {
    return String(n).padStart(2, "0");
  }

  function buildOverview() {
    overviewGrid.innerHTML = "";
    slides.forEach((sl, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ov-item" + (idx === current ? " current" : "");
      btn.innerHTML = `<div class="ov-num">${pad2(idx + 1)} · ${sl.dataset.section || ""}</div><div class="ov-title">${sl.dataset.title || ""}</div>`;
      btn.addEventListener("click", () => {
        goTo(idx);
        toggleOverview(false);
      });
      overviewGrid.appendChild(btn);
    });
  }

  function goTo(idx, updateHash = true) {
    const next = Math.max(0, Math.min(total - 1, idx));
    current = next;
    slides.forEach((sl, i) => {
      sl.classList.remove("active", "prev");
      if (i === current) sl.classList.add("active");
      else if (i < current) sl.classList.add("prev");
    });

    const active = slides[current];
    progressFill.style.width = `${((current + 1) / total) * 100}%`;
    hudSection.textContent = `${active.dataset.section || ""} — ${active.dataset.title || ""}`;
    hudCounter.textContent = `${pad2(current + 1)} / ${pad2(total)}`;
    btnPrev.disabled = current === 0;
    btnNext.disabled = current === total - 1;

    notesSlideMeta.textContent = `Slide ${current + 1} · ${active.dataset.title || ""}`;
    notesTiming.textContent = active.dataset.time || "";
    notesBody.innerHTML = `<p>${active.dataset.notes || ""}</p>`;

    if (updateHash) {
      const h = `#slide-${current + 1}`;
      if (location.hash !== h) history.replaceState(null, "", h);
    }

    overviewGrid.querySelectorAll(".ov-item").forEach((item, i) => {
      item.classList.toggle("current", i === current);
    });
    hideTip();
  }

  function toggleNotes(force) {
    const open = force !== undefined ? force : !notesDrawer.classList.contains("open");
    notesDrawer.classList.toggle("open", open);
    btnNotes.classList.toggle("active", open);
  }

  function toggleOverview(force) {
    const open = force !== undefined ? force : !overviewModal.classList.contains("open");
    overviewModal.classList.toggle("open", open);
    btnOverview.classList.toggle("active", open);
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  btnPrev.addEventListener("click", () => goTo(current - 1));
  btnNext.addEventListener("click", () => goTo(current + 1));
  btnNotes.addEventListener("click", () => toggleNotes());
  btnOverview.addEventListener("click", () => toggleOverview());
  closeOverview.addEventListener("click", () => toggleOverview(false));
  overviewModal.addEventListener("click", (e) => {
    if (e.target === overviewModal) toggleOverview(false);
  });
  btnFullscreen.addEventListener("click", toggleFullscreen);

  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;

    if (e.key === "Escape") {
      if (overviewModal.classList.contains("open")) { toggleOverview(false); return; }
      if (notesDrawer.classList.contains("open")) { toggleNotes(false); return; }
      return;
    }
    if (overviewModal.classList.contains("open")) return;

    if (e.key === "ArrowRight" || e.key === "PageDown" || (e.key === " " && tag !== "BUTTON")) {
      e.preventDefault();
      goTo(current + 1);
    } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault();
      goTo(current - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      goTo(0);
    } else if (e.key === "End") {
      e.preventDefault();
      goTo(total - 1);
    } else if (e.key === "n" || e.key === "N") {
      toggleNotes();
    } else if (e.key === "g" || e.key === "G") {
      toggleOverview();
    } else if (e.key === "f" || e.key === "F") {
      toggleFullscreen();
    }
  });

  // Touch swipe navigation
  let touchX = null;
  document.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 55) goTo(dx < 0 ? current + 1 : current - 1);
  }, { passive: true });

  window.addEventListener("hashchange", () => {
    const m = location.hash.match(/^#slide-(\d+)$/);
    if (m) goTo(parseInt(m[1], 10) - 1, false);
  });

  // Wire up chart filters
  const deltaFilter = document.getElementById("deltaFilter");
  if (deltaFilter) {
    deltaFilter.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        deltaFilter.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderDelta2(btn.dataset.filter);
      });
    });
  }

  const timeModeToggle = document.getElementById("timeModeToggle");
  if (timeModeToggle) {
    timeModeToggle.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        timeModeToggle.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderTimeChart(btn.dataset.view);
      });
    });
  }

  // Init everything
  initTurduckenStack();
  initCtxStepper();
  initCacheToggle();
  renderDelta2("all");
  renderLadder();
  renderTimeChart("stacked");
  renderStep();
  renderLanes();
  renderMem();
  renderThink();
  renderKaggle();
  buildOverview();

  const initialMatch = location.hash.match(/^#slide-(\d+)$/);
  goTo(initialMatch ? parseInt(initialMatch[1], 10) - 1 : 0, false);
})();
