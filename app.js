/* ==========================================================================
   ARC-AGI-3 — Slide Engine, Interactive Mini-Demo, Animations & Charts
   ========================================================================== */

(() => {
  "use strict";

  const OFFICIAL_GAMES_25 = [
    "ar25", "bp35", "cd82", "cn04", "dc22",
    "ft09", "g50t", "ka59", "lf52", "lp85",
    "ls20", "m0r0", "r11l", "re86", "s5i5",
    "sb26", "sc25", "sk48", "sp80", "su15",
    "tn36", "tr87", "tu93", "vc33", "wa30"
  ];

  const DATA = {
    MODEL_SIZES: [
      { name: "Qwen-27B dense (BF16)", sub: "Early ARC-3 baseline · weaker on L5+", gb: 54, host: 0, fits: true, note: "54 GB VRAM (~41 GB left for KV)" },
      { name: "Qwen-72B dense (4-bit)", sub: "Compressed dense flagship", gb: 40, host: 0, fits: true, note: "40 GB VRAM (~55 GB left for KV)" },
      { name: "Qwen-72B dense (BF16)", sub: "Full-precision 72B dense", gb: 144, host: 0, fits: false, note: "144 GB — 1.5× over 96 GB card" },
      { name: "Qwen3.8-Flash-Next (4-bit AutoRound)", sub: "Our competition model · 512-expert MoE", gb: 74, host: 94, fits: true, highlight: true, note: "~74 GB GPU + ~94 GB Host RAM (PLE)" },
      { name: "Qwen3.8-Flash-Next (BF16)", sub: "Unquantized 512-expert MoE", gb: 280, host: 94, fits: false, clip: true, note: "~280+ GB GPU — won't fit on 1 card" },
      { name: "Frontier 671B MoE (FP8)", sub: "DeepSeek-class open frontier", gb: 670, host: 0, fits: false, clip: true, note: "~670 GB — 7× larger than 1 card" }
    ],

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
      { d: "21 Sep", n: "First Flash-Next notebook", tok: 240, lanes: 7, unbucketed: true, totalMs: 4167 },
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
      { d: "22 Sep", n: "vLLM (as-is)", p: [76.0, 0, 13.76, 0, 5.21], kv: "984k", lanes: 7 },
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
      { label: "3-bit + 8-bit states", dx: -36.9, dy: -5.9, note: "639/769 vs 1,056/1,177 tok/move; board 45.4/43.8 vs 51.9/49.0", anchor: "start", ox: -14, oy: -16 },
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
     Tooltip & SVG Helpers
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
    if (y + rect.height > window.innerHeight - 120) y = evt.clientY - rect.height - pad;
    tip.style.left = `${Math.max(8, x)}px`;
    tip.style.top = `${Math.max(8, y)}px`;
  }
  function hideTip() {
    tip.classList.remove("show");
  }
  function svgEl(tag, attrs = {}, text = null) {
    const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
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
     Slide 2: Native Live Pyodide + arcengine ARC-AGI-3 Game Simulator
     Runs real Python official games (LS20, FT09, VC33, LP85) inside a Web Worker.
     ------------------------------------------------------------------------ */
  const ARC_PALETTE = [
    "#FFFFFF", "#CCCCCC", "#999999", "#666666", "#333333", "#000000", "#E53AA3", "#FF7BCC",
    "#F93C31", "#1E93FF", "#88D8F1", "#FFDC00", "#FF851B", "#921231", "#4FCC30", "#A356D6"
  ];

  const OFFICIAL_GAME_CATALOG = [
    { id: "ar25-0c556536", label: "AR25", cls: "Ar25", thumb: "ar25" },
    { id: "bp35-0a0ad940", label: "BP35", cls: "Bp35", thumb: "bp35" },
    { id: "cd82-fb555c5d", label: "CD82", cls: "Cd82", thumb: "cd82" },
    { id: "cn04-2fe56bfb", label: "CN04", cls: "Cn04", thumb: "cn04" },
    { id: "dc22-fdcac232", label: "DC22", cls: "Dc22", thumb: "dc22" },
    { id: "ft09-0d8bbf25", label: "FT09", cls: "Ft09", thumb: "ft09" },
    { id: "g50t-5849a774", label: "G50T", cls: "G50t", thumb: "g50t" },
    { id: "ka59-38d34dbb", label: "KA59", cls: "Ka59", thumb: "ka59" },
    { id: "lf52-271a04aa", label: "LF52", cls: "Lf52", thumb: "lf52" },
    { id: "lp85-305b61c3", label: "LP85", cls: "Lp85", thumb: "lp85" },
    { id: "ls20-9607627b", label: "LS20", cls: "Ls20", thumb: "ls20" },
    { id: "m0r0-492f87ba", label: "M0R0", cls: "M0r0", thumb: "m0r0" },
    { id: "r11l-495a7899", label: "R11L", cls: "R11l", thumb: "r11l" },
    { id: "re86-8af5384d", label: "RE86", cls: "Re86", thumb: "re86" },
    { id: "s5i5-18d95033", label: "S5I5", cls: "S5i5", thumb: "s5i5" },
    { id: "sb26-7fbdac44", label: "SB26", cls: "Sb26", thumb: "sb26" },
    { id: "sc25-635fd71a", label: "SC25", cls: "Sc25", thumb: "sc25" },
    { id: "sk48-d8078629", label: "SK48", cls: "Sk48", thumb: "sk48" },
    { id: "sp80-589a99af", label: "SP80", cls: "Sp80", thumb: "sp80" },
    { id: "su15-1944f8ab", label: "SU15", cls: "Su15", thumb: "su15" },
    { id: "tn36-ef4dde99", label: "TN36", cls: "Tn36", thumb: "tn36" },
    { id: "tr87-cd924810", label: "TR87", cls: "Tr87", thumb: "tr87" },
    { id: "tu93-0768757b", label: "TU93", cls: "Tu93", thumb: "tu93" },
    { id: "vc33-5430563c", label: "VC33", cls: "Vc33", thumb: "vc33" },
    { id: "wa30-ee6fef47", label: "WA30", cls: "Wa30", thumb: "wa30" }
  ];

  let simDoAction = null;
  let simDoReset = null;
  let simSelectGameById = null;

  function initLiveGameSimulator() {
    const tabsEl = document.getElementById("liveGameTabs");
    const canvas = document.getElementById("simCanvas");
    const preview = document.getElementById("simPreview");
    const gameNameEl = document.getElementById("simGameName");
    const levelsEl = document.getElementById("simLevels");
    const stepsEl = document.getElementById("simSteps");
    const stateEl = document.getElementById("simState");
    const progressEl = document.getElementById("simProgress");
    const dotEl = document.getElementById("simDot");
    const undoBtn = document.getElementById("simUndoBtn");
    const resetBtn = document.getElementById("simResetBtn");
    const act5Btn = document.getElementById("simAct5Btn");
    const dpadBtns = Array.from(document.querySelectorAll("#simDpad button[data-act]"));
    if (!tabsEl || !canvas) return;

    const ctx = canvas.getContext("2d");
    const srcCache = new Map();
    let worker = null;
    let callId = 0;
    const pending = new Map();
    let engineReady = false;
    let busy = false;
    let steps = 0;
    let availActions = [];
    let currentGame = { id: "ls20-9607627b", cls: "Ls20", label: "LS20", thumb: "ls20" };

    function renderGrid(grid) {
      if (!grid || !grid.length) return;
      const h = grid.length, w = grid[0].length;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      for (let r = 0; r < h; r++) {
        const row = grid[r];
        for (let c = 0; c < w; c++) {
          ctx.fillStyle = ARC_PALETTE[row[c] & 15] || "#000000";
          ctx.fillRect(c, r, 1, 1);
        }
      }
      preview.classList.add("hidden");
    }

    function playFrames(frames, finalGrid) {
      if (!frames || frames.length <= 1) {
        renderGrid(finalGrid);
        return;
      }
      let idx = 0;
      const stepFrame = () => {
        renderGrid(frames[idx]);
        idx++;
        if (idx < frames.length) setTimeout(stepFrame, 42);
      };
      stepFrame();
    }

    function applyState(st) {
      availActions = st.available_actions || [];
      levelsEl.textContent = `${st.levels_completed ?? 0} / ${st.win_levels ?? "—"}`;
      stepsEl.textContent = String(steps);
      stateEl.textContent = st.state === "WIN" ? "WIN ★" : st.state === "GAME_OVER" ? "GAME OVER" : "LIVE";
      dpadBtns.forEach((b) => {
        const id = parseInt(b.dataset.act, 10);
        b.disabled = !engineReady || !availActions.includes(id);
      });
      act5Btn.disabled = !engineReady || !availActions.includes(5);
      resetBtn.disabled = !engineReady;
      undoBtn.disabled = !engineReady || !(st.undo_depth > 0);
      playFrames(st.frames, st.grid);
    }

    function send(msg) {
      const id = ++callId;
      msg.id = id;
      return new Promise((resolve, reject) => {
        pending.set(id, { resolve, reject });
        worker.postMessage(msg);
      });
    }

    function bootWorker() {
      const workerCode = `
        importScripts('https://cdn.jsdelivr.net/pyodide/v0.27.4/full/pyodide.js');
        let pyodide = null;
        self.onmessage = async (e) => {
          const msg = e.data;
          if (msg.type === 'init') {
            try {
              self.postMessage({type:'progress', text:'Loading Pyodide runtime…'});
              pyodide = await loadPyodide();
              self.postMessage({type:'progress', text:'Loading numpy & pydantic…'});
              await pyodide.loadPackage(['numpy', 'pydantic']);
              self.postMessage({type:'progress', text:'Installing arcengine…'});
              await pyodide.runPythonAsync(\`
import json, zipfile, io, importlib, site
from pyodide.http import pyfetch
resp = await pyfetch("https://pypi.org/pypi/arcengine/json")
meta = json.loads(await resp.string())
whl_url = next(u["url"] for u in meta["urls"] if u["filename"].endswith("py3-none-any.whl"))
whl_bytes = bytes(await (await pyfetch(whl_url)).bytes())
with zipfile.ZipFile(io.BytesIO(whl_bytes)) as zf:
    zf.extractall(site.getsitepackages()[0])
importlib.invalidate_caches()
from arcengine import ARCBaseGame, ActionInput, GameAction
_game_instance = None
_frame_data = None
_undo_stack = []
\`);
              self.postMessage({type:'ready', id:msg.id});
            } catch (err) {
              self.postMessage({type:'error', id:msg.id, error:String(err)});
            }
            return;
          }
          if (msg.type === 'load') {
            try {
              pyodide.globals.set('_src', msg.source);
              pyodide.globals.set('_cls', msg.cls);
              const out = pyodide.runPython(\`
import json, copy, numpy as np
from arcengine import *
__file__ = '/virtual/game.py'
exec(_src)
_game_instance = eval(_cls + "()")
_undo_stack = []
_frame_data = _game_instance.perform_action(ActionInput(id=GameAction.RESET), raw=True)
json.dumps({
  "grid": _frame_data.frame[-1].tolist() if _frame_data.frame else [],
  "state": _frame_data.state.value if hasattr(_frame_data.state, "value") else str(_frame_data.state),
  "levels_completed": _frame_data.levels_completed,
  "win_levels": _frame_data.win_levels,
  "available_actions": list(_frame_data.available_actions),
  "undo_depth": 0
})
\`);
              self.postMessage({type:'ok', id:msg.id, state:JSON.parse(out)});
            } catch (err) {
              self.postMessage({type:'error', id:msg.id, error:String(err)});
            }
            return;
          }
          if (msg.type === 'step') {
            try {
              pyodide.globals.set('_aid', msg.action);
              pyodide.globals.set('_adata', msg.data ? pyodide.toPy(msg.data) : pyodide.globals.get('None'));
              const out = pyodide.runPython(\`
import json, copy
_undo_stack.append((copy.deepcopy(_game_instance), copy.deepcopy(_frame_data)))
_d = dict(_adata) if _adata is not None and _adata != 'None' else {}
_frame_data = _game_instance.perform_action(ActionInput(id=GameAction.from_id(int(_aid)), data=_d), raw=True)
_all = [f.tolist() for f in _frame_data.frame] if _frame_data.frame else []
_step = max(1, len(_all) // 24)
_frames = _all[::_step]
if _all and _frames[-1] is not _all[-1]: _frames.append(_all[-1])
json.dumps({
  "grid": _frames[-1] if _frames else [],
  "frames": _frames,
  "state": _frame_data.state.value if hasattr(_frame_data.state, "value") else str(_frame_data.state),
  "levels_completed": _frame_data.levels_completed,
  "win_levels": _frame_data.win_levels,
  "available_actions": list(_frame_data.available_actions),
  "undo_depth": len(_undo_stack)
})
\`);
              self.postMessage({type:'ok', id:msg.id, state:JSON.parse(out)});
            } catch (err) {
              self.postMessage({type:'error', id:msg.id, error:String(err)});
            }
            return;
          }
          if (msg.type === 'reset' || msg.type === 'undo') {
            try {
              const out = pyodide.runPython(msg.type === 'reset' ? \`
import json
_undo_stack = []
_frame_data = _game_instance.perform_action(ActionInput(id=GameAction.RESET), raw=True)
json.dumps({
  "grid": _frame_data.frame[-1].tolist() if _frame_data.frame else [],
  "state": _frame_data.state.value if hasattr(_frame_data.state, "value") else str(_frame_data.state),
  "levels_completed": _frame_data.levels_completed,
  "win_levels": _frame_data.win_levels,
  "available_actions": list(_frame_data.available_actions),
  "undo_depth": 0
})
\` : \`
import json
if _undo_stack:
    _game_instance, _frame_data = _undo_stack.pop()
_fr = _game_instance.camera.render(_game_instance.current_level.get_sprites()).tolist()
json.dumps({
  "grid": _fr,
  "state": _frame_data.state.value if hasattr(_frame_data.state, "value") else str(_frame_data.state),
  "levels_completed": _frame_data.levels_completed,
  "win_levels": _frame_data.win_levels,
  "available_actions": list(_frame_data.available_actions),
  "undo_depth": len(_undo_stack)
})
\`);
              self.postMessage({type:'ok', id:msg.id, state:JSON.parse(out)});
            } catch (err) {
              self.postMessage({type:'error', id:msg.id, error:String(err)});
            }
          }
        };
      `;
      worker = new Worker(URL.createObjectURL(new Blob([workerCode], { type: "application/javascript" })));
      worker.onmessage = (e) => {
        const m = e.data;
        if (m.type === "progress") {
          progressEl.textContent = m.text;
        } else if (m.type === "ready") {
          engineReady = true;
          dotEl.classList.add("ready");
          progressEl.textContent = "Live Python arcengine ready";
          const cb = pending.get(m.id);
          if (cb) { cb.resolve(); pending.delete(m.id); }
        } else if (m.type === "ok") {
          const cb = pending.get(m.id);
          if (cb) { cb.resolve(m.state); pending.delete(m.id); }
        } else if (m.type === "error") {
          const cb = pending.get(m.id);
          if (cb) { cb.reject(new Error(m.error)); pending.delete(m.id); }
        }
      };
      return send({ type: "init" });
    }

    async function loadGame(g) {
      currentGame = g;
      gameNameEl.textContent = g.label;
      preview.src = `assets/games/${g.thumb}.png`;
      preview.classList.remove("hidden");
      steps = 0;
      stepsEl.textContent = "0";
      stateEl.textContent = engineReady ? "Loading…" : "Booting…";
      if (!engineReady) return;
      busy = true;
      try {
        let src = srcCache.get(g.id);
        if (!src) {
          src = await fetch(`assets/pygames/${g.id}.py`).then((r) => r.text());
          srcCache.set(g.id, src);
        }
        const st = await send({ type: "load", source: src, cls: g.cls });
        applyState(st);
      } catch (err) {
        stateEl.textContent = "Error";
        progressEl.textContent = err.message;
      } finally {
        busy = false;
      }
    }

    async function doAction(actionId, data = {}) {
      if (!engineReady || busy) return;
      if (!availActions.includes(actionId)) return;
      busy = true;
      try {
        steps++;
        const st = await send({ type: "step", action: actionId, data });
        applyState(st);
      } finally {
        busy = false;
      }
    }

    async function doReset() {
      if (!engineReady || busy) return;
      busy = true;
      try {
        steps = 0;
        const st = await send({ type: "reset" });
        applyState(st);
      } finally {
        busy = false;
      }
    }

    async function doUndo() {
      if (!engineReady || busy) return;
      busy = true;
      try {
        steps = Math.max(0, steps - 1);
        const st = await send({ type: "undo" });
        applyState(st);
      } finally {
        busy = false;
      }
    }

    simDoAction = doAction;
    simDoReset = doReset;

    // Render all 25 official public games as crisp tabs
    tabsEl.innerHTML = "";
    OFFICIAL_GAME_CATALOG.forEach((g) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "g-tab" + (g.id === currentGame.id ? " active" : "");
      btn.dataset.game = g.id;
      btn.textContent = g.label;
      btn.addEventListener("click", () => selectById(g.id));
      tabsEl.appendChild(btn);
    });

    function selectById(gid) {
      const found = OFFICIAL_GAME_CATALOG.find((g) => g.id === gid || g.thumb === gid);
      if (!found) return;
      tabsEl.querySelectorAll(".g-tab").forEach((b) => b.classList.toggle("active", b.dataset.game === found.id));
      loadGame(found);
    }

    simSelectGameById = selectById;

    dpadBtns.forEach((b) => b.addEventListener("click", () => doAction(parseInt(b.dataset.act, 10))));
    act5Btn.addEventListener("click", () => doAction(5));
    resetBtn.addEventListener("click", doReset);
    undoBtn.addEventListener("click", doUndo);

    canvas.addEventListener("click", (e) => {
      if (!engineReady || !availActions.includes(6)) return;
      const rect = canvas.getBoundingClientRect();
      const x = Math.floor(((e.clientX - rect.left) / rect.width) * canvas.width);
      const y = Math.floor(((e.clientY - rect.top) / rect.height) * canvas.height);
      doAction(6, { x: Math.max(0, Math.min(canvas.width - 1, x)), y: Math.max(0, Math.min(canvas.height - 1, y)) });
    });

    // Boot Pyodide right away so LS20 is warm and ready on Slide 2
    bootWorker()
      .then(() => loadGame(currentGame))
      .catch((err) => {
        stateEl.textContent = "Offline";
        progressEl.textContent = "Python runtime unavailable offline";
      });
  }

  /* ------------------------------------------------------------------------
     Slide 3: 5×5 Real Official Game Thumbnails + 55 Public / 55 Private Grids
     ------------------------------------------------------------------------ */
  function renderGameSplit() {
    const train = document.getElementById("trainGrid25");
    const pub = document.getElementById("pubGrid55");
    const priv = document.getElementById("privGrid55");
    if (train) {
      train.innerHTML = "";
      OFFICIAL_GAMES_25.forEach((code) => {
        const tile = document.createElement("div");
        tile.className = "game-tile";
        tile.style.cursor = "pointer";
        tile.title = `Click to play ${code.toUpperCase()} live on Slide 2`;
        tile.innerHTML = `<img src="assets/games/${code}.png" alt="ARC-AGI-3 game ${code}" loading="eager"><span class="gt-code">${code}</span>`;
        tile.addEventListener("click", () => {
          simSelectGameById?.(code);
          goTo(1);
        });
        train.appendChild(tile);
      });
    }
    if (pub) {
      pub.innerHTML = "";
      for (let i = 1; i <= 55; i++) {
        const t = document.createElement("div");
        t.className = "m-tile pub";
        t.textContent = i <= 9 ? `P0${i}` : `P${i}`;
        pub.appendChild(t);
      }
    }
    if (priv) {
      priv.innerHTML = "";
      for (let i = 1; i <= 55; i++) {
        const t = document.createElement("div");
        t.className = "m-tile priv";
        t.textContent = "?";
        priv.appendChild(t);
      }
    }
  }

  /* ------------------------------------------------------------------------
     Slide 3: Popular Open Model Weight Footprints vs 96 GB GPU VRAM Ceiling
     ------------------------------------------------------------------------ */
  function renderModelSizes() {
    const wrap = document.getElementById("chartModelSizes");
    if (!wrap) return;
    wrap.innerHTML = "";

    const W = 735, H = 370;
    const padL = 250, padR = 110, padT = 30, padB = 34;
    const maxScale = 220; // visual cap; clipped bars show true GB with →
    const wOf = (gb) => (Math.min(gb, maxScale) / maxScale) * (W - padL - padR);
    const rowH = (H - padT - padB) / DATA.MODEL_SIZES.length;

    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMin meet" });

    // Subtle shaded "Fits on 96 GB GPU" zone
    svg.appendChild(svgEl("rect", {
      x: padL, y: padT, width: wOf(96), height: H - padT - padB,
      fill: "#eaf5ec", opacity: 0.55
    }));

    // X ticks
    [0, 48, 96, 150, 200].forEach((t) => {
      const x = padL + wOf(t);
      const isLimit = t === 96;
      svg.appendChild(svgEl("line", {
        x1: x, y1: padT - 4, x2: x, y2: H - padB,
        stroke: isLimit ? "#c04016" : "#dfe3dc",
        "stroke-width": isLimit ? 2.2 : 1,
        "stroke-dasharray": isLimit ? "5 3" : t ? "3 3" : "none"
      }));
      svg.appendChild(svgEl("text", {
        x, y: H - 10, "text-anchor": "middle",
        fill: isLimit ? "#c04016" : "#767e86",
        "font-family": "JetBrains Mono, monospace", "font-size": isLimit ? 11.5 : 10.5, "font-weight": isLimit ? 700 : 500
      }, isLimit ? "96 GB GPU" : `${t} GB`));
    });

    svg.appendChild(svgEl("text", {
      x: padL + wOf(96), y: padT - 11, "text-anchor": "middle",
      fill: "#c04016", "font-family": "JetBrains Mono, monospace", "font-size": 10.5, "font-weight": 700
    }, "▼ 96 GB VRAM LIMIT"));

    DATA.MODEL_SIZES.forEach((m, i) => {
      const y = padT + i * rowH;
      const bh = 24;
      const by = y + (rowH - bh) / 2;
      const g = svgEl("g");

      if (m.highlight) {
        g.appendChild(svgEl("rect", {
          x: 4, y: y + 2, width: W - 8, height: rowH - 4, rx: 6,
          fill: "#e8f1fc", stroke: "#8fbcf0", "stroke-width": 1
        }));
      }

      g.appendChild(svgEl("text", {
        x: padL - 10, y: by + 10, "text-anchor": "end",
        fill: m.highlight ? "#15498a" : "#14171a",
        "font-family": "Inter, sans-serif", "font-size": 11.8, "font-weight": m.highlight ? 700 : 600
      }, m.name));
      g.appendChild(svgEl("text", {
        x: padL - 10, y: by + 23, "text-anchor": "end",
        fill: "#767e86", "font-family": "Inter, sans-serif", "font-size": 10
      }, m.sub));

      const bw = wOf(m.gb);
      const fill = m.fits ? (m.highlight ? "#2a78d6" : "#629ee6") : "#eb6834";
      g.appendChild(svgEl("rect", { x: padL, y: by, width: bw, height: bh, rx: 4, fill }));

      // If Flash-Next 4-bit has 94 GB Host RAM offload, draw a subtle stacked green segment next to label or pill
      if (m.host > 0 && m.fits) {
        const hw = Math.min(wOf(m.host), (W - padR - 4) - (padL + bw + 4));
        g.appendChild(svgEl("rect", {
          x: padL + bw + 3, y: by + 3, width: hw, height: bh - 6, rx: 3,
          fill: "#1baf7a", opacity: 0.85
        }));
        g.appendChild(svgEl("text", {
          x: padL + bw + 3 + hw / 2, y: by + bh / 2 + 3.5, "text-anchor": "middle",
          fill: "#ffffff", "font-family": "JetBrains Mono, monospace", "font-size": 9.8, "font-weight": 700
        }, "+94 GB Host RAM (PLE)"));
        g.appendChild(svgEl("text", {
          x: padL + bw / 2, y: by + bh / 2 + 4, "text-anchor": "middle",
          fill: "#ffffff", "font-family": "JetBrains Mono, monospace", "font-size": 10.5, "font-weight": 700
        }, "~74 GB GPU"));
      } else {
        const lbl = m.clip ? `~${m.gb} GB →` : `${m.gb} GB`;
        g.appendChild(svgEl("text", {
          x: padL + bw + 7, y: by + bh / 2 + 4,
          fill: m.fits ? "#14171a" : "#b8461a",
          "font-family": "JetBrains Mono, monospace", "font-size": 11.2, "font-weight": 700
        }, lbl));
      }

      bindTip(g, `<b>${m.name}</b><br>${m.note}<span class="tt-sub">${m.sub}</span>`);
      svg.appendChild(g);
    });

    wrap.appendChild(svg);
  }

  /* ------------------------------------------------------------------------
     Slide 4: Interactive 56.02 System Prompt Explorer
     ------------------------------------------------------------------------ */
  function initPromptExplorer() {
    const featList = document.getElementById("promptFeatList");
    const scrollBox = document.getElementById("promptScroll");
    if (!featList || !scrollBox) return;
    const blocks = Array.from(scrollBox.querySelectorAll(".p-block"));
    const btns = Array.from(featList.querySelectorAll(".feat-btn"));

    function selectSection(key) {
      btns.forEach((b) => b.classList.toggle("active", b.dataset.target === key));
      blocks.forEach((bl) => {
        const hit = bl.dataset.section === key;
        bl.classList.toggle("active", hit);
        if (hit) {
          scrollBox.scrollTo({ top: Math.max(0, bl.offsetTop - scrollBox.offsetTop - 8), behavior: "smooth" });
        }
      });
    }

    btns.forEach((btn) => btn.addEventListener("click", () => selectSection(btn.dataset.target)));
    blocks.forEach((bl) => {
      bl.style.cursor = "pointer";
      bl.addEventListener("click", () => selectSection(bl.dataset.section));
    });
  }

  /* ------------------------------------------------------------------------
     Slide 6: Synchronized KV Cache Prefix Matching + Live LS20 Game & Logs
     ------------------------------------------------------------------------ */
  let trimAnimRunning = true;
  let trimMode = "reread"; // "reread" | "splice"
  let trimStepFn = null;

  function initTrimWindowAnim() {
    const wrap = document.getElementById("trimWindowSvgWrap");
    const modeToggle = document.getElementById("trimModeToggle");
    const playBtn = document.getElementById("trimPlayBtn");
    const stepBtn = document.getElementById("trimStepBtn");
    const kvCanvas = document.getElementById("kvGameCanvas");
    const kvHitPill = document.getElementById("kvHitPill");
    const kvTurnVal = document.getElementById("kvTurnVal");
    const kvPrefixVal = document.getElementById("kvPrefixVal");
    const kvNewVal = document.getElementById("kvNewVal");
    const kvNotesLive = document.getElementById("kvNotesLive");
    const kvLogFeed = document.getElementById("kvLogFeed");
    const kvPhaseExplain = document.getElementById("kvPhaseExplain");
    if (!wrap) return;

    const WIN = 140;
    const KEEP = 52;
    const SYS_K = 6;
    const NOTES_K = 5;
    const PIN = SYS_K + NOTES_K; // 11k
    const SIZES = [7, 6, 9, 7, 8, 6, 9, 7, 8, 7, 9, 6, 8, 7, 9, 6, 8, 7, 9, 6, 8, 7];

    // Authentic LS20 agent log entries synced with real captured LS20 frames (rich CoT reasoning!)
    const LS20_SCRIPT = [
      { act: "UP",    think: "Goal-First analysis: segmenting the 64×64 grid shows a dark corridor network, a 5×5 multicolored avatar sprite near the bottom-left, two distinct pedestal tiles in the mid-corridor, and a locked target icon top-right displaying a 3×3 glyph. Hypothesis 1: action(1..4) moves the avatar 5 px on a discrete grid and drains the yellow energy bar at the bottom. Let's probe north first and measure exact bbox displacement.", code: "seg = current_frame.segmentation; action(1)", obs: "512px (+256 img tok) · Δ=52 px · avatar moved north 5 px", note: "Lv1: avatar steps 5 px/move; scanning top-right lock pattern." },
      { act: "UP",    think: "Confirmed: action(1) shifted avatar bbox cleanly by −5 px along Y and shortened the bottom energy bar by 2 px (Δ=52 px total). Because the northern hallway extends at least two more cells before intersecting a cross-corridor, I can batch two checked UP steps via run_checked() so we halt immediately if any hidden trigger fires along the corridor.", code: "run_checked([(1, 'step N'), (1, 'step N')])", obs: "512px (+256 img tok) · Δ=52 px · energy bar −1", note: "Lv1: avatar steps 5 px/move; energy bar decreases per move." },
      { act: "UP",    think: "We are now one cell south of the upper junction. Comparing the avatar's inner 3×3 key pattern against the lock icon at (48, 12) shows TWO mismatches: orientation is rotated 90° CCW and primary color index is blue (9) instead of orange (12). Let's inspect the two pedestal tiles nearby to see which one rotates vs recolors.", code: "action(1); print(find_pads(current_frame))", obs: "512px (+256 img tok) · Δ=52 px · 2 transform pads detected", note: "Lv1: 2 transform pads found; testing shape/color change." },
      { act: "UP",    think: "The northern corridor remains open and leads toward the upper-left quadrant. Before committing moves away from the center, I should verify whether the top wall is solid or wraps around, while tracking remaining energy (~80% left, ~24 moves remaining). Let's probe one cell north with run_checked().", code: "run_checked([(1, 'north wall probe')])", obs: "512px (+256 img tok) · Δ=52 px · corridor open", note: "Lv1: northern corridor open; lock requires matching 3×3 glyph." },
      { act: "UP",    think: "Notice the left pedestal carries a rotational symmetry marker while the right pedestal has a solid color border. Hypothesis 2: stepping directly onto a pedestal mutates our carried key glyph without consuming the pedestal. Let's advance and run check_rule() against our move history to rule out passive adjacency effects.", code: "action(1); check_rule('pad_transforms_key')", obs: "512px (+256 img tok) · Δ=52 px · hypothesis confirmed", note: "Lv1: CONFIRMED pad mutates key glyph; plan shortest route." },
      { act: "DOWN",  think: "Stepping south onto the lower transform pedestal at (26, 34) produced Δ=60 px instead of the usual 52 px — an extra 8 pixels changed right inside the key indicator panel! Inspecting the updated 3×3 matrix confirms our key glyph rotated 90° clockwise and now matches the lock's geometry. Only the color index still differs.", code: "action(2); inspect_key_glyph(current_frame)", obs: "512px (+256 img tok) · Δ=60 px · key glyph rotated 90°!", note: "Lv1: pad @ (26,34) rotates key 90°; energy remaining 74%." },
      { act: "DOWN",  think: "Great — geometry is locked in. Now we must NOT step back onto the rotation pad accidentally or we'll undo our alignment. Let's backtrack one cell south and route through the eastern branch toward the color-swap pedestal, verifying each cell is free of hazards.", code: "run_checked([(2, 'south'), (4, 'east branch')])", obs: "512px (+256 img tok) · Δ=52 px · east corridor aligned", note: "Lv1: pad @ (26,34) rotates key; routing via east corridor." },
      { act: "RIGHT", think: "Moving east along the central hallway. Segmentation confirms all background corridor walls are static (0 unexpected pixel drift outside avatar + energy bar). That means we can safely treat the level topology as a deterministic graph and solve the rest with BFS once we confirm the color-swap pad.", code: "action(4); seg = current_frame.segmentation", obs: "512px (+256 img tok) · Δ=52 px · clear path east", note: "Lv1: east corridor clear; 4 steps from target lock tile." },
      { act: "RIGHT", think: "Comparing key_box and lock_box matrices element-by-element confirms 9/9 shape positions match; only palette index 9→12 remains. Every previous turn in our prompt (70k+ tokens) is hitting GPU KV cache at 0 ms — only this turn's reasoning + 512 px frame costs compute. Continuing east.", code: "action(4); compare_glyphs(key_box, lock_box)", obs: "512px (+256 img tok) · Δ=52 px · 1 color mismatch left", note: "Lv1: glyph orientation matches; need color-swap pad next." },
      { act: "UP",    think: "We reached the eastern T-junction. The color-swap pad sits one cell north and one cell west. Let's detour north first, keeping a strict eye on our move budget so we have enough energy to walk straight into the top-right lock tile afterward without triggering a level reset.", code: "run_checked([(1, 'north to swap pad')])", obs: "512px (+256 img tok) · Δ=52 px · approaching pad", note: "Lv1: routing to color-swap pad before lock approach." },
      { act: "LEFT",  think: "Stepped onto the color-swap pedestal — Δ=54 px! Checking the HUD key sprite confirms its palette index flipped cleanly from 9 (blue) → 12 (orange). Both shape AND color now match the lock 100%. Updating our pinned notes so this verified rule survives any upcoming 140k context trim.", code: "action(3); print(key_palette(current_frame))", obs: "512px (+256 img tok) · Δ=54 px · key color updated!", note: "Lv1: color-swap pad verified! Key now matches lock." },
      { act: "LEFT",  think: "Running check_rule() across all 12 recorded moves verifies zero contradictions: 5 px discrete movement, 2 px energy decay/step, pad A rotates 90° CW, pad B swaps palette 9↔12. Now we just need a clean collision-free path straight to the lock entrance.", code: "action(3); check_rule('color_and_rot_match')", obs: "512px (+256 img tok) · Δ=52 px · 12/12 moves consistent", note: "Lv1: all rules verified (12/12); heading back to lock." },
      { act: "DOWN",  think: "Running our retained Python BFS helper over the segmented walkable corridor mask gives an exact 6-move shortest path to the lock tile while avoiding both transform pads (so we don't mutate the key again). Starting BFS execution south along the central corridor.", code: "path = bfs(grid, avatar, lock); action(2)", obs: "512px (+256 img tok) · Δ=52 px · path length = 6 moves", note: "Lv1: BFS route locked (6 moves remaining, energy safe)." },
      { act: "DOWN",  think: "BFS step 2/6 executed cleanly with exact Δ=52 px and zero unexpected wall collisions. Energy bar still has 11 moves of headroom (we only need 4 more moves). Notice our prompt is now climbing past 115k tokens — approaching the 140k trim threshold while still getting 94% KV cache prefix reuse!", code: "run_checked([(2, 'bfs step 2')])", obs: "512px (+256 img tok) · Δ=52 px · on track", note: "Lv1: BFS route executing cleanly (5 moves left)." },
      { act: "DOWN",  think: "Verifying static board invariant before the final turn into the lock alcove: diffing all non-avatar pixels confirms 0 moving hazards or timed gates on Level 1. Our key glyph + color remain an exact match for the lock target.", code: "action(2); assert_grid_static(prev, cur)", obs: "512px (+256 img tok) · Δ=52 px · board static", note: "Lv1: board static; key glyph + color match lock 100%." },
      { act: "UP",    think: "Context just survived a 140k trim! Because system prompt + notes stayed pinned at the top, I still remember every confirmed pad rule and our exact BFS path without re-exploring from scratch. Aligning north by 1 cell to line up directly with the lock entrance.", code: "action(1); seg = current_frame.segmentation", obs: "512px (+256 img tok) · Δ=56 px · aligned with lock!", note: "Lv1: aligned directly with lock entrance; final approach." },
      { act: "UP",    think: "Entering the final junction corridor. Re-verifying key sprite bbox against target lock confirms 100% pixel equality (9/9 cells identical in shape and palette index 12). Two steps east will trigger the level completion check.", code: "run_checked([(1, 'verify key intact')])", obs: "512px (+256 img tok) · Δ=52 px · key intact", note: "Lv1: key intact; 2 moves east to clear Level 1." },
      { act: "RIGHT", think: "Executing penultimate east move via run_checked(). Avatar is now directly adjacent (Manhattan distance = 1 cell) to the lock tile with 8 moves of spare energy remaining. Next action enters the lock.", code: "action(4); check_dist(avatar, lock)", obs: "512px (+256 img tok) · Δ=52 px · dist = 1 step", note: "Lv1: 1 step from lock; preparing Level 2 goal-first notes." },
      { act: "RIGHT", think: "Final entry step into the lock tile! Checking frame state transition to confirm Level 1 clears and immediately start Level 2 with our confirmed LS20 physics already recorded in pinned notes.", code: "action(4); print(current_frame.state)", obs: "512px (+256 img tok) · Δ=52 px · lock engaged!", note: "Lv1: lock engaged — carrying confirmed mechanics to Lv2." },
      { act: "DOWN",  think: "Probing the next room layout using our retained BFS + segmentation helpers. Because prior rules (5 px step, energy decay, rotator/color pads) persist in notes, we skip blind random exploration and immediately locate the new pads.", code: "action(2); seg = current_frame.segmentation", obs: "512px (+256 img tok) · Δ=52 px · mapping new room", note: "Lv2: reusing confirmed 5px step & pad mechanics from notes." },
      { act: "DOWN",  think: "Appending newly observed Level 2 pad coordinates into notes head+tail so core game rules + current level coordinates stay pinned above the fold across every future 140k context trim.", code: "action(2); update_notes('pad mechanics')", obs: "512px (+256 img tok) · Δ=52 px · notes synced", note: "Lv2: notes synced (5.6k) — survives any 140k context trim." }
    ];

    // Load real captured LS20 64×64 frames (instant playback!)
    let realFrames = [];
    const kvCtx = kvCanvas ? kvCanvas.getContext("2d") : null;
    function drawRealFrame(idx) {
      if (!kvCtx || !realFrames.length) return;
      const fr = realFrames[idx % realFrames.length];
      const rle = fr.rle;
      let pos = 0;
      for (let i = 0; i < rle.length; i += 2) {
        const color = ARC_PALETTE[rle[i] & 15] || "#000000";
        const cnt = rle[i + 1];
        kvCtx.fillStyle = color;
        for (let k = 0; k < cnt; k++) {
          const r = (pos >> 6);
          const c = (pos & 63);
          kvCtx.fillRect(c, r, 1, 1);
          pos++;
        }
      }
    }
    fetch("assets/ls20-demo-frames.json")
      .then((r) => r.json())
      .then((arr) => {
        if (Array.isArray(arr) && arr.length) {
          realFrames = arr;
          drawRealFrame(Math.max(0, nextTurnId - 1));
        }
      })
      .catch(() => {});

    // SVG layout: Dual-track Prompt Tokens (left) + GPU KV Cache State (right)
    const VW = 560, VH = 472;
    const P0 = 14, P1 = 236, PW = P1 - P0;     // Prompt Token track (222 px)
    const K0 = 250, K1 = 442, KW = K1 - K0;    // GPU KV Cache track (192 px)
    const BY0 = 36, BY1 = 456, BH = BY1 - BY0;
    const PX_PER_K = (BH - 10) / WIN;

    const svg = svgEl("svg", { viewBox: `0 0 ${VW} ${VH}`, preserveAspectRatio: "xMidYMin meet" });
    wrap.innerHTML = "";
    wrap.appendChild(svg);

    // Column Headers
    svg.appendChild(svgEl("text", {
      x: P0 + 4, y: BY0 - 12, fill: "#5a3d2e",
      "font-family": "Inter, sans-serif", "font-size": 11.2, "font-weight": 700
    }, "Prompt Tokens (0 → 140k)"));
    svg.appendChild(svgEl("text", {
      x: K0 + 4, y: BY0 - 12, fill: "#166534",
      "font-family": "Inter, sans-serif", "font-size": 11.2, "font-weight": 700
    }, "GPU KV Cache (Prefix Match)"));

    // Outer tracks
    svg.appendChild(svgEl("rect", {
      x: P0, y: BY0, width: PW, height: BH, rx: 8,
      fill: "#fdf6ee", stroke: "#e2cbb6", "stroke-width": 1.4
    }));
    svg.appendChild(svgEl("rect", {
      x: K0, y: BY0, width: KW, height: BH, rx: 8,
      fill: "#f7faf8", stroke: "#c4dccb", "stroke-width": 1.4
    }));

    // Pinned System Prompt + Notes (Prompt + KV Cache HIT)
    const sysY = BY0 + 5;
    const sysH = SYS_K * PX_PER_K - 2;
    svg.appendChild(svgEl("rect", { x: P0 + 5, y: sysY, width: PW - 10, height: sysH, rx: 4, fill: "#efe0d0", stroke: "#c8af98", "stroke-width": 1.1 }));
    svg.appendChild(svgEl("text", { x: P0 + 12, y: sysY + sysH / 2 + 3.5, fill: "#5a3d2e", "font-family": "Inter, sans-serif", "font-size": 10.2, "font-weight": 700 }, "system prompt"));
    svg.appendChild(svgEl("text", { x: P1 - 12, y: sysY + sysH / 2 + 3.5, "text-anchor": "end", fill: "#8f6f5c", "font-family": "JetBrains Mono, monospace", "font-size": 9.2 }, "5.4k"));

    svg.appendChild(svgEl("rect", { x: K0 + 5, y: sysY, width: KW - 10, height: sysH, rx: 4, fill: "#e6f5ea", stroke: "#7bc08c", "stroke-width": 1.1 }));
    svg.appendChild(svgEl("text", { x: K0 + KW / 2, y: sysY + sysH / 2 + 3.5, "text-anchor": "middle", fill: "#166534", "font-family": "JetBrains Mono, monospace", "font-size": 9.4, "font-weight": 700 }, "✓ KV HIT · 0 ms"));

    const notesY = sysY + sysH + 3;
    const notesH = NOTES_K * PX_PER_K - 2;
    svg.appendChild(svgEl("rect", { x: P0 + 5, y: notesY, width: PW - 10, height: notesH, rx: 4, fill: "#f4e4ee", stroke: "#9c5a8e", "stroke-width": 1.1 }));
    svg.appendChild(svgEl("text", { x: P0 + 12, y: notesY + notesH / 2 + 3.5, fill: "#74365f", "font-family": "Inter, sans-serif", "font-size": 10.2, "font-weight": 700 }, "notes (pinned)"));
    svg.appendChild(svgEl("text", { x: P1 - 12, y: notesY + notesH / 2 + 3.5, "text-anchor": "end", fill: "#8f5f7d", "font-family": "JetBrains Mono, monospace", "font-size": 9.2 }, "5.6k"));

    svg.appendChild(svgEl("rect", { x: K0 + 5, y: notesY, width: KW - 10, height: notesH, rx: 4, fill: "#e6f5ea", stroke: "#7bc08c", "stroke-width": 1.1 }));
    svg.appendChild(svgEl("text", { x: K0 + KW / 2, y: notesY + notesH / 2 + 3.5, "text-anchor": "middle", fill: "#166534", "font-family": "JetBrains Mono, monospace", "font-size": 9.4, "font-weight": 700 }, "✓ KV HIT · 0 ms"));

    const turnStartY = notesY + notesH + 4;
    const dynamicLayer = svgEl("g");
    svg.appendChild(dynamicLayer);

    // Far-right summary readout inside SVG
    const countNum = svgEl("text", {
      x: K1 + 12, y: BY0 + 30, fill: "#2a1a12",
      "font-family": "JetBrains Mono, monospace", "font-size": 21, "font-weight": 800
    }, "18k");
    const countSub = svgEl("text", {
      x: K1 + 12, y: BY0 + 46, fill: "#8f6f5c",
      "font-family": "Inter, sans-serif", "font-size": 10.5, "font-weight": 600
    }, "/ 140k max");
    const statusPill = svgEl("text", {
      x: K1 + 12, y: BY0 + 66, fill: "#166534",
      "font-family": "JetBrains Mono, monospace", "font-size": 9.4, "font-weight": 700
    }, "✓ PREFIX HIT");
    svg.appendChild(countNum);
    svg.appendChild(countSub);
    svg.appendChild(statusPill);

    const bracketLayer = svgEl("g");
    svg.appendChild(bracketLayer);

    // Simulation state
    let turns = [];
    let nextTurnId = 1;
    let state = "grow"; // "grow" | "cut" | "collapse" | "highlight"
    let stateElapsed = 0;
    let cutTurns = [];
    let keptTurns = [];
    let dropOffsetPx = 0;
    let lastAddedId = 1;
    let lastRenderedSig = "";

    function resetSim() {
      turns = [];
      nextTurnId = 1;
      // Start with 4 turns already played so audience sees live filling + KV HIT right away!
      for (let i = 0; i < 4; i++) {
        turns.push({ id: nextTurnId, k: SIZES[(nextTurnId - 1) % SIZES.length] });
        lastAddedId = nextTurnId;
        nextTurnId++;
      }
      state = "grow";
      stateElapsed = 0;
      cutTurns = [];
      keptTurns = [];
      lastRenderedSig = "";
    }

    function totalK(list) {
      return PIN + list.reduce((s, t) => s + t.k, 0);
    }

    function easeInOut(x) {
      const c = Math.max(0, Math.min(1, x));
      return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
    }

    function addNextOrStartTrim() {
      const sz = SIZES[(nextTurnId - 1) % SIZES.length];
      if (totalK(turns) + sz > WIN) {
        const kept = [];
        let acc = 0;
        for (let i = turns.length - 1; i >= 0; i--) {
          if (acc + turns[i].k > KEEP) break;
          kept.unshift(turns[i]);
          acc += turns[i].k;
        }
        const cutCount = turns.length - kept.length;
        cutTurns = turns.slice(0, cutCount);
        keptTurns = kept;
        dropOffsetPx = cutTurns.reduce((s, t) => s + t.k * PX_PER_K, 0);
        state = "cut";
        stateElapsed = 0;
      } else {
        turns.push({ id: nextTurnId, k: sz });
        lastAddedId = nextTurnId;
        nextTurnId++;
        if (nextTurnId > 44) resetSim();
      }
    }

    function drawDualBlock(y, h, id, k, promptStyle, kvStyle, kvLabel, dx = 0) {
      const bh = Math.max(8, h - 2);
      const g = svgEl("g", { opacity: promptStyle.opacity ?? 1 });

      // Prompt block (left column)
      g.appendChild(svgEl("rect", {
        x: P0 + 5 + dx, y, width: PW - 10, height: bh, rx: 3.5,
        fill: promptStyle.fill, stroke: promptStyle.stroke, "stroke-width": 1.05,
        "stroke-dasharray": promptStyle.dash || "none"
      }));
      // KV Cache block (right column)
      g.appendChild(svgEl("rect", {
        x: K0 + 5 + dx, y, width: KW - 10, height: bh, rx: 3.5,
        fill: kvStyle.fill, stroke: kvStyle.stroke, "stroke-width": 1.05,
        "stroke-dasharray": kvStyle.dash || "none"
      }));

      if (h >= 12) {
        const entry = LS20_SCRIPT[(id - 1) % LS20_SCRIPT.length];
        g.appendChild(svgEl("text", {
          x: P0 + 11 + dx, y: y + bh / 2 + 3.2, fill: promptStyle.txt || "#2a1a12",
          "font-family": "Inter, sans-serif", "font-size": 9.8, "font-weight": 600
        }, `turn ${id} · ${entry.act}`));
        g.appendChild(svgEl("text", {
          x: P1 - 11 + dx, y: y + bh / 2 + 3.2, "text-anchor": "end", fill: promptStyle.kTxt || "#8f6f5c",
          "font-family": "JetBrains Mono, monospace", "font-size": 9.2
        }, `${k}k`));

        g.appendChild(svgEl("text", {
          x: K0 + KW / 2 + dx, y: y + bh / 2 + 3.2, "text-anchor": "middle", fill: kvStyle.txt || "#166534",
          "font-family": "JetBrains Mono, monospace", "font-size": 9.0, "font-weight": 700
        }, kvLabel));
      }
      dynamicLayer.appendChild(g);
    }

    function drawBracket(y0, y1, color, line1, line2) {
      const bx = K1 + 8;
      bracketLayer.appendChild(svgEl("path", {
        d: `M ${bx - 3} ${y0} L ${bx + 2} ${y0} L ${bx + 2} ${y1} L ${bx - 3} ${y1}`,
        fill: "none", stroke: color, "stroke-width": 1.7
      }));
      const midY = (y0 + y1) / 2;
      bracketLayer.appendChild(svgEl("text", {
        x: bx + 8, y: midY - 2, fill: color,
        "font-family": "Inter, sans-serif", "font-size": 10.5, "font-weight": 700
      }, line1));
      if (line2) {
        bracketLayer.appendChild(svgEl("text", {
          x: bx + 8, y: midY + 12, fill: color,
          "font-family": "JetBrains Mono, monospace", "font-size": 9.2, "font-weight": 600
        }, line2));
      }
    }

    function syncRightPanel() {
      const sig = `${state}|${trimMode}|${turns.length}|${lastAddedId}|${cutTurns.length}|${keptTurns.length}`;
      if (sig === lastRenderedSig) return;
      lastRenderedSig = sig;

      const latestTurn = (state === "collapse" || state === "highlight")
        ? keptTurns[keptTurns.length - 1]
        : turns[turns.length - 1];
      const latestId = latestTurn ? latestTurn.id : 1;
      const latestScript = LS20_SCRIPT[(latestId - 1) % LS20_SCRIPT.length];

      // Draw real LS20 board frame matching this turn!
      drawRealFrame(latestId);

      if (kvNotesLive) kvNotesLive.textContent = latestScript.note;

      const isSplice = trimMode === "splice";
      if (state === "grow") {
        const tot = totalK(turns);
        const newK = latestTurn ? latestTurn.k : 7;
        const cachedK = Math.max(PIN, tot - newK);
        const hitPct = Math.round((cachedK / tot) * 100);
        if (kvTurnVal) kvTurnVal.textContent = `Turn ${latestId} · ${latestScript.act}`;
        if (kvPrefixVal) kvPrefixVal.textContent = `${cachedK}k / 140k`;
        if (kvNewVal) kvNewVal.textContent = `+${newK}k new`;
        if (kvHitPill) {
          kvHitPill.className = "kv-hit-pill";
          kvHitPill.textContent = `✓ KV HIT ${hitPct}% (${cachedK}k reused)`;
        }
        if (kvPhaseExplain) {
          kvPhaseExplain.className = "kv-phase-bar";
          kvPhaseExplain.innerHTML = `<strong>Prefix match (✓ KV HIT):</strong> Prior <code>${cachedK}k</code> tokens match byte-for-byte in GPU KV cache (<code>0 ms</code>) — only Turn ${latestId} (<code>+${newK}k</code>) is prefilled &amp; decoded.`;
        }
      } else if (state === "cut") {
        const cutK = cutTurns.reduce((s, t) => s + t.k, 0);
        if (kvTurnVal) kvTurnVal.textContent = `OVERFLOW @ 140k`;
        if (kvPrefixVal) kvPrefixVal.textContent = `cut ${cutTurns.length} old turns`;
        if (kvNewVal) kvNewVal.textContent = `−${cutK}k dropped`;
        if (kvHitPill) {
          kvHitPill.className = "kv-hit-pill cut";
          kvHitPill.textContent = `✂ TRIMMING ${cutK}k OLD TURNS`;
        }
        if (kvPhaseExplain) {
          kvPhaseExplain.className = "kv-phase-bar cut";
          kvPhaseExplain.innerHTML = `<strong>140k overflow:</strong> Cut earliest ${cutTurns.length} turns (<code>~${cutK}k</code>) to shrink KV; pinned <code>system</code> + <code>notes</code> protect all discovered LS20 rules.`;
        }
      } else {
        const keptK = keptTurns.reduce((s, t) => s + t.k, 0);
        const tot = PIN + keptK;
        if (kvTurnVal) kvTurnVal.textContent = isSplice ? `SPLICED (${tot}k)` : `RE-PREFILL (${tot}k)`;
        if (kvPrefixVal) kvPrefixVal.textContent = isSplice ? `${tot}k KV kept` : `${PIN}k pinned hit`;
        if (kvNewVal) kvNewVal.textContent = isSplice ? `0 ms prefill` : `${keptK}k re-read`;
        if (kvHitPill) {
          kvHitPill.className = "kv-hit-pill " + (isSplice ? "splice" : "miss");
          kvHitPill.textContent = isSplice ? `⚡ KV SPLICED · 0 ms` : `✗ PREFIX SHIFT · RE-PREFILL ${keptK}k`;
        }
        if (kvPhaseExplain) {
          kvPhaseExplain.className = "kv-phase-bar " + (isSplice ? "splice" : "miss");
          kvPhaseExplain.innerHTML = isSplice
            ? `<strong>KV Splicing (0 ms):</strong> Surviving <code>~${keptK}k</code> KV blocks slide straight up under <code>notes</code> — skips re-prefill, but lossy RoPE shift lost <strong>3/3</strong> on Kaggle.`
            : `<strong>Prefix mismatch → Re-Prefill / Free Swap:</strong> Removing turns 1–${cutTurns.length} shifted token positions right after <code>notes</code>, forcing a <code>~${keptK}k</code> re-prefill (8% of clock) — the one <em>free</em> moment to swap lanes.`;
        }
      }

      // Render synchronized live agent log feed (most recent 3 rich turns so full CoT reasoning is super readable!)
      if (!kvLogFeed) return;
      kvLogFeed.innerHTML = "";
      let displayItems = [];
      if (state === "grow") {
        const slice = turns.slice(-3);
        displayItems = slice.map((t, idx) => ({
          t,
          cls: idx === slice.length - 1 ? "is-new" : "",
          badge: idx === slice.length - 1 ? `⚡ NEW +${t.k}k (prefill+dec)` : `✓ KV HIT · ${t.k}k (0 ms)`
        }));
      } else if (state === "cut") {
        const cutPreview = cutTurns.slice(0, 1).map((t) => ({ t, cls: "is-cut", badge: `✂ TRIMMED (−${t.k}k)` }));
        const keptPreview = keptTurns.slice(-2).map((t) => ({ t, cls: "", badge: `KEPT · ${t.k}k` }));
        displayItems = [...cutPreview, ...keptPreview];
      } else {
        const slice = keptTurns.slice(-3);
        displayItems = slice.map((t) => ({
          t,
          cls: isSplice ? "is-spliced" : "is-reread",
          badge: isSplice ? `⚡ KV SPLICED · 0 ms` : `✗ RE-PREFILL · ${t.k}k`
        }));
      }

      displayItems.forEach(({ t, cls, badge }) => {
        const s = LS20_SCRIPT[(t.id - 1) % LS20_SCRIPT.length];
        const card = document.createElement("div");
        card.className = `kv-turn-card ${cls}`;
        card.innerHTML = `
          <div class="kv-tc-head">
            <span class="kv-tc-id">Turn ${t.id} · ${s.act} (+${t.k}k tok)</span>
            <span class="kv-tc-badge">${badge}</span>
          </div>
          <div class="kv-tc-think">&lt;think&gt; ${s.think}</div>
          <div class="kv-tc-code">${s.code}</div>
          <div class="kv-tc-obs">obs: ${s.obs}</div>
        `;
        kvLogFeed.appendChild(card);
      });
      kvLogFeed.scrollTop = kvLogFeed.scrollHeight;
    }

    function render() {
      dynamicLayer.innerHTML = "";
      bracketLayer.innerHTML = "";

      if (state === "grow") {
        let curY = turnStartY;
        turns.forEach((t, idx) => {
          const h = t.k * PX_PER_K;
          const isLatest = idx === turns.length - 1;
          drawDualBlock(
            curY, h, t.id, t.k,
            { fill: isLatest ? "#e3eefc" : "#f6d6c1", stroke: isLatest ? "#2a78d6" : "#c4561f", txt: isLatest ? "#15498a" : "#2a1a12" },
            isLatest
              ? { fill: "#dceafa", stroke: "#2a78d6", txt: "#15498a" }
              : { fill: "#e6f5ea", stroke: "#7bc08c", txt: "#166534" },
            isLatest ? "⚡ NEW (+prefill)" : "✓ KV HIT (0 ms)"
          );
          curY += h;
        });
        const tot = totalK(turns);
        countNum.textContent = `${tot}k`;
        countNum.setAttribute("fill", tot >= 125 ? "#c4561f" : "#2a1a12");
        statusPill.textContent = tot >= 125 ? "NEAR 140k LIMIT" : "✓ PREFIX MATCH";
        statusPill.setAttribute("fill", tot >= 125 ? "#c4561f" : "#166534");
      } else if (state === "cut") {
        const p = easeInOut(stateElapsed / 1000);
        let curY = turnStartY;
        const cutTop = curY;
        cutTurns.forEach((t) => {
          const h = t.k * PX_PER_K;
          drawDualBlock(
            curY, h, t.id, t.k,
            { fill: "#ecded0", stroke: "#bea591", dash: "4 3", opacity: 1 - p * 0.72, txt: "#8f6f5c", kTxt: "#a88f7e" },
            { fill: "#f2ece8", stroke: "#c49a89", dash: "4 3", txt: "#9a441d" },
            "✂ EVICT KV",
            -p * 10
          );
          curY += h;
        });
        const cutBot = curY - 2;
        keptTurns.forEach((t) => {
          const h = t.k * PX_PER_K;
          drawDualBlock(
            curY, h, t.id, t.k,
            { fill: "#f6d6c1", stroke: "#c4561f" },
            { fill: "#e6f5ea", stroke: "#7bc08c", txt: "#166534" },
            "kept tail"
          );
          curY += h;
        });
        countNum.textContent = "140k!";
        countNum.setAttribute("fill", "#c4561f");
        statusPill.textContent = "OVERFLOW → TRIM";
        statusPill.setAttribute("fill", "#c4561f");
        drawBracket(cutTop + 2, cutBot, "#b8461a", "cut away", `~${cutTurns.reduce((s, t) => s + t.k, 0)}k evicted`);
      } else if (state === "collapse" || state === "highlight") {
        const p = state === "collapse" ? easeInOut(stateElapsed / 900) : 1;
        const shift = dropOffsetPx * (1 - p);
        let curY = turnStartY + shift;
        const keptTop = curY;
        const isSplice = trimMode === "splice";
        keptTurns.forEach((t) => {
          const h = t.k * PX_PER_K;
          drawDualBlock(
            curY, h, t.id, t.k,
            {
              fill: isSplice ? "#e6f7f0" : "#e8eaf8",
              stroke: isSplice ? "#1baf7a" : "#4d56b8",
              txt: isSplice ? "#0f6848" : "#2e3585",
              kTxt: isSplice ? "#13795b" : "#4d56b8"
            },
            {
              fill: isSplice ? "#ddf6ec" : "#e5e6f8",
              stroke: isSplice ? "#1baf7a" : "#4d56b8",
              txt: isSplice ? "#0f6848" : "#323996"
            },
            isSplice ? "⚡ SPLICED (0 ms)" : "✗ RE-PREFILL"
          );
          curY += h;
        });
        const keptBot = curY - 2;
        const tot = totalK(keptTurns);
        countNum.textContent = `${tot}k`;
        countNum.setAttribute("fill", isSplice ? "#13795b" : "#4d56b8");
        statusPill.textContent = isSplice ? "⚡ KV SPLICED ↑" : "✗ PREFIX SHIFT";
        statusPill.setAttribute("fill", isSplice ? "#13795b" : "#4d56b8");
        drawBracket(
          keptTop + 2, keptBot,
          isSplice ? "#13795b" : "#4d56b8",
          isSplice ? "KV spliced ↑" : "re-prefill ~52k",
          isSplice ? "0 ms (lossy)" : "or free swap"
        );
      }

      syncRightPanel();
    }

    function advanceState(dt) {
      stateElapsed += dt;
      if (state === "grow" && stateElapsed >= 950) {
        stateElapsed = 0;
        addNextOrStartTrim();
      } else if (state === "cut" && stateElapsed >= 1150) {
        state = "collapse";
        stateElapsed = 0;
      } else if (state === "collapse" && stateElapsed >= 950) {
        state = "highlight";
        stateElapsed = 0;
      } else if (state === "highlight" && stateElapsed >= 1650) {
        turns = keptTurns.slice();
        state = "grow";
        stateElapsed = 0;
      }
      render();
    }

    trimStepFn = () => {
      trimAnimRunning = false;
      if (playBtn) { playBtn.textContent = "Play"; playBtn.classList.remove("active"); }
      if (state === "grow") {
        stateElapsed = 0;
        addNextOrStartTrim();
        if (state === "cut") stateElapsed = 650;
      } else if (state === "cut") {
        state = "collapse";
        stateElapsed = 900;
      } else if (state === "collapse") {
        state = "highlight";
        stateElapsed = 400;
      } else {
        turns = keptTurns.slice();
        state = "grow";
        stateElapsed = 0;
      }
      render();
    };

    let lastTs = 0;
    function rafLoop(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(80, ts - lastTs);
      lastTs = ts;
      if (trimAnimRunning && current === 5) {
        advanceState(dt);
      }
      requestAnimationFrame(rafLoop);
    }

    modeToggle?.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        modeToggle.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        trimMode = btn.dataset.mode;
        render();
      });
    });

    playBtn?.addEventListener("click", () => {
      trimAnimRunning = !trimAnimRunning;
      playBtn.textContent = trimAnimRunning ? "Pause" : "Play";
      playBtn.classList.toggle("active", trimAnimRunning);
    });

    stepBtn?.addEventListener("click", () => trimStepFn?.());

    resetSim();
    render();
    requestAnimationFrame(rafLoop);
  }

  /* ------------------------------------------------------------------------
     Slide 11: Board vs Kaggle Paired Delta Chart (DELTA2)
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

    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMin meet" });
    const minX = -12.5, maxX = 10.0;
    const xOf = (v) => padL + ((v - minX) / (maxX - minX)) * (W - padL - padR);

    const defs = svgEl("defs");
    [["arr-blue", "#2a78d6"], ["arr-orange", "#eb6834"], ["arr-grey", "#858b91"]].forEach(([id, col]) => {
      const m = svgEl("marker", { id, viewBox: "0 0 10 10", refX: "8", refY: "5", markerWidth: "6", markerHeight: "6", orient: "auto-start-reverse" });
      m.appendChild(svgEl("path", { d: "M 0 1.5 L 9 5 L 0 8.5 z", fill: col }));
      defs.appendChild(m);
    });
    svg.appendChild(defs);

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
        g.appendChild(svgEl("rect", { x: 4, y: y - rowH / 2 + 1, width: W - 8, height: rowH - 2, rx: 4, fill: "#fdeee7", opacity: 0.72 }));
      } else if (i % 2 === 1) {
        g.appendChild(svgEl("rect", { x: 4, y: y - rowH / 2 + 1, width: W - 8, height: rowH - 2, rx: 4, fill: "#f7f8f5", opacity: 0.8 }));
      }

      g.appendChild(svgEl("text", {
        x: padL - 12, y: y + 4, "text-anchor": "end",
        fill: isDisagree ? "#8a2f0e" : "#14171a",
        "font-family": "Inter, sans-serif", "font-size": 12.5, "font-weight": isWin || isDisagree ? 600 : 500
      }, name));

      const xk = xOf(k);
      if (b !== null) {
        const xb = xOf(b);
        const dir = xk > xb ? 1 : -1;
        if (Math.abs(xk - xb) > 10) {
          g.appendChild(svgEl("line", { x1: xb + dir * 4, y1: y, x2: xk - dir * 8, y2: y, stroke: color, "stroke-width": 2.2, "marker-end": marker }));
        }
        g.appendChild(svgEl("circle", { cx: xb, cy: y, r: 4.5, fill: color }));
      }
      g.appendChild(svgEl("circle", { cx: xk, cy: y, r: 5.5, fill: "#ffffff", stroke: color, "stroke-width": 2.4 }));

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

    svg.appendChild(svgEl("text", {
      x: xOf(0), y: H - 6, "text-anchor": "middle", fill: "#767e86",
      "font-family": "JetBrains Mono, monospace", "font-size": 10.5
    }, "Score delta vs. control package (grey band = ±1.9 board SD)"));

    wrap.appendChild(svg);
  }

  /* ------------------------------------------------------------------------
     Slide 8: Memory Allocation Shift (MEM, Tall Detailed View)
     ------------------------------------------------------------------------ */
  function renderMemTall() {
    const wrap = document.getElementById("chartMemTall");
    if (!wrap) return;
    wrap.innerHTML = "";
    const W = 700, H = 260;
    const padL = 152, padR = 132, padT = 8, padB = 26;
    const rowH = (H - padT - padB) / DATA.MEM.length;
    const colors = ["#2a78d6", "#eb6834", "#1baf7a", "#eda100", "#c2c7cc"];
    const names = ["Weights", "Draft + cache", "History KV", "Mamba", "Buffers"];
    const maxG = 95.5;
    const wOf = (g) => (g / maxG) * (W - padL - padR);
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMin meet" });

    [0, 25, 50, 75, 95].forEach((t) => {
      const x = padL + wOf(t);
      svg.appendChild(svgEl("line", { x1: x, y1: padT, x2: x, y2: H - padB, stroke: "#e5e8e2", "stroke-dasharray": t ? "3 3" : "none" }));
      svg.appendChild(svgEl("text", { x, y: H - 7, "text-anchor": "middle", fill: "#767e86", "font-family": "JetBrains Mono, monospace", "font-size": 10 }, `${t}G`));
    });

    DATA.MEM.forEach((m, i) => {
      const y = padT + i * rowH;
      const bh = Math.min(28, rowH - 12);
      const by = y + (rowH - bh) / 2;
      const g = svgEl("g");
      if (m.star) {
        g.appendChild(svgEl("rect", { x: 2, y: y + 2, width: W - 4, height: rowH - 4, rx: 5, fill: "#eaf5ec" }));
      }
      g.appendChild(svgEl("text", {
        x: padL - 10, y: by + bh / 2 - 2, "text-anchor": "end",
        fill: m.star ? "#1f6b30" : "#14171a",
        "font-family": "Inter, sans-serif", "font-size": 11.5, "font-weight": m.star ? 700 : 600
      }, m.n));
      g.appendChild(svgEl("text", {
        x: padL - 10, y: by + bh / 2 + 11, "text-anchor": "end",
        fill: "#767e86", "font-family": "JetBrains Mono, monospace", "font-size": 9.8
      }, m.d));

      let cx = padL;
      m.p.forEach((val, idx) => {
        if (val <= 0) return;
        const sw = wOf(val);
        const r = svgEl("rect", { x: cx, y: by, width: Math.max(1, sw - 1.5), height: bh, rx: 3, fill: colors[idx] });
        bindTip(r, `<b>${m.d} · ${m.n}</b><br>${names[idx]}: <b>${val.toFixed(2)} GiB</b><br>KV capacity: <b>${m.kv} tok</b> · <b>${m.lanes} games</b>`);
        g.appendChild(r);
        if (sw > 38 && (idx === 0 || idx === 2)) {
          g.appendChild(svgEl("text", {
            x: cx + sw / 2, y: by + bh / 2 + 3.5, "text-anchor": "middle",
            fill: "#ffffff", "font-family": "JetBrains Mono, monospace", "font-size": 10, "font-weight": 700,
            "pointer-events": "none"
          }, `${val.toFixed(1)}G`));
        }
        cx += sw;
      });

      g.appendChild(svgEl("text", {
        x: padL + wOf(95.5) + 9, y: by + bh / 2 + 4,
        fill: m.star ? "#1f6b30" : "#14171a",
        "font-family": "JetBrains Mono, monospace", "font-size": 11, "font-weight": 700
      }, `${m.kv} · ${m.lanes}g`));

      svg.appendChild(g);
    });
    wrap.appendChild(svg);
  }

  /* ------------------------------------------------------------------------
     Slide 9: Decode Step Profile (STEP), Lanes Curve (LANES), Throughput (LADDER)
     ------------------------------------------------------------------------ */
  function renderStep() {
    const wrap = document.getElementById("chartStep");
    if (!wrap) return;
    wrap.innerHTML = "";
    const W = 540, H = 205;
    const padL = 195, padR = 72, padT = 4, padB = 6;
    const rowH = (H - padT - padB) / DATA.STEP.length;
    const maxV = 16.5;
    const total = DATA.STEP.reduce((s, x) => s + x[1], 0);
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMin meet" });

    DATA.STEP.forEach(([name, ms], i) => {
      const y = padT + i * rowH;
      const bh = Math.min(14, rowH - 6);
      const by = y + (rowH - bh) / 2;
      const bw = (ms / maxV) * (W - padL - padR);
      const pct = Math.round((ms / total) * 100);
      const g = svgEl("g");
      g.appendChild(svgEl("text", {
        x: padL - 8, y: by + bh / 2 + 3.5, "text-anchor": "end",
        fill: i === 0 ? "#14171a" : "#434a52",
        "font-family": "Inter, sans-serif", "font-size": 11, "font-weight": i === 0 ? 700 : 500
      }, name));
      g.appendChild(svgEl("rect", {
        x: padL, y: by, width: Math.max(3, bw), height: bh, rx: 3,
        fill: i === 0 ? "#2a78d6" : i < 3 ? "#629ee6" : "#b5c2d1"
      }));
      g.appendChild(svgEl("text", {
        x: padL + bw + 6, y: by + bh / 2 + 3.5,
        fill: i === 0 ? "#19539b" : "#434a52",
        "font-family": "JetBrains Mono, monospace", "font-size": 10.5, "font-weight": i === 0 ? 700 : 500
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
    const W = 540, H = 205;
    const padL = 52, padR = 24, padT = 14, padB = 30;
    const xOf = (g) => padL + ((g - 10) / 40) * (W - padL - padR);
    const yOf = (ms) => padT + (1 - ms / 95) * (H - padT - padB);
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMin meet" });

    [0, 25, 50, 75].forEach((t) => {
      const y = yOf(t);
      svg.appendChild(svgEl("line", { x1: padL, y1: y, x2: W - padR, y2: y, stroke: "#e5e8e2", "stroke-dasharray": t ? "3 3" : "none" }));
      svg.appendChild(svgEl("text", { x: padL - 8, y: y + 4, "text-anchor": "end", fill: "#767e86", "font-family": "JetBrains Mono, monospace", "font-size": 10.2 }, `${t} ms`));
    });
    [13, 20, 24, 28, 32, 40, 48].forEach((g) => {
      svg.appendChild(svgEl("text", {
        x: xOf(g), y: H - 10, "text-anchor": "middle",
        fill: g === 32 ? "#1f6b30" : "#767e86",
        "font-family": "JetBrains Mono, monospace", "font-size": 10.2, "font-weight": g === 32 ? 700 : 500
      }, `${g}g`));
    });

    const linPts = DATA.LANES.map(([g]) => [xOf(g), yOf(24.0 * (g / 13))]);
    const meaPts = DATA.LANES.map(([g, ms]) => [xOf(g), yOf(ms)]);
    svg.appendChild(svgEl("polygon", { points: [...linPts, ...meaPts.slice().reverse()].map((p) => p.join(",")).join(" "), fill: "#2a78d6", opacity: 0.10 }));
    svg.appendChild(svgEl("polyline", { points: linPts.map((p) => p.join(",")).join(" "), fill: "none", stroke: "#8f959a", "stroke-width": 1.8, "stroke-dasharray": "5 4" }));
    svg.appendChild(svgEl("polyline", { points: meaPts.map((p) => p.join(",")).join(" "), fill: "none", stroke: "#2a78d6", "stroke-width": 2.8 }));

    svg.appendChild(svgEl("text", {
      x: xOf(32) - 18, y: yOf(59.1) - 11, "text-anchor": "end",
      fill: "#666e75", "font-family": "JetBrains Mono, monospace", "font-size": 10.2,
      "paint-order": "stroke", stroke: "#ffffff", "stroke-width": 4
    }, "linear: 59.1 ms"));
    svg.appendChild(svgEl("text", {
      x: xOf(32) + 8, y: yOf(38.5) + 17, "text-anchor": "start",
      fill: "#1f6b30", "font-family": "JetBrains Mono, monospace", "font-size": 10.8, "font-weight": 700,
      "paint-order": "stroke", stroke: "#ffffff", "stroke-width": 4
    }, "32g: 38.5 ms (−35%)"));

    DATA.LANES.forEach(([games, ms]) => {
      const lin = (24.0 * games / 13).toFixed(1);
      const c = svgEl("circle", {
        cx: xOf(games), cy: yOf(ms), r: games === 32 ? 5.2 : 3.8,
        fill: games === 32 ? "#2b8a3e" : "#2a78d6", stroke: "#fff", "stroke-width": 1.8
      });
      bindTip(c, `<b>${games} concurrent games</b><br>Measured step: <b>${ms} ms</b><br>Linear scaling would be: <b>${lin} ms</b>`);
      svg.appendChild(c);
    });
    wrap.appendChild(svg);
  }

  function renderLadder() {
    const wrap = document.getElementById("chartLadder");
    if (!wrap) return;
    wrap.innerHTML = "";
    const W = 580, H = 430;
    const padL = 178, padR = 92, padT = 12, padB = 26;
    const rowH = (H - padT - padB) / DATA.LADDER.length;
    const maxV = 2600;
    const wOf = (v) => (v / maxV) * (W - padL - padR);

    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMin meet" });
    const defs = svgEl("defs");
    const pat = svgEl("pattern", { id: "hatchPat", width: 8, height: 8, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" });
    pat.appendChild(svgEl("rect", { width: 8, height: 8, fill: "#f4f5f0" }));
    pat.appendChild(svgEl("line", { x1: 0, y1: 0, x2: 0, y2: 8, stroke: "#8f959a", "stroke-width": 2.4 }));
    defs.appendChild(pat);
    svg.appendChild(defs);

    [0, 500, 1000, 1500, 2000, 2500].forEach((t) => {
      const x = padL + wOf(t);
      svg.appendChild(svgEl("line", { x1: x, y1: padT, x2: x, y2: H - padB, stroke: "#e5e8e2", "stroke-dasharray": t ? "3 3" : "none" }));
      svg.appendChild(svgEl("text", { x, y: H - 7, "text-anchor": "middle", fill: "#767e86", "font-family": "JetBrains Mono, monospace", "font-size": 10.5 }, t === 0 ? "0" : t.toLocaleString()));
    });

    DATA.LADDER.forEach((r, i) => {
      const y = padT + i * rowH;
      const bh = Math.min(28, rowH - 14);
      const by = y + (rowH - bh) / 2;
      const bw = wOf(r.tok);
      const g = svgEl("g");
      if (r.star) g.appendChild(svgEl("rect", { x: 2, y: y + 2, width: W - 4, height: rowH - 4, rx: 5, fill: "#eaf5ec" }));

      g.appendChild(svgEl("text", {
        x: padL - 10, y: by + bh / 2 - 2, "text-anchor": "end",
        fill: r.star ? "#1f6b30" : "#14171a",
        "font-family": "Inter, sans-serif", "font-size": 11.8, "font-weight": r.star ? 700 : 500
      }, r.n));
      g.appendChild(svgEl("text", {
        x: padL - 10, y: by + bh / 2 + 11, "text-anchor": "end",
        fill: "#767e86", "font-family": "JetBrains Mono, monospace", "font-size": 10
      }, `${r.d} · ${r.lanes} lanes`));

      g.appendChild(svgEl("rect", {
        x: padL, y: by, width: bw, height: bh, rx: 4,
        fill: r.ghost ? "url(#hatchPat)" : r.star ? "#2b8a3e" : "#2a78d6",
        stroke: r.ghost ? "#8f959a" : "none", "stroke-width": r.ghost ? 1.3 : 0
      }));
      g.appendChild(svgEl("text", {
        x: padL + bw + 7, y: by + bh / 2 + 4,
        fill: r.star ? "#1f6b30" : r.ghost ? "#767e86" : "#14171a",
        "font-family": "JetBrains Mono, monospace", "font-size": 12, "font-weight": 700
      }, `${r.tok.toLocaleString()}${r.star ? " ★" : ""}`));

      bindTip(g, `<b>${r.d} · ${r.n}</b><br>Whole-run speed: <b>${r.tok.toLocaleString()} tok/s</b><br>Concurrent decoding lanes: <b>${r.lanes}</b>${r.ghost ? '<span class="tt-sub">Faster build after 56.02 — scored lower on Kaggle.</span>' : ""}`);
      svg.appendChild(g);
    });
    wrap.appendChild(svg);
  }

  /* ------------------------------------------------------------------------
     Slide 11: Individual Improvements Compounding to 9.0× Throughput (TPS)
     X-axis = every individual improvement (#1 → #80 shipped + #81–#83 unshipped)
     Y-axis = compounded whole-run TPS (240 → 2,150 → 2,441 tok/s)
     ------------------------------------------------------------------------ */
  const TPS_IMPROVEMENTS_RAW = [
    // Wave 1: 240 -> 296 (vLLM tuning)
    { name: "vLLM batch tune", cat: "serve", w: 0.12, note: "Initial vLLM scheduling & batching tune (7 lanes)" },
    { name: "vLLM prefix cache", cat: "serve", w: 0.09, note: "Enabled basic prefix caching on initial vLLM server" },
    // Wave 2: 296 -> 605 (SGLang + MTP + 10 lanes)
    { name: "Switch to SGLang", cat: "serve", w: 0.28, note: "Migrated from vLLM to Daniel Franzen's SGLang fork" },
    { name: "MTP draft (2.69/p)", cat: "serve", w: 0.34, note: "Exact rejection-sampling Multi-Token Prediction (1 → 2.69 tok/pass)" },
    { name: "7 → 10 lanes", cat: "mem", w: 0.14, note: "SGLang memory footprint unlocked 10 concurrent decode lanes" },
    // Wave 3: 605 -> 648 (khost44 + tuned drafter)
    { name: "khost44 (24G RAM)", cat: "io", w: 0.035, note: "24 GB Host-RAM write-through KV copy (evictions 9 → 0)" },
    { name: "Game drafter v1", cat: "serve", w: 0.038, note: "First ARC-3 fine-tuned MTP draft head (2.69 → 2.89 tok/pass)" },
    // Wave 4: 648 -> 992 (int8 dense, exact kernels, SHA off loop, kshm, 12g)
    { name: "kw8 (int8 dense)", cat: "kern", w: 0.072, note: "8-bit dense weights g=128 (step 29.1 → 27.0 ms, −7.2%)" },
    { name: "10 → 12 lanes", cat: "mem", w: 0.085, note: "Freed weight memory lifted live concurrency to 12 games" },
    { name: "khc (HC fusion)", cat: "kern", w: 0.024, note: "Fused hyper-connection layer-mixing ops (−17% launches)" },
    { name: "kglue (fusion v1)", cat: "kern", w: 0.018, note: "Cut kernels per decode step from 2,575 → 2,131" },
    { name: "kglue2 (fusion v2)", cat: "kern", w: 0.014, note: "Second-pass residual glue fusion (−1.2 ms/step w/ khc)" },
    { name: "kgate8 (8b gate)", cat: "kern", w: 0.012, note: "Fused 8-bit gate projection inside dense blocks" },
    { name: "kbig3 (3-op HC)", cat: "kern", w: 0.011, note: "Big-batch 3-op fused hyper-connection kernel" },
    { name: "kfast (small BF16)", cat: "kern", w: 0.022, note: "Faster kernel for remaining BF16 dense multiplies (−6.6%)" },
    { name: "klgf (logit gather)", cat: "kern", w: 0.012, note: "Fused final hidden gather before LM head (−10%)" },
    { name: "klmh3 (int8 head)", cat: "kern", w: 0.016, note: "Single-launch int8 output head v3" },
    { name: "Off-loop SHA-256", cat: "io", w: 0.045, note: "Moved 300 MB/req image SHA-256 off scheduler (−96% stall; 4.2% of run)" },
    { name: "kshm (zero-copy)", cat: "io", w: 0.028, note: "Shared-memory image handoff (59 → 2.5 ms, −96%)" },
    { name: "kpdl (PDL overlap)", cat: "io", w: 0.012, note: "Blackwell programmatic dependent launches (−0.23 µs/kernel)" },
    { name: "kdnsfix (DNS skip)", cat: "io", w: 0.008, note: "Skip hanging offline reverse-DNS lookup (12.85 s → 0 init)" },
    { name: "Game drafter v2", cat: "serve", w: 0.032, note: "Improved ARC-3 draft head (2.89 → 3.06 tok/pass)" },
    // Wave 5: 992 -> 1674 (expert cut, NVFP4 KV, 32 lanes, MoE & attn kernels)
    { name: "Cut 512 → 410 exp", cat: "mem", w: 0.080, note: "Pruned least-used 1/5 routed experts (weights 69.9 → 54.3 GiB)" },
    { name: "Cut 410 → 341 exp", cat: "mem", w: 0.075, note: "Pruned least-used 1/3 routed experts (weights 54.3 → 46.2 GiB)" },
    { name: "NVFP4 4-bit KV", cat: "mem", w: 0.095, note: "4-bit KV cache (~2× density) expanded history 1.01M → 3.47M tok" },
    { name: "FP8 draft KV", cat: "mem", w: 0.010, note: "Kept small draft KV in FP8 to protect acceptance rate" },
    { name: "12 → 24 lanes", cat: "mem", w: 0.115, note: "Doubled live decode batch to 24 games on sublinear curve" },
    { name: "24 → 32 lanes", cat: "mem", w: 0.090, note: "Scaled live decode batch to 32 concurrent games (38.5 vs 59.1 ms linear)" },
    { name: "kw8a8 (int8 act)", cat: "kern", w: 0.042, note: "Int8 activations for dense layers >64 rows (−10% step)" },
    { name: "kw8m (33–48r)", cat: "kern", w: 0.010, note: "Row-sized int8 GEMM kernel for 33–48 rows" },
    { name: "kw8x (65–96r)", cat: "kern", w: 0.022, note: "Row-sized int8 GEMM kernel for 65–96 rows (−32%)" },
    { name: "kw8x3 (129–256r)", cat: "kern", w: 0.028, note: "Row-sized int8 GEMM kernel for 129–256 rows (−21%)" },
    { name: "kroute (1-kernel)", cat: "kern", w: 0.018, note: "One-kernel expert routing vs 4 (22.3 → 6.9 µs/layer, −69%)" },
    { name: "kbafuse (remap v1)", cat: "kern", w: 0.014, note: "Fused batch-aware reroute + cut-expert remap (−41%)" },
    { name: "kbafuse2 (remap v2)", cat: "kern", w: 0.014, note: "Second-pass fused reroute+remap (68 → 33 µs/layer, −51%)" },
    { name: "kidx (attn indexer)", cat: "kern", w: 0.022, note: "Load sparse-attention key blocks 1×/game (98 → 61 µs, −38%)" },
    { name: "kidxv (vec index)", cat: "kern", w: 0.010, note: "Vectorized multi-token verify indexer pass" },
    { name: "kpf44 (4b prefetch)", cat: "kern", w: 0.012, note: "Software prefetch for NVFP4 attention blocks (−3.8%)" },
    { name: "kpf44b (split-K)", cat: "kern", w: 0.014, note: "8-way split-K NVFP4 attention decode (−4.3%)" },
    { name: "kqsort (sort keys)", cat: "kern", w: 0.008, note: "Sorted sparse key block reads for higher L2 coalescing" },
    { name: "kgdn (in-place GDN)", cat: "kern", w: 0.010, note: "In-place Gated DeltaNet linear-attention read/update" },
    { name: "kconv (1-tile conv)", cat: "kern", w: 0.014, note: "One-tile causal 1D conv (8.5 → 4.1 µs/call, −52%)" },
    { name: "kfuse (GDN fuse)", cat: "kern", w: 0.016, note: "Fused linear-attention step (+7.5% paired w/ kfast)" },
    { name: "kvdtrim (skip write)", cat: "kern", w: 0.008, note: "Skip linear-attention state writes for empty verify slots" },
    // Wave 6: 1674 -> 1807 (Verbatim history \n\n fix)
    { name: "Verbatim \\n\\n fix", cat: "io", w: 0.079, note: "Fixed 1-char blank-line mismatch (tok 271 vs 198): reuse 38→100%, +8.0% tok/s" },
    // Wave 7: 1807 -> 1873 (Prefill, vision, MoE block, lost-history fix)
    { name: "Lost-history fix", cat: "io", w: 0.022, note: "Fixed 48-lane lost-history re-read bug (re-reads 32% → 11%, −66%)" },
    { name: "kmoebm16 (16r MoE)", cat: "kern", w: 0.018, note: "16-row small-batch MoE blocks (696 → 623 µs, −10.5%)" },
    { name: "kqsapf (pf tiles v1)", cat: "io", w: 0.012, note: "Long-prompt sparse-attention tiles (6.06 → 4.95 ms, −18.3%)" },
    { name: "kqsapf2 (pf tiles v2)", cat: "io", w: 0.008, note: "Higher-occupancy prefill attention tiles" },
    { name: "kmqa (prefill MQA)", cat: "io", w: 0.007, note: "Prefill multi-query attention tiling" },
    { name: "kqkvz (0-copy QKV)", cat: "io", w: 0.010, note: "Zero-copy Q/K/V prompt tensor views (412 → 171 µs, −58%)" },
    { name: "kglu (prompt glue)", cat: "io", w: 0.009, note: "Fused prefill copies & layout transforms (356 → 206 µs, −42%)" },
    { name: "kprefill (pf MoE)", cat: "io", w: 0.014, note: "Prefill-specific MoE expert kernel layout (−19% @ 1k)" },
    { name: "kpgraph (pf graphs)", cat: "io", w: 0.016, note: "Prefill CUDA graphs eliminate Python wait (175 → 113 ms, −35%)" },
    { name: "kpfsync (no sync)", cat: "io", w: 0.007, note: "Removed blocking GPU→CPU host syncs in prefill" },
    { name: "kprsync (read sync)", cat: "io", w: 0.006, note: "Removed redundant read-loop host synchronizations" },
    { name: "fa4 (FA4 vision)", cat: "io", w: 0.012, note: "FlashAttention-4 vision encoder (366 → 87 µs/layer, −76%)" },
    { name: "kvlmhost (RAM img)", cat: "io", w: 0.009, note: "Cached image embeddings in Host RAM (454 hits by min 8)" },
    // Wave 8: 1873 -> 1934 (Mamba 180, 140k, kpinbranch, dedup, OOM fix)
    { name: "khfree (+0.57G)", cat: "mem", w: 0.008, note: "Freed redundant 16-bit LM head copy (+0.57 GiB exact)" },
    { name: "kdupe (+2.04G)", cat: "mem", w: 0.014, note: "Deduplicated shared draft/main tensors (+2.04 GB exact)" },
    { name: "180 Mamba slots", cat: "mem", w: 0.014, note: "Trimmed spare Mamba slots 212→180 (+1.8 GiB; KV 3.47→3.80M)" },
    { name: "kmempeak (1.9G edg)", cat: "mem", w: 0.006, note: "Peak VRAM logger packed KV safely up to 95 GiB" },
    { name: "140k window", cat: "io", w: 0.014, note: "128k → 140k window cut history re-reads from 12% → 8% of clock" },
    { name: "kpleconv (−65% RAM)", cat: "io", w: 0.008, note: "2k-chunked PLE conv cut peak RAM 800→281 MB (fixed OOM kills)" },
    { name: "kpinbranch (pin KV)", cat: "io", w: 0.022, note: "Pinned side-call KV checkpoints (+20.9% on side-call runs)" },
    { name: "94 GB Host PLE", cat: "mem", w: 0.006, note: "Clean PCIe streaming of BF16 per-layer embeddings from Host RAM" },
    // Wave 9: 1934 -> 2150 (56.02 Gold Stack: kvd, 4-step, kdext, kdsamp, klmh4, 3-exp, 34/32, harness)
    { name: "int8 drafter", cat: "serve", w: 0.014, note: "Quantized game-tuned draft head to int8" },
    { name: "kdsamp (−90% samp)", cat: "serve", w: 0.018, note: "Top-k draft sampling (126 → 13 µs/step, −90%)" },
    { name: "klmh4 (int8 head v4)", cat: "kern", w: 0.016, note: "Split-K single-launch int8 LM head (1,494 → 1,127 µs, −25%)" },
    { name: "kvd (verify depth)", cat: "serve", w: 0.028, note: "Per-game verify depth capped at 128 batch rows (+5.0%)" },
    { name: "4 draft steps", cat: "serve", w: 0.030, note: "Fourth speculative step lifted acceptance 3.05 → 3.25 tok/pass" },
    { name: "kdext (1-row ext)", cat: "serve", w: 0.026, note: "Draft extend on accepted tail row only (+5.2%)" },
    { name: "3-exp batch route", cat: "kern", w: 0.028, note: "Batch-aware routing with 3 guaranteed experts (was 4, +5.0%)" },
    { name: "52k trim keep", cat: "io", w: 0.014, note: "Retained tail 58k → 52k reduced re-prefill tokens after trims" },
    { name: "Swap on trim", cat: "io", w: 0.010, note: "Priority queue swaps games only at zero-cost post-trim moments" },
    { name: "34 over 32 lanes", cat: "io", w: 0.024, note: "2 extra admitted games hide Python/env latency (+4.7 pts board)" },
    { name: "Notes + head/tail", cat: "io", w: 0.005, note: "Harness-owned notes prevented repetitive exploratory stalls" },
    { name: "run_checked / rules", cat: "io", w: 0.005, note: "Multi-step Python batches cut round-trip turn overhead" },
    { name: "Fresh eyes + Temp .5", cat: "io", w: 0.005, note: "120k wipe + T=0.5 kept long trajectories crisp" },
    { name: "Scorecard keep-alive", cat: "io", w: 0.004, note: "Protected 46-min loads from Kaggle's 15-min timeout" },
    // Post-56.02 unshipped (2150 -> 2441, held back by quality gate)
    { name: "KV splice (unshipped)", cat: "ghost", w: 0.048, note: "Zero-ms KV splicing boosted speed but lost 0/3 on Kaggle" },
    { name: "Vocab trim (unshipped)", cat: "ghost", w: 0.042, note: "35.8k vocab trim sped LM head but drifted 1-in-5 replies" },
    { name: "Lean turns (unshipped)", cat: "ghost", w: 0.036, note: "Shorter turn messages lifted TPS to 2,441 but dropped −9.6 pts" }
  ];

  function buildCompoundedTpsSeries(order = "chrono") {
    const shipped = TPS_IMPROVEMENTS_RAW.filter((x) => x.cat !== "ghost");
    const ghosts = TPS_IMPROVEMENTS_RAW.filter((x) => x.cat === "ghost");

    // Calibrate shipped multiplicative factors so prod(1 + r_i) = 2150 / 240 EXACTLY!
    const targetLogShip = Math.log(2150 / 240);
    const rawLogShip = shipped.reduce((acc, x) => acc + Math.log(1 + x.w), 0);
    const scaleShip = targetLogShip / rawLogShip;

    const shippedCal = shipped.map((x, idx) => {
      const pct = Math.expm1(Math.log(1 + x.w) * scaleShip);
      return { ...x, origIdx: idx + 1, pct };
    });

    const targetLogGhost = Math.log(2441 / 2150);
    const rawLogGhost = ghosts.reduce((acc, x) => acc + Math.log(1 + x.w), 0);
    const scaleGhost = targetLogGhost / rawLogGhost;
    const ghostsCal = ghosts.map((x, idx) => {
      const pct = Math.expm1(Math.log(1 + x.w) * scaleGhost);
      return { ...x, origIdx: shipped.length + idx + 1, pct };
    });

    const orderedShipped = order === "sorted"
      ? [...shippedCal].sort((a, b) => a.pct - b.pct)
      : shippedCal;

    const pts = [{
      step: 0,
      name: "First Flash-Next",
      cat: "base",
      pct: 0,
      prevTok: 240,
      tok: 240,
      note: "Day-1 unoptimized Qwen3.8-Flash-Next notebook (4,167 ms / 1k tok · 1.0×)"
    }];

    let cur = 240;
    orderedShipped.forEach((item, i) => {
      const prev = cur;
      cur = cur * (1 + item.pct);
      pts.push({
        step: i + 1,
        name: item.name,
        cat: item.cat,
        pct: item.pct,
        prevTok: prev,
        tok: cur,
        star: i === orderedShipped.length - 1,
        note: item.note
      });
    });

    ghostsCal.forEach((item, i) => {
      const prev = cur;
      cur = cur * (1 + item.pct);
      pts.push({
        step: orderedShipped.length + i + 1,
        name: item.name,
        cat: "ghost",
        pct: item.pct,
        prevTok: prev,
        tok: cur,
        ghost: true,
        note: item.note
      });
    });

    return pts;
  }

  function renderTimeChart(order = "chrono") {
    const wrap = document.getElementById("chartTime");
    if (!wrap) return;
    wrap.innerHTML = "";

    const pts = buildCompoundedTpsSeries(order);
    const shippedEnd = pts.findIndex((p) => p.star); // index 80

    const W = 1140, H = 374;
    const padL = 86, padR = 20, padT = 22, padB = 98;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const maxY = 2650;
    const slotW = plotW / pts.length;
    const xOf = (i) => padL + i * slotW + slotW / 2;
    const yOf = (v) => padT + plotH - (v / maxY) * plotH;

    const CAT_COLORS = {
      base:  { bar: "#fde4d8", stroke: "#eb6834", line: "#eb6834" },
      serve: { bar: "#dceafa", stroke: "#2a78d6", line: "#2a78d6" },
      mem:   { bar: "#e4e4f5", stroke: "#6b6ca8", line: "#6b6ca8" },
      kern:  { bar: "#d9f2ee", stroke: "#0f766e", line: "#0f766e" },
      io:    { bar: "#dcf2e2", stroke: "#2b8a3e", line: "#2b8a3e" },
      ghost: { bar: "#eceff2", stroke: "#9ca3af", line: "#9ca3af" }
    };

    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMin meet" });

    // Y-axis gridlines
    [0, 500, 1000, 1500, 2000, 2500].forEach((t) => {
      const y = yOf(t);
      svg.appendChild(svgEl("line", {
        x1: padL, y1: y, x2: W - padR, y2: y,
        stroke: t === 0 ? "#c4cac1" : "#e6e9e3",
        "stroke-dasharray": t ? "3 3" : "none"
      }));
      svg.appendChild(svgEl("text", {
        x: padL - 9, y: y + 4, "text-anchor": "end", fill: "#697179",
        "font-family": "JetBrains Mono, monospace", "font-size": 10.5
      }, t === 0 ? "0" : t.toLocaleString()));
    });

    svg.appendChild(svgEl("text", {
      x: 15, y: padT + plotH / 2,
      transform: `rotate(-90 15 ${padT + plotH / 2})`,
      "text-anchor": "middle", fill: "#5c646c",
      "font-family": "JetBrains Mono, monospace", "font-size": 10.2, "font-weight": 700
    }, "THROUGHPUT (TPS)"));

    // 84 individual step bars (one per improvement!)
    const barW = Math.max(4, slotW - 2.2);
    const barEls = [];
    pts.forEach((p, i) => {
      const cx = xOf(i);
      const top = yOf(p.tok);
      const bh = Math.max(2, yOf(0) - top);
      const col = CAT_COLORS[p.cat] || CAT_COLORS.serve;
      const rect = svgEl("rect", {
        x: cx - barW / 2, y: top, width: barW, height: bh, rx: 1.5,
        fill: p.star ? "#bce8c7" : col.bar,
        stroke: p.star ? "#1f7a38" : col.stroke,
        "stroke-width": p.star ? 1.4 : 0.75,
        "stroke-dasharray": p.ghost ? "2.5 2" : "none"
      });
      svg.appendChild(rect);
      barEls.push(rect);
    });

    // Smooth compounding line across shipped steps 0..80
    const shippedPts = pts.slice(0, shippedEnd + 1);
    const lineD = shippedPts.map((p, i) => `${i === 0 ? "M" : "L"} ${xOf(i).toFixed(1)} ${yOf(p.tok).toFixed(1)}`).join(" ");
    svg.appendChild(svgEl("path", {
      d: lineD, fill: "none", stroke: "#184f96", "stroke-width": 2.4, "stroke-linejoin": "round", "stroke-linecap": "round"
    }));

    // Dashed line for post-56.02 unshipped steps 80..83
    const ghostPts = pts.slice(shippedEnd);
    const ghostD = ghostPts.map((p, i) => `${i === 0 ? "M" : "L"} ${xOf(shippedEnd + i).toFixed(1)} ${yOf(p.tok).toFixed(1)}`).join(" ");
    svg.appendChild(svgEl("path", {
      d: ghostD, fill: "none", stroke: "#8f969e", "stroke-width": 2, "stroke-dasharray": "4 3"
    }));

    // Highlight dots for Start (#0), 56.02 Gold (#80), and Unshipped Peak (#83)
    [
      { idx: 0, fill: "#eb6834", r: 5, lbl: "240", dx: 0, dy: -10, anchor: "middle", color: "#b8461a" },
      { idx: shippedEnd, fill: "#2b8a3e", r: 6.2, lbl: "2,150 ★", dx: -9, dy: -7, anchor: "end", color: "#166534" },
      { idx: pts.length - 1, fill: "#ffffff", stroke: "#6c757d", r: 5, lbl: "2,441", dx: -2, dy: -10, anchor: "end", color: "#6c757d" }
    ].forEach((m) => {
      const p = pts[m.idx];
      const cx = xOf(m.idx), cy = yOf(p.tok);
      svg.appendChild(svgEl("circle", {
        cx, cy, r: m.r, fill: m.fill, stroke: m.stroke || "#ffffff", "stroke-width": 2
      }));
      svg.appendChild(svgEl("text", {
        x: cx + m.dx, y: cy + m.dy, "text-anchor": m.anchor,
        fill: m.color, "font-family": "JetBrains Mono, monospace", "font-size": m.idx === shippedEnd ? 12 : 10.8, "font-weight": 700
      }, m.lbl));
    });

    // Every single one of the 84 improvements labeled in ONE single 45°-tilted line!
    const xLabelEls = [];
    pts.forEach((p, idx) => {
      const cx = xOf(idx);
      const baseY = yOf(0) + 7;
      // Short crisp single-line label (compact name + +% gain)
      const shortName = p.name
        .replace(/\s*\([^)]*\)/g, "")
        .replace(/First Flash-Next/, "First Flash")
        .replace(/Switch to SGLang/, "SGLang")
        .replace(/Off-loop SHA-256/, "SHA off-loop")
        .replace(/Verbatim \\n\\n fix/, "verbatim \\n\\n")
        .replace(/Lost-history fix/, "lost-hist fix")
        .replace(/Scorecard keep-alive/, "keep-alive")
        .replace(/3-exp batch route/, "3-exp route")
        .replace(/Fresh eyes \+ Temp \.5/, "fresh eyes")
        .replace(/run_checked \/ rules/, "run_checked")
        .replace(/Notes \+ head\/tail/, "notes h+t")
        .replace(/180 Mamba slots/, "180 Mamba")
        .replace(/94 GB Host PLE/, "94G PLE")
        .trim();
      const pctTag = idx === 0 ? "240" : `+${(p.pct * 100).toFixed(1)}%`;
      const lblText = `${shortName} ${pctTag}`;
      const lbl = svgEl("text", {
        x: cx + 2, y: baseY,
        transform: `rotate(-45 ${cx + 2} ${baseY})`,
        "text-anchor": "end",
        fill: p.star ? "#166534" : p.ghost ? "#8b929a" : idx === 0 ? "#b8461a" : "#3a4149",
        "font-family": "JetBrains Mono, monospace",
        "font-size": 6.9,
        "font-weight": (p.star || idx === 0) ? 700 : 500
      }, lblText);
      svg.appendChild(lbl);
      xLabelEls.push(lbl);
    });

    svg.appendChild(svgEl("text", {
      x: padL + plotW / 2, y: H - 4, "text-anchor": "middle", fill: "#697179",
      "font-family": "Inter, sans-serif", "font-size": 9.4
    }, order === "sorted"
      ? "All 80 Shipped Improvements Sorted Smallest → Largest (+% step gain) + 3 Unshipped · anchors log-measured, per-item TPS steps estimated"
      : "All 80 Shipped Improvements (#1 → #80) + 3 Unshipped · anchors log-measured, per-item TPS steps estimated"));

    // Live top-left in-chart Inspector Box (updates cleanly as mouse sweeps across all 84 bars!)
    const hudG = svgEl("g");
    hudG.appendChild(svgEl("rect", {
      x: padL + 12, y: padT + 4, width: 396, height: 68, rx: 8,
      fill: "#ffffff", stroke: "#cdd5df", "stroke-width": 1.1
    }));
    const hudStepTxt = svgEl("text", {
      x: padL + 24, y: padT + 22, fill: "#184f96",
      "font-family": "JetBrains Mono, monospace", "font-size": 10.6, "font-weight": 700
    }, "SWEEP ACROSS ALL 80 INDIVIDUAL IMPROVEMENTS");
    const hudMetricTxt = svgEl("text", {
      x: padL + 24, y: padT + 40, fill: "#14171a",
      "font-family": "JetBrains Mono, monospace", "font-size": 12.2, "font-weight": 700
    }, "240 → 2,150 tok/s  (9.0× compounded · ~+2.8%/step)");
    const hudNoteTxt = svgEl("text", {
      x: padL + 24, y: padT + 58, fill: "#5c646c",
      "font-family": "Inter, sans-serif", "font-size": 10.2
    }, "Hover any bar to inspect its individual +% gain & compounded TPS");
    hudG.appendChild(hudStepTxt);
    hudG.appendChild(hudMetricTxt);
    hudG.appendChild(hudNoteTxt);
    svg.appendChild(hudG);

    // Crosshair indicator line + dot on hover
    const hoverLine = svgEl("line", {
      x1: 0, y1: padT, x2: 0, y2: yOf(0),
      stroke: "#14171a", "stroke-width": 1.2, "stroke-dasharray": "3 2", visibility: "hidden"
    });
    const hoverDot = svgEl("circle", {
      cx: 0, cy: 0, r: 5.5, fill: "#14171a", stroke: "#ffffff", "stroke-width": 2, visibility: "hidden"
    });
    svg.appendChild(hoverLine);
    svg.appendChild(hoverDot);

    // Invisible hover hit columns over every single one of the 84 individual steps
    pts.forEach((p, i) => {
      const cx = xOf(i), cy = yOf(p.tok);
      const hit = svgEl("rect", {
        x: cx - slotW / 2, y: padT, width: slotW, height: plotH + padB - 12,
        fill: "transparent", style: "cursor: crosshair;"
      });
      hit.addEventListener("mouseenter", () => {
        barEls.forEach((b, j) => b.setAttribute("opacity", j === i ? "1" : "0.55"));
        xLabelEls.forEach((el, j) => {
          el.setAttribute("opacity", j === i ? "1" : "0.45");
          el.setAttribute("font-weight", j === i ? "800" : (pts[j].star || j === 0) ? "700" : "500");
        });
        hoverLine.setAttribute("x1", cx);
        hoverLine.setAttribute("x2", cx);
        hoverLine.setAttribute("visibility", "visible");
        hoverDot.setAttribute("cx", cx);
        hoverDot.setAttribute("cy", cy);
        hoverDot.setAttribute("visibility", "visible");

        const mult = (p.tok / 240).toFixed(2);
        const pctStr = i === 0 ? "Baseline (1.00×)" : `+${(p.pct * 100).toFixed(1)}% step gain`;
        hudStepTxt.textContent = `#${p.step} · ${p.name}   [${pctStr}]`;
        hudStepTxt.setAttribute("fill", p.ghost ? "#6c757d" : p.star ? "#166534" : i === 0 ? "#b8461a" : "#184f96");
        hudMetricTxt.textContent = i === 0
          ? `240 tok/s  (1.00× · 4,167 ms / 1k tok)`
          : `${Math.round(p.prevTok).toLocaleString()} → ${Math.round(p.tok).toLocaleString()} tok/s  (${mult}× Day 1)`;
        const clippedNote = p.note.length > 62 ? p.note.slice(0, 61) + "…" : p.note;
        hudNoteTxt.textContent = clippedNote;
      });
      svg.appendChild(hit);
    });

    svg.addEventListener("mouseleave", () => {
      barEls.forEach((b) => b.setAttribute("opacity", "1"));
      xLabelEls.forEach((el, j) => {
        el.setAttribute("opacity", "1");
        el.setAttribute("font-weight", (pts[j].star || j === 0) ? "700" : "500");
      });
      hoverLine.setAttribute("visibility", "hidden");
      hoverDot.setAttribute("visibility", "hidden");
      hudStepTxt.textContent = "SWEEP ACROSS ALL 80 INDIVIDUAL IMPROVEMENTS";
      hudStepTxt.setAttribute("fill", "#184f96");
      hudMetricTxt.textContent = "240 → 2,150 tok/s  (9.0× compounded · ~+2.8%/step)";
      hudNoteTxt.textContent = "Hover any bar to inspect its individual +% gain & compounded TPS";
    });

    wrap.appendChild(svg);
  }

  /* ------------------------------------------------------------------------
     Slide 11: Complete Full-Solution Architecture Map (All 105 Innovations)
     (Fields Model / Yi-Chia Chen & Simon Frieder technical diagram style)
     ------------------------------------------------------------------------ */
  function renderFullSolution() {
    const wrap = document.getElementById("chartFullSolution");
    if (!wrap) return;
    wrap.innerHTML = "";

    const inspector = document.getElementById("archInspector");
    const aiBadge = document.getElementById("aiBadge");
    const aiTitle = document.getElementById("aiTitle");
    const aiGain = document.getElementById("aiGain");
    const aiDesc = document.getElementById("aiDesc");
    const aiTag = document.getElementById("aiTag");
    const asPinState = document.getElementById("asPinState");
    const asUnpinBtn = document.getElementById("asUnpinBtn");

    const defaultInspect = {
      theme: "",
      badge: "ALL 105",
      title: "Hover any chip to inspect its measured gain",
      gain: "9.0× vs 240/s · 3.6× SGLang",
      desc: "80 shipped innovations + 25 tested & rejected across Harness, 95 GiB VRAM, Dense/MoE/Attn/MTP/Prefill kernels, and RL — compounding into our 56.02 Public LB run.",
      tag: "191 speed ideas tested"
    };

    function setInspector(item, isPinned = false, isHovering = false) {
      if (!inspector) return;
      inspector.className = "arch-sidebar" + (item.theme ? ` theme-${item.theme}` : "") + (isPinned ? " is-pinned" : "");
      if (aiBadge) aiBadge.textContent = item.badge;
      if (aiTitle) aiTitle.textContent = item.title;
      if (aiGain) aiGain.textContent = item.gain;
      if (aiDesc) aiDesc.textContent = item.desc;
      if (aiTag) aiTag.textContent = item.tag;
      if (asPinState) asPinState.textContent = isPinned ? "📌 Pinned" : isHovering ? "Hovering" : "Hover to inspect";
      if (asUnpinBtn) asUnpinBtn.style.display = isPinned ? "inline-flex" : "none";
    }

    const W = 1200, H = 482;
    const svg = svgEl("svg", {
      viewBox: `0 0 ${W} ${H}`,
      preserveAspectRatio: "xMidYMin meet",
      class: "arch-svg"
    });

    const defs = svgEl("defs");
    function addMarker(id, color) {
      const m = svgEl("marker", {
        id, viewBox: "0 0 10 10", refX: 8.5, refY: 5,
        markerWidth: 6, markerHeight: 6, orient: "auto-start-reverse"
      });
      m.appendChild(svgEl("path", { d: "M 1 1.5 L 9 5 L 1 8.5 z", fill: color }));
      defs.appendChild(m);
    }
    addMarker("arrSlate", "#60728D");
    addMarker("arrGold", "#B39236");
    addMarker("arrIndigo", "#6B6CA8");
    addMarker("arrTerra", "#BE8665");
    svg.appendChild(defs);

    const THEMES = {
      cream:    { box: "#FAF8F3", stroke: "#CAB372", badgeBg: "#F2E9CE", badgeFg: "#7A5C14", nodeStroke: "#D9C99A" },
      lavender: { box: "#F6F6FA", stroke: "#8889BA", badgeBg: "#E6E6F6", badgeFg: "#454689", nodeStroke: "#BDBEE0" },
      slate:    { box: "#F4F5F7", stroke: "#73859E", badgeBg: "#E2E8F0", badgeFg: "#2E4360", nodeStroke: "#B5C2D3" },
      terra:    { box: "#FAF5F3", stroke: "#BE8665", badgeBg: "#F4DFD5", badgeFg: "#9A441D", nodeStroke: "#DDB39C" }
    };

    const KIND_DOT = {
      exact: "#16803c",
      lossy: "#2563eb",
      harness: "#a16207",
      rejected: "#c2410c"
    };

    // 1. Top Anchor Banner
    svg.appendChild(svgEl("rect", {
      x: 6, y: 3, width: W - 12, height: 34, rx: 7,
      fill: "#F8F9FA", stroke: "#8593A8", "stroke-width": 1.2
    }));
    svg.appendChild(svgEl("text", {
      x: 16, y: 17.5, fill: "#14171A",
      "font-family": "Inter, sans-serif", "font-size": 11.6, "font-weight": 700
    }, "Single-GPU Kaggle Sandbox  ·  Qwen3.8-Flash-Next (176B MoE)"));
    svg.appendChild(svgEl("text", {
      x: 16, y: 31, fill: "#5C5B66",
      "font-family": "JetBrains Mono, monospace", "font-size": 9.6, "font-weight": 500
    }, "1× RTX PRO 6000 (96 GB @ 1.54 TB/s) + 177 GB Host RAM (48 Cores @ 60 GB/s) · 9 h · 110 Unseen Games"));

    svg.appendChild(svgEl("rect", {
      x: 758, y: 8, width: 428, height: 24, rx: 12,
      fill: "#EAF5EC", stroke: "#7BC08C", "stroke-width": 1
    }));
    svg.appendChild(svgEl("text", {
      x: 972, y: 23.5, "text-anchor": "middle", fill: "#165A2B",
      "font-family": "JetBrains Mono, monospace", "font-size": 10.2, "font-weight": 700
    }, "56.02 Public LB · 2,150 tok/s (9.0× vs 240/s) · 105 Innovations"));

    [156, 446, 890].forEach((cx) => {
      svg.appendChild(svgEl("line", {
        x1: cx, y1: 37, x2: cx, y2: 47,
        stroke: "#60728D", "stroke-width": 1.25, "marker-end": "url(#arrSlate)"
      }));
    });

    function drawSection(x, y, w, h, letter, title, sub, themeKey, dashed = false) {
      const th = THEMES[themeKey];
      svg.appendChild(svgEl("rect", {
        x, y, width: w, height: h, rx: 7,
        fill: th.box, stroke: th.stroke, "stroke-width": 1.2,
        "stroke-dasharray": dashed ? "4 3" : "none"
      }));
      svg.appendChild(svgEl("circle", {
        cx: x + 16, cy: y + 13.5, r: 8.5,
        fill: th.badgeBg, stroke: th.stroke, "stroke-width": 1
      }));
      svg.appendChild(svgEl("text", {
        x: x + 16, y: y + 16.8, "text-anchor": "middle", fill: th.badgeFg,
        "font-family": "Inter, sans-serif", "font-size": 9.8, "font-weight": 800
      }, letter));
      svg.appendChild(svgEl("text", {
        x: x + 29, y: y + 16.8, fill: "#14171A",
        "font-family": "Inter, sans-serif", "font-size": 11.2, "font-weight": 700
      }, title));
      if (sub) {
        svg.appendChild(svgEl("text", {
          x: x + w - 9, y: y + 16.5, "text-anchor": "end", fill: "#5C5B66",
          "font-family": "JetBrains Mono, monospace", "font-size": 9.1
        }, sub));
      }
    }

    function drawSubPanel(x, y, w, h, title, sub) {
      svg.appendChild(svgEl("rect", {
        x, y, width: w, height: h, rx: 5.5,
        fill: "#FFFFFF", stroke: "#C9D3DF", "stroke-width": 0.9
      }));
      svg.appendChild(svgEl("text", {
        x: x + 7, y: y + 12.5, fill: "#2E4360",
        "font-family": "Inter, sans-serif", "font-size": 9.6, "font-weight": 700
      }, title));
      if (sub) {
        svg.appendChild(svgEl("text", {
          x: x + w - 7, y: y + 12.5, "text-anchor": "end", fill: "#6C7886",
          "font-family": "JetBrains Mono, monospace", "font-size": 8.6
        }, sub));
      }
    }

    let pinnedNode = null;
    const allChipEntries = [];

    function activateNode(g, meta, isPinned = false) {
      allChipEntries.forEach((e) => e.g.classList.remove("is-active"));
      g.classList.add("is-active");
      svg.classList.add("has-hover");
      setInspector(meta, isPinned, !isPinned);
    }

    function unpinAll() {
      if (pinnedNode) {
        pinnedNode.g.classList.remove("is-pinned");
        pinnedNode = null;
      }
      allChipEntries.forEach((e) => e.g.classList.remove("is-active"));
      svg.classList.remove("has-hover");
      setInspector(defaultInspect, false, false);
    }

    function clearHover() {
      if (pinnedNode) {
        activateNode(pinnedNode.g, pinnedNode.meta, true);
        return;
      }
      allChipEntries.forEach((e) => e.g.classList.remove("is-active"));
      svg.classList.remove("has-hover");
      setInspector(defaultInspect, false, false);
    }

    asUnpinBtn?.addEventListener("click", unpinAll);

    svg.addEventListener("click", (e) => {
      if (!e.target.closest(".arch-node") && pinnedNode) {
        unpinAll();
      }
    });

    function drawChip({ x, y, w, h, theme, badge, item }) {
      const th = THEMES[theme];
      const dotColor = KIND_DOT[item.kind] || "#475569";
      const g = svgEl("g", { class: "arch-node", tabindex: "0" });

      g.appendChild(svgEl("rect", {
        class: "node-bg",
        x, y, width: w, height: h, rx: 4,
        fill: item.kind === "rejected" ? "#FFF9F7" : "#FFFFFF",
        stroke: th.nodeStroke, "stroke-width": 0.95
      }));

      // Color-coded precision dot
      g.appendChild(svgEl("circle", {
        cx: x + 7.5, cy: y + h / 2, r: 2.7, fill: dotColor
      }));

      // Chip short name
      g.appendChild(svgEl("text", {
        x: x + 13.5, y: y + h / 2 + 3.2, fill: "#14171A",
        "font-family": item.mono ? "JetBrains Mono, monospace" : "Inter, sans-serif",
        "font-size": w < 88 ? 8.6 : 9.1, "font-weight": 600
      }, item.name));

      // Compact gain label on right edge when chip is wide enough
      if (item.shortGain && w >= 102) {
        g.appendChild(svgEl("text", {
          x: x + w - 5, y: y + h / 2 + 3, "text-anchor": "end",
          fill: item.kind === "rejected" ? "#b43b15" : "#166534",
          "font-family": "JetBrains Mono, monospace", "font-size": 8.0, "font-weight": 700
        }, item.shortGain));
      }

      const tagLabel = item.kind === "rejected" ? "rejected" : item.kind;
      const meta = {
        theme,
        badge,
        title: item.full || item.name,
        gain: item.gain,
        desc: item.detail,
        tag: `${tagLabel} · ${item.subtag || badge}`
      };

      // Hover updates the stable right sidebar when nothing is pinned; clicking pins/switches
      g.addEventListener("mouseenter", () => { if (!pinnedNode) activateNode(g, meta, false); });
      g.addEventListener("focus", () => { if (!pinnedNode) activateNode(g, meta, false); });
      g.addEventListener("mouseleave", clearHover);
      g.addEventListener("blur", clearHover);
      g.addEventListener("click", (e) => {
        e.stopPropagation();
        if (pinnedNode && pinnedNode.g === g) {
          unpinAll();
        } else {
          if (pinnedNode) pinnedNode.g.classList.remove("is-pinned");
          g.classList.add("is-pinned");
          pinnedNode = { g, meta };
          activateNode(g, meta, true);
        }
      });

      allChipEntries.push({ g, kind: item.kind });
      svg.appendChild(g);
    }

    function layoutChipGrid(items, { x, y, w, h, cols, gapX = 4, gapY = 4, theme, badge }) {
      const rows = Math.ceil(items.length / cols);
      const cw = (w - gapX * (cols - 1)) / cols;
      const ch = Math.min(24, (h - gapY * (rows - 1)) / rows);
      items.forEach((item, idx) => {
        const r = Math.floor(idx / cols);
        const c = idx % cols;
        drawChip({
          x: x + c * (cw + gapX),
          y: y + r * (ch + gapY),
          w: cw, h: ch, theme, badge, item
        });
      });
    }

    /* ======================================================================
       ALL 105 VERIFIED INNOVATIONS (80 SHIPPED + 25 TESTED & REJECTED)
       ====================================================================== */

    // (A) Agent Harness, Context & Scheduling — 17 shipped
    const itemsA = [
      { name: "Notes memory", shortGain: "+8.8 pts", full: "Persistent Notes Memory", gain: "+8.8 pts Kaggle (+2.8 board)", kind: "harness", detail: "One markdown notes file per game owned by the harness — survives tool timeouts, trims, and wipes (with exact acceptance)." },
      { name: "Notes head+tail", shortGain: "+1.7 pts", full: "Notes Head + Tail (>6k chars)", gain: "+1.7 pts Kaggle (+1.3 board)", kind: "harness", detail: "Once notes exceed 6,000 characters, keep both the opening game rules (head) and latest discoveries (tail) visible." },
      { name: "Goal first", shortGain: "turn-1", full: "Goal-First Prompting", gain: "Turn-1 solved criteria", kind: "harness", detail: "On each level's first turn, the model writes what 'solved' looks like into its notes before executing moves." },
      { name: "run_checked()", shortGain: "stop err", full: "Checked Batch Play — run_checked()", gain: "Halts on 1st mismatch", kind: "harness", detail: "Plays a Python sequence of (move, expect) pairs and stops immediately on the first unexpected frame." },
      { name: "check_rule()", shortGain: "verify", full: "Hypothesis Verifier — check_rule()", gain: "Tests vs all moves", kind: "harness", detail: "Tests a candidate game mechanic rule programmatically against every recorded move of the level." },
      { name: "python(code)", shortGain: "1 tool", full: "Persistent Python Sandbox", gain: "Retained helpers", kind: "harness", detail: "Single python(code) tool persists variables, grid helpers, and BFS/pathfinders across turns inside a game." },
      { name: "Segmentation", shortGain: "objects", full: "current_frame.segmentation", gain: "Structured perception", kind: "harness", detail: "Provides exact connected components, bounding boxes, and color counts alongside the rendered image." },
      { name: "512px 8× img", shortGain: "256 tok", full: "512 px 8× Upscaled Frame", gain: "256 vision tokens", kind: "harness", detail: "Renders the 64×64 grid crisply at 8× scale (512×512 px) so small 1-cell sprites stay legible to the VLM." },
      { name: "Temp 0.8→0.5", shortGain: "+5.4 pts", full: "Sampling Temperature 0.8→0.6→0.5", gain: "+5.4 pts Kaggle (w/ 140k)", kind: "harness", detail: "Gradually cooled sampling temperature to 0.5 (top-p 0.95, top-k 20) for sharper hypothesis execution." },
      { name: "top-p .95 / k20", shortGain: "locked", full: "Sampling Truncation (top-p 0.95, k=20)", gain: "Stable code syntax", kind: "harness", detail: "Tight top-p 0.95 and top-k 20 sampling eliminates malformed tool calls across 140k-token conversations." },
      { name: "140k window", shortGain: "12→8%", full: "Context Window 128k → 140k", gain: "Re-reads 12% → 8% clock", kind: "harness", detail: "Paid for by trimming Mamba slots (212→180); reduced trim frequency across the 9-hour run." },
      { name: "52k trim keep", shortGain: "64.4 bd", full: "Retained Trim Tail 58k → 52k", gain: "Best board 64.4 (4 runs)", kind: "harness", detail: "Trim keeps system prompt, notes, and last ~52k tokens (~340 trims/run, only 8% of total clock)." },
      { name: "Swap on trim", shortGain: "34/110", full: "Priority-Queue Swap Right After Trim", gain: "Zero wasted KV evict", kind: "harness", detail: "Games only yield their slot right after a trim — when their prefix cache is invalidated anyway — juggling 110 games in 34 slots." },
      { name: "Fresh eyes", shortGain: "≤3/lvl", full: "Fresh-Eyes Wipe After 120k Stuck", gain: "400w handover, ≤3/lvl", kind: "harness", detail: "If a level consumes 120k generated tokens without clearing, model writes a 400-word handover note and resets the chat." },
      { name: "Verbatim \\n\\n", shortGain: "+8.0%", full: "Verbatim History (Fix \\n\\n vs \\n Bug)", gain: "+8.0% tok/s (reuse 38→100%)", kind: "exact", detail: "Preserving model output byte-for-byte fixed a single-character blank-line mismatch (token 271 vs 198): 1,674 → 1,807 tok/s." },
      { name: "34 over 32", shortGain: "+4.7 pts", full: "34 Admitted Games Over 32 Decode Lanes", gain: "+4.7 pts (75-game board)", kind: "harness", detail: "Two extra admitted games fill GPU decode lanes left momentarily idle while other games execute Python code." },
      { name: "Keep-alive", shortGain: "fixes 0", full: "Scorecard Keep-Alive Thread", gain: "Survives 46-min loads", kind: "harness", detail: "Prevents Kaggle's 15-minute idle timeout from closing the scorecard during heavy model loads (prevented a 0.00 catastrophe)." }
    ];

    // (B) Model Compression & 95 GiB VRAM — 9 shipped
    const itemsB = [
      { name: "Cut 341", shortGain: "−20G", full: "MoE Expert Cut (512 → 341 / layer)", gain: "−20 GiB (66 → 46.2 GiB)", kind: "lossy", detail: "Pruned the least-activated third of routed experts per layer, freeing ~20 GiB VRAM to unlock 32 live games." },
      { name: "4-bit MoE", shortGain: "W4A16", full: "4-bit AutoRound Routed Experts", gain: "Fits 176B MoE on 1 GPU", kind: "lossy", detail: "Intel AutoRound 4-bit expert weights keep Qwen3.8-Flash-Next inside a single 96 GB RTX PRO 6000 card." },
      { name: "NVFP4 KV", shortGain: "3.8× ctx", full: "NVFP4 4-bit History KV Cache", gain: "1.01M → 3.80M tokens (+276%)", kind: "lossy", detail: "4-bit KV cache (~2× per-GB density) combined with expert pruning quadrupled live history capacity from 1.01M to 3.80M tokens." },
      { name: "FP8 draft KV", shortGain: "exact", full: "Keep Draft Model KV in FP8", gain: "Protects acceptance rate", kind: "exact", detail: "While main history uses NVFP4, the small MTP draft cache stays in FP8 so speculative acceptance never degrades." },
      { name: "khfree", shortGain: "+0.57G", mono: true, full: "khfree — Free 16-bit Output Head", gain: "+0.57 GiB exact VRAM", kind: "exact", detail: "Serves logits from the int8 LM head copy and frees the redundant BF16 head before sizing the KV pool." },
      { name: "kdupe", shortGain: "+2.04G", mono: true, full: "kdupe — Deduplicate Shared Tensors", gain: "+2.04 GB exact VRAM", kind: "exact", detail: "Eliminated duplicate weight copies held separately by the main model and the MTP draft model." },
      { name: "180 Mamba", shortGain: "+1.8G", full: "180 Mamba State Slots (212 → 180)", gain: "+1.8 GiB (3.47M → 3.80M)", kind: "exact", detail: "Each linear-attention Mamba slot costs ~55 MB; trimming spare slots funded the 140k window." },
      { name: "kmempeak", shortGain: "1.9G edg", mono: true, full: "kmempeak — Real Peak Memory Logger", gain: "Sized to 1.9 GiB headroom", kind: "exact", detail: "Instrumented true peak VRAM allocation so the KV cache could be packed safely right up to 95 GiB." },
      { name: "94 GB PLE", shortGain: "Host", full: "94 GB Per-Layer Embedding Table in Host RAM", gain: "Offloads 94 GB off GPU", kind: "exact", detail: "BF16 per-layer embedding table stays in 177 GB Host RAM and transfers selected token rows on demand over PCIe." }
    ];

    // (C1) Dense Decode, HC Glue & Output Head — 14 shipped
    const itemsC1 = [
      { name: "kw8", mono: true, full: "kw8 — 8-bit Dense Weights (g=128)", gain: "−7.2% step (29.1→27.0 ms)", kind: "lossy", detail: "Int8 dense layers + LM head with 1 scale per 128 inputs (3× more accurate than FP8 at identical speed)." },
      { name: "kw8a8", mono: true, full: "kw8a8 — 8-bit Dense Activations (>64r)", gain: "−10% step (−3.5 ms @ 192r)", kind: "lossy", detail: "Quantizes dense layer inputs to int8 whenever a decode batch exceeds 64 rows." },
      { name: "kw8m", mono: true, full: "kw8m — Int8 GEMM (33–48 rows)", gain: "Exact row-sized GEMM", kind: "exact", detail: "Dedicated int8 GEMM tile sized for 33–48 rows instead of wasting compute padding to 64." },
      { name: "kw8x", mono: true, full: "kw8x — Int8 GEMM (65–96 rows)", gain: "−32% (5.21 → 3.55 ms @ 80r)", kind: "exact", detail: "Custom int8 GEMM kernel tuned for 65–96 row decode batches." },
      { name: "kw8x3", mono: true, full: "kw8x3 — Int8 GEMM (129–256 rows)", gain: "−21% (9.7 → 7.7 ms @ 136r)", kind: "exact", detail: "Custom int8 GEMM kernel tuned for 129–256 row decode batches (32 lanes × 4 draft steps)." },
      { name: "kfast", mono: true, full: "kfast — Fast Small 16-bit Multiplies", gain: "−6.6% (9.76 → 9.12 ms)", kind: "lossy", detail: "Faster custom kernel for the remaining small BF16 dense projections." },
      { name: "khc", mono: true, full: "khc — Fused Hyper-Connection Mix", gain: "−17% launches (−1.2 ms)", kind: "exact", detail: "Fuses hyper-connection layer-mixing ops; with kglue cut kernels/step from 2,575 → 2,131." },
      { name: "kglue", mono: true, full: "kglue — Layer-Mixing Glue Fusion", gain: "2,575 → 2,131 kernels/step", kind: "exact", detail: "Eliminates hundreds of tiny elementwise launches between residual and MoE blocks." },
      { name: "kglue2", mono: true, full: "kglue2 — 2nd-Pass Residual Glue Fusion", gain: "−1.2 ms/step (w/ khc)", kind: "exact", detail: "Fuses additional post-attention norm/residual glue ops into single CUDA launches." },
      { name: "kgate8", mono: true, full: "kgate8 — Fused 8-bit Gate Projection", gain: "Fused int8 gate launch", kind: "exact", detail: "Fuses quantization and gating inside hyper-connection and dense projection paths." },
      { name: "kbig3", mono: true, full: "kbig3 — 3-Op Big-Batch HC Fusion", gain: "Big-batch HC speed", kind: "exact", detail: "Specialized 3-way fused hyper-connection kernel for 32-lane speculative batches." },
      { name: "klgf", mono: true, full: "klgf — Fused Logit Gather", gain: "−10% (1,641 → 1,475 µs)", kind: "exact", detail: "Fuses final hidden-state gather and scaling before the int8 vocabulary projection." },
      { name: "klmh3", mono: true, full: "klmh3 — Single-Launch Int8 LM Head v3", gain: "Direct logit write", kind: "exact", detail: "Computes the int8 vocabulary head in a single kernel launch writing final logits directly." },
      { name: "klmh4", mono: true, full: "klmh4 — Single-Launch Int8 LM Head v4", gain: "−25% (1,494 → 1,127 µs)", kind: "exact", detail: "Improved split-K int8 LM head cutting output-head latency 25% at 192 rows." }
    ];

    // (C2) MoE Routing & Attention — 14 shipped
    const itemsC2 = [
      { name: "3-exp route", full: "Batch-Aware 3-Expert Routing (was 4)", gain: "+5.0% whole-run speed", kind: "lossy", detail: "Steers tokens toward experts already read by the batch while preserving each token's top-3 experts." },
      { name: "kroute", mono: true, full: "kroute — One-Kernel Expert Routing", gain: "−69% (22.3 → 6.9 µs/layer)", kind: "exact", detail: "Replaced 4 separate routing kernels with a single fused top-k expert selection kernel per layer." },
      { name: "kbafuse", mono: true, full: "kbafuse — Fused Reroute + Remap v1", gain: "−41% reroute latency", kind: "exact", detail: "Merged batch-aware rerouting and pruned-expert index remapping into one kernel." },
      { name: "kbafuse2", mono: true, full: "kbafuse2 — Fused Reroute + Remap v2", gain: "−51% (68–73 → 33–49 µs)", kind: "exact", detail: "Second-generation fused reroute+remap kernel across all 48 MoE layers." },
      { name: "kmoebm16", mono: true, full: "kmoebm16 — 16-Row MoE Expert Tiles", gain: "−10.5% (696 → 623 µs)", kind: "lossy", detail: "Smaller 16-row block-M tiles avoid wasted compute when each routed expert receives only a few rows at 184-row batches." },
      { name: "kidx", mono: true, full: "kidx — Sparse Attention Indexer", gain: "−38% (98 → 61 µs/layer)", kind: "exact", detail: "Loads each block of sparse-attention keys once per game instead of once per draft token." },
      { name: "kidxv", mono: true, full: "kidxv — Vectorized Indexer Pass", gain: "Faster verify indexing", kind: "exact", detail: "Vectorized multi-token indexer path optimized for 4-step speculative verification." },
      { name: "kpf44", mono: true, full: "kpf44 — 4-bit Attention Prefetch", gain: "−3.8% (237 → 228 µs)", kind: "exact", detail: "Software-prefetches the next NVFP4 KV block while computing attention on the current block." },
      { name: "kpf44b", mono: true, full: "kpf44b — 8-Way Split-K 4-bit Attn", gain: "−4.3% (277 → 265 µs)", kind: "exact", detail: "8-way split-K parallelization for long-context NVFP4 attention decode." },
      { name: "kqsort", mono: true, full: "kqsort — Sorted Key Block Reads", gain: "Coalesced KV reads", kind: "exact", detail: "Reads selected sparse-attention key blocks in ascending memory order for higher L2/HBM efficiency." },
      { name: "kgdn", mono: true, full: "kgdn — In-Place Linear Attention (GDN)", gain: "Zero copy GDN state", kind: "exact", detail: "Reads and updates Gated DeltaNet linear-attention inputs in place." },
      { name: "kconv", mono: true, full: "kconv — One-Tile Linear-Attn Conv", gain: "−52% (8.5 → 4.1 µs/call)", kind: "exact", detail: "Single-tile fused causal 1D convolution kernel for linear-attention layers." },
      { name: "kfuse", mono: true, full: "kfuse — Fused Linear-Attn Step", gain: "+7.5% (paired w/ kfast)", kind: "exact", detail: "Fuses linear-attention projections, gating, and state update into fewer launches." },
      { name: "kvdtrim", mono: true, full: "kvdtrim — Skip Empty Verify State Writes", gain: "Skip dead draft slots", kind: "exact", detail: "Skips writing linear-attention state for unverified/empty slots under per-game verify depth." }
    ];

    // (C3) Speculative Decoding (MTP) — 7 shipped
    const itemsC3 = [
      { name: "MTP draft", full: "MTP Speculative Drafting (Base)", gain: "+169% (1 → 2.69 tok/pass)", kind: "exact", detail: "Multi-Token Prediction head from Daniel Franzen's notebook with exact rejection sampling." },
      { name: "Game drafter", full: "ARC-3 Fine-Tuned MTP Drafters", gain: "+13.4% (2.69 → 3.05 tok/p)", kind: "exact", detail: "Draft heads fine-tuned on our own ARC-AGI-3 game traces for much higher token acceptance." },
      { name: "int8 drafter", full: "Int8 Quantized Draft Head", gain: "Faster draft forward", kind: "lossy", detail: "Runs the game-tuned draft head in int8 to shrink the 2.7 ms draft-chain overhead." },
      { name: "kdsamp", mono: true, full: "kdsamp — Top-k Draft Sampling", gain: "−90% (126 → 13 µs/step)", kind: "exact", detail: "Picks top candidates directly instead of scanning the entire vocabulary at every draft step." },
      { name: "kvd", mono: true, full: "kvd — Per-Game Verify Depth", gain: "+5.0% speed (≤128 rows)", kind: "lossy", detail: "Verifies only as many draft tokens per game as it's likely to keep (up to 5/game, capped at 128 batch rows)." },
      { name: "4 draft steps", full: "4 Speculative Draft Steps", gain: "+6.6% (3.05 → 3.25 tok/p)", kind: "lossy", detail: "One extra draft guess per decode pass paired with kvd lifted acceptance to 3.25 tok/pass." },
      { name: "kdext", mono: true, full: "kdext — Single-Row Draft Extend", gain: "+5.2% speed", kind: "lossy", detail: "After verification, updates the draft model only on the single accepted tail row per game." }
    ];

    // (C4) Prefill, Vision, Host Bus & Overhead — 19 shipped
    const itemsC4 = [
      { name: "khost44", mono: true, full: "khost44 — 24 GB Host-RAM KV Copy", gain: "+7.5% tok/s (evict 9→0)", kind: "exact", detail: "24 GB write-through copy of GPU KV in Host RAM; evicted history restores over PCIe instead of re-prefilling." },
      { name: "Lost-hist fix", full: "48-Lane Lost-History Re-Read Bug Fix", gain: "−66% re-reads (32%→11%)", kind: "exact", detail: "Fixed a scheduler bug that caused high-concurrency runs to drop and re-prefill entire game histories." },
      { name: "kpinbranch", mono: true, full: "kpinbranch — Pin Side-Call KV", gain: "+20.9% (1,787→2,160 tok/s)", kind: "exact", detail: "Pins parent KV checkpoints so summary/review side requests never evict the main game's cached prefix." },
      { name: "kvlmhost", mono: true, full: "kvlmhost — Image Embeddings in RAM", gain: "454 hits vs 1,172 encodes", kind: "exact", detail: "Caches encoded 512 px frame embeddings in Host RAM so trimmed histories don't re-run the vision encoder." },
      { name: "kqsapf", mono: true, full: "kqsapf — Long-Prompt Attention Tiles v1", gain: "−18.3% (6.06 → 4.95 ms)", kind: "exact", detail: "Better tiling for long sparse-attention prompt reads during 52k re-prefills." },
      { name: "kqsapf2", mono: true, full: "kqsapf2 — Long-Prompt Attention Tiles v2", gain: "Improved prefill occupancy", kind: "exact", detail: "Second-pass prefill attention tiling for higher SM utilization on RTX PRO 6000." },
      { name: "kmqa", mono: true, full: "kmqa — Prefill MQA Tiling", gain: "Faster GQA/MQA prefill", kind: "exact", detail: "Optimized multi-query attention tiling across prefill chunks." },
      { name: "kqkvz", mono: true, full: "kqkvz — Zero-Copy Q/K/V View", gain: "−58% (412 → 171 µs/layer)", kind: "exact", detail: "Passes Q/K/V prompt tensors as zero-copy views instead of cloning memory every layer." },
      { name: "kglu", mono: true, full: "kglu — Fused Prompt Glue", gain: "−42% (356 → 206 µs @ 8k)", kind: "exact", detail: "Folds small prompt copies and layout transforms directly into prefill kernels." },
      { name: "kprefill", mono: true, full: "kprefill — Prefill MoE Expert Layout", gain: "−19% @ 1k · −7% @ 8k", kind: "lossy", detail: "Better MoE expert kernel layout specifically tuned for multi-thousand-token prompt reads." },
      { name: "kpgraph", mono: true, full: "kpgraph — Prefill CUDA Graphs", gain: "−35% sm. read (175→113 ms)", kind: "exact", detail: "Replays recorded CUDA graphs for small prompt reads instead of waiting on Python dispatch." },
      { name: "kpfsync", mono: true, full: "kpfsync — Remove Prefill Host Sync", gain: "Eliminates CPU stall", kind: "exact", detail: "Strips blocking GPU→CPU synchronizations inside the prefill execution path." },
      { name: "kprsync", mono: true, full: "kprsync — Remove Read-Loop Sync", gain: "Async prefill dispatch", kind: "exact", detail: "Removes redundant host syncs around small-read graph capture and replay." },
      { name: "fa4 vision", mono: true, full: "fa4 — FlashAttention-4 Vision Encoder", gain: "−76% (366 → 87 µs/layer)", kind: "lossy", detail: "FlashAttention-4 accelerates every 512 px game frame encode by over 4×." },
      { name: "kpleconv", mono: true, full: "kpleconv — Chunked 2k PLE Conv (OOM Fix)", gain: "−65% RAM (800→281 MB)", kind: "exact", detail: "Runs embedding conv in 2,048-token chunks; fixed an OOM crash that killed entire games on Kaggle." },
      { name: "Off-loop SHA", full: "SHA-256 Image Hash Off Scheduler Loop", gain: "−96% stall (205→8.5 ms)", kind: "exact", detail: "Moved 300 MB/req image hashing out of the main scheduler loop into the tokenizer process (was 4.2% of whole run!)." },
      { name: "kshm", mono: true, full: "kshm — Zero-Copy Shared-Mem Images", gain: "−96% copy (59 → 2.5 ms)", kind: "exact", detail: "Transfers game frame tensors over shared memory between tokenizer and server without cloning." },
      { name: "kpdl", mono: true, full: "kpdl — Programmatic Dependent Launches", gain: "−0.23 µs per kernel", kind: "exact", detail: "Overlaps consecutive small GPU kernels via Blackwell PDL so the next starts as the previous finishes." },
      { name: "kdnsfix", mono: true, full: "kdnsfix — Offline DNS Bypass", gain: "−100% (12.85 s → 0 init)", kind: "exact", detail: "Skips a hanging reverse-DNS lookup during torch init on Kaggle's offline container." }
    ];

    // (D) Tested & Rejected — 25 major experiments (7 Inference + 10 Harness + 8 RL)
    const itemsD1 = [
      { name: "3-bit MoE", shortGain: "−7.5 pts", full: "3-bit Experts (+5% tok/s, +8.2 GB)", gain: "REJECTED · 66.2→58.7 bd", kind: "rejected", detail: "Freed 8.2 GB and +5% tok/s, but cut thinking −35% and caused 2–5× more dropped tool calls." },
      { name: "8b Mamba", shortGain: "−35%", full: "8-bit Mamba Linear-Attn States", gain: "REJECTED · −35% think", kind: "rejected", detail: "+11% KV capacity, but compressed reasoning length −19% to −35% per move in final stack." },
      { name: "Vocab trim", shortGain: "−3.8 pts", full: "Output Vocab Trim (35,840 tokens)", gain: "REJECTED · 0/3 Kaggle", kind: "rejected", detail: "Lost 3/3 on Kaggle (−3.8 pts); 1 in 5 replies wanted a trimmed token (novel object names)." },
      { name: "KV splice", shortGain: "0/3 Kag", full: "Zero-ms KV Cache Splicing", gain: "REJECTED · −8.7 / −5.3", kind: "rejected", detail: "Skipped 52k re-prefill after trims, tied locally, yet lost 3/3 on Kaggle (−8.7, −5.3 pts)." },
      { name: "Relax 0.7", shortGain: "−3.5", full: "Relaxed Draft Acceptance (0.7 / 0.5)", gain: "REJECTED · 41.97→38.45", kind: "rejected", detail: "Looked +5.0 on board, dropped −3.5 on Kaggle (0.5 lost −9 pts). Banned afterward." },
      { name: "Overlap pf", shortGain: "OOM", full: "Overlapping Prefill with Decode", gain: "REJECTED · −3–5% + OOM", kind: "rejected", detail: "3–5% slower and ran out of VRAM by minute 17–22." },
      { name: "Mix pf+dec", shortGain: "≤1%", full: "Chunked Prefill Mixed into Decode", gain: "REJECTED · ≤1% ceiling", kind: "rejected", detail: "Worth at most ~1% because every prefill chunk still re-reads all active MoE experts." }
    ];

    const itemsD2 = [
      { name: "Roll sum", shortGain: "−22%", full: "Rolling Context Summary", gain: "REJECTED · −22% speed", kind: "rejected", detail: "Summarizing old turns instead of trimming ran 22% slower with zero score improvement." },
      { name: "Win sum", shortGain: "−4.4", full: "Summary When Window Fills", gain: "REJECTED · 41.97→37.56", kind: "rejected", detail: "One-shot summary at window fill beat trimming +0.7 on board but lost −4.4 on Kaggle." },
      { name: "Predict act", shortGain: "−11.5 pt", full: "Mandatory Predict-Before-Acting", gain: "REJECTED · −11.5 / −4.6", kind: "rejected", detail: "Forced expectation checks before moves looked +0.7/+2.3 on board, crashed −11.5 and −4.6 on Kaggle." },
      { name: "Lean turns", shortGain: "−9.6 pts", full: "Lean Turns (+ Vocab Trim)", gain: "REJECTED · 56.02→46.41", kind: "rejected", detail: "Showing rules once instead of every turn (+1.9 board) plunged −9.6 pts on Kaggle." },
      { name: "Restart lvl", shortGain: "lost all", full: "Restart Stuck Levels After T Min", gain: "REJECTED · lost 20–90m", kind: "rejected", detail: "Lost at every timeout threshold T from 20 to 90 minutes in exact replay simulations." },
      { name: "Trim gate", shortGain: "tie", full: "Overdue-Only Trim Slot Gate", gain: "REJECTED · tie", kind: "rejected", detail: "Holding a trimmed slot unless a queued game was overdue showed zero net score gain." },
      { name: "Shared", shortGain: "no gain", full: "Cross-Game Shared Cheatsheet", gain: "REJECTED · no gain", kind: "rejected", detail: "92% of useful notes turned out to be game-specific; cross-game sharing added noise." },
      { name: "Live coach", shortGain: "0/113", full: "Frontier-Model Live Coach", gain: "REJECTED · 0/113 wins", kind: "rejected", detail: "External frontier coaching on stuck hard levels failed to produce a clear win across 113 tries." },
      { name: "Symb. rules", shortGain: "no gain", full: "Symbolic Rule Finder Sidecar", gain: "REJECTED · no gain", kind: "rejected", detail: "Programmatic rule-induction sidecar watching moves did not beat the model's own Python." },
      { name: "Think caps", shortGain: "tie", full: "Hard Thinking Caps (8k / 4k / 2k)", gain: "REJECTED · tie", kind: "rejected", detail: "Capping thinking length per turn gave no net improvement over natural stopping." }
    ];

    const itemsD3 = [
      { name: "RL v1 burst", shortGain: "−2.2 ho", full: "RL v1 LoRA on Burst Moments", gain: "REJECTED · 16.8→14.6 ho", kind: "rejected", detail: "Improved hard training games (5.8→9.5) but regressed held-out games (16.8→14.6)." },
      { name: "RL v3 tree", shortGain: "$333 tie", full: "RL v3 Tree Rollouts ($333)", gain: "REJECTED · 59.98 tie", kind: "rejected", detail: "Overnight state-branching tree rollouts ($333) only matched the base model (59.98)." },
      { name: "Evol. strat.", shortGain: "noise", full: "Evolution Strategies (LoRA Nudges)", gain: "REJECTED · 25.8 vs 24.9", kind: "rejected", detail: "Random LoRA-shaped parameter perturbations stayed completely inside 1.9-pt board noise." },
      { name: "RL LoRA #1", shortGain: "−1.7 pts", full: "RL LoRA Merged at Load #1", gain: "REJECTED · 52.82→51.12", kind: "rejected", detail: "Int8 quantized layers preserved only ~22% of the LoRA delta; dropped −1.7 on Kaggle." },
      { name: "RL LoRA #2", shortGain: "−8.1 pts", full: "RL LoRA Merged at Load #2", gain: "REJECTED · 52.82→44.68", kind: "rejected", detail: "Second merged RL LoRA dropped −8.14 points on Kaggle." },
      { name: "RL5 (3 wav)", shortGain: "−22 pts", full: "RL5 (3 Waves) — Shortened Thinking", gain: "REJECTED · 51.5→29.5", kind: "rejected", detail: "Learned to cut median reply length in half (2,657→1,401 tok), collapsing score −22 points." },
      { name: "GRPO", shortGain: "−3.6 pts", full: "GRPO on Log Harness", gain: "REJECTED · 61.85→58.24", kind: "rejected", detail: "GRPO adapter trained directly on Oct-25 harness trajectories lost −3.61 points on board." },
      { name: "Corrector", shortGain: "−8.8", full: "Corrector LoRAs, 2-bit Distill & Think-Less", gain: "REJECTED · −8.8 / −24 pts", kind: "rejected", detail: "Correctors stretched thinking +45% (−8.8 pts); 2-bit distill stalled; think-less dropped 64.2→33.5." }
    ];

    /* ======================================================================
       DRAW SECTIONS & CHIP GRIDS
       ====================================================================== */

    // (A) Harness & Context (17 chips)
    drawSection(6, 48, 304, 282, "A", "Agent Harness & Context", "17 shipped", "cream");
    layoutChipGrid(itemsA, { x: 14, y: 72, w: 288, h: 250, cols: 2, gapX: 5, gapY: 4, theme: "cream", badge: "A · HARNESS" });

    // (B) Compression & 95 GiB VRAM (9 chips + proportional VRAM bar)
    drawSection(324, 48, 242, 282, "B", "Compression & VRAM", "9 shipped", "lavender");
    layoutChipGrid(itemsB, { x: 332, y: 72, w: 226, h: 174, cols: 2, gapX: 5, gapY: 5, theme: "lavender", badge: "B · MEMORY" });

    // Proportional 95 GiB VRAM Map inside (B)
    const vramG = svgEl("g", { class: "arch-node", tabindex: "0" });
    vramG.appendChild(svgEl("rect", {
      class: "node-bg", x: 332, y: 254, width: 226, height: 68, rx: 5.5,
      fill: "#FFFFFF", stroke: THEMES.lavender.nodeStroke, "stroke-width": 1
    }));
    vramG.appendChild(svgEl("text", {
      x: 340, y: 268, fill: "#14171A",
      "font-family": "JetBrains Mono, monospace", "font-size": 8.9, "font-weight": 700
    }, "95 GiB VRAM Map (7→32 lanes)"));
    vramG.appendChild(svgEl("text", {
      x: 340, y: 281, fill: "#5C5B66",
      "font-family": "JetBrains Mono, monospace", "font-size": 8.2
    }, "Weights 76→46.2G · KV 1.01→3.80M"));

    const barX = 340, barY = 289, barW = 210, barH = 22;
    const segs = [
      { label: "46.2G Wt", pct: 46.2 / 95, fill: "#6B6CA8", fg: "#FFF" },
      { label: "24.5G KV", pct: 24.5 / 95, fill: "#1BAF7A", fg: "#FFF" },
      { label: "Mmb", pct: 10.5 / 95, fill: "#D4A72C", fg: "#14171A" },
      { label: "Buf", pct: 13.8 / 95, fill: "#CBD2DB", fg: "#334155" }
    ];
    let sx = barX;
    segs.forEach((s, idx) => {
      const sw = Math.round(barW * s.pct);
      vramG.appendChild(svgEl("rect", {
        x: sx, y: barY, width: idx === segs.length - 1 ? barX + barW - sx : sw - 1, height: barH,
        rx: idx === 0 || idx === segs.length - 1 ? 3 : 0, fill: s.fill
      }));
      vramG.appendChild(svgEl("text", {
        x: sx + sw / 2, y: barY + 14, "text-anchor": "middle", fill: s.fg,
        "font-family": "JetBrains Mono, monospace", "font-size": 7.8, "font-weight": 700
      }, s.label));
      sx += sw;
    });
    const vramMeta = {
      theme: "lavender", badge: "B · VRAM MAP",
      title: "Final 95 GiB GPU Allocation", gain: "3.8× KV · 32 Lanes",
      desc: "46.2 GiB weights (down from 76 GiB), 24.5 GiB NVFP4 KV (3.80M tokens), 10.05 GiB Mamba (180 slots), 6.2 GiB draft, 8.0 GiB buffers.",
      tag: "96 GB RTX PRO 6000"
    };
    vramG.addEventListener("mouseenter", () => { if (!pinnedNode) activateNode(vramG, vramMeta, false); });
    vramG.addEventListener("mouseleave", clearHover);
    vramG.addEventListener("click", (e) => {
      e.stopPropagation();
      if (pinnedNode && pinnedNode.g === vramG) unpinAll();
      else {
        if (pinnedNode) pinnedNode.g.classList.remove("is-pinned");
        vramG.classList.add("is-pinned");
        pinnedNode = { g: vramG, meta: vramMeta };
        activateNode(vramG, vramMeta, true);
      }
    });
    allChipEntries.push({ g: vramG, kind: "exact" });
    svg.appendChild(vramG);

    // (C) Custom SGLang Engine & Kernels (54 shipped across 4 sub-panels)
    drawSection(580, 48, 614, 282, "C", "Custom SGLang Engine & Kernel Stack", "54 shipped · 35.1 ms · 32g", "slate");

    // C1: Dense, HC Glue & Output Head (14 chips)
    drawSubPanel(588, 70, 294, 123, "C1 · Dense, HC Glue & Output Head", "14 kernels");
    layoutChipGrid(itemsC1, { x: 594, y: 87, w: 282, h: 101, cols: 3, gapX: 4, gapY: 3.5, theme: "slate", badge: "C1 · DENSE" });

    // C2: MoE Routing & Attention (14 chips)
    drawSubPanel(889, 70, 297, 123, "C2 · MoE Routing & Attention", "14 kernels");
    layoutChipGrid(itemsC2, { x: 895, y: 87, w: 285, h: 101, cols: 3, gapX: 4, gapY: 3.5, theme: "slate", badge: "C2 · MOE/ATTN" });

    // C3: Speculative Decoding (7 chips)
    drawSubPanel(588, 199, 186, 123, "C3 · MTP Spec Decode", "7 opts");
    layoutChipGrid(itemsC3, { x: 594, y: 216, w: 174, h: 101, cols: 2, gapX: 4, gapY: 4, theme: "slate", badge: "C3 · MTP" });

    // C4: Prefill, Vision, Host Bus & Overhead (19 chips)
    drawSubPanel(781, 199, 405, 123, "C4 · Prefill, Vision, Host RAM & I/O", "19 kernels");
    layoutChipGrid(itemsC4, { x: 787, y: 216, w: 393, h: 101, cols: 4, gapX: 4, gapY: 3.5, theme: "slate", badge: "C4 · PREFILL/IO" });

    // Orthogonal Manhattan Arrows between A, B, C
    svg.appendChild(svgEl("line", { x1: 310, y1: 145, x2: 322, y2: 145, stroke: "#60728D", "stroke-width": 1.35, "marker-end": "url(#arrSlate)" }));
    svg.appendChild(svgEl("line", { x1: 322, y1: 235, x2: 310, y2: 235, stroke: "#60728D", "stroke-width": 1.35, "marker-end": "url(#arrSlate)" }));
    svg.appendChild(svgEl("line", { x1: 566, y1: 145, x2: 578, y2: 145, stroke: "#6B6CA8", "stroke-width": 1.35, "marker-end": "url(#arrIndigo)" }));
    svg.appendChild(svgEl("line", { x1: 566, y1: 235, x2: 578, y2: 235, stroke: "#6B6CA8", "stroke-width": 1.35, "marker-end": "url(#arrIndigo)" }));

    // Dashed vertical gate arrows down to (D) Rejected
    [156, 446, 890].forEach((cx) => {
      svg.appendChild(svgEl("line", {
        x1: cx, y1: 330, x2: cx, y2: 348,
        stroke: "#BE8665", "stroke-width": 1.25, "stroke-dasharray": "3 2.5", "marker-end": "url(#arrTerra)"
      }));
    });
    svg.appendChild(svgEl("text", {
      x: 600, y: 343, "text-anchor": "middle", fill: "#9A441D",
      "font-family": "JetBrains Mono, monospace", "font-size": 8.6, "font-weight": 600
    }, "blocked by quality, thinking-length, or Kaggle evaluation gate"));

    // (D) Tested & Rejected — 25 chips across 3 sub-groups
    drawSection(6, 350, 1188, 128, "D", "Tested & Rejected — Quality, Harness & RL Gates", "25 documented rejections (71 dropped + 51 parked of 191 speed ideas)", "terra", true);

    // D1: Inference & Quant (7)
    svg.appendChild(svgEl("text", { x: 16, y: 384, fill: "#9A441D", "font-family": "Inter, sans-serif", "font-size": 9.4, "font-weight": 700 }, "Inference & Quant (7)"));
    layoutChipGrid(itemsD1, { x: 14, y: 390, w: 338, h: 80, cols: 3, gapX: 4, gapY: 4, theme: "terra", badge: "D1 · REJECTED INF" });

    // Divider
    svg.appendChild(svgEl("line", { x1: 360, y1: 375, x2: 360, y2: 470, stroke: "#E2C3B2", "stroke-dasharray": "3 2.5" }));

    // D2: Harness & Context (10)
    svg.appendChild(svgEl("text", { x: 370, y: 384, fill: "#9A441D", "font-family": "Inter, sans-serif", "font-size": 9.4, "font-weight": 700 }, "Harness & Context (10)"));
    layoutChipGrid(itemsD2, { x: 368, y: 390, w: 454, h: 80, cols: 4, gapX: 4, gapY: 4, theme: "terra", badge: "D2 · REJECTED HARNESS" });

    // Divider
    svg.appendChild(svgEl("line", { x1: 830, y1: 375, x2: 830, y2: 470, stroke: "#E2C3B2", "stroke-dasharray": "3 2.5" }));

    // D3: RL & Fine-Tunes (8)
    svg.appendChild(svgEl("text", { x: 840, y: 384, fill: "#9A441D", "font-family": "Inter, sans-serif", "font-size": 9.4, "font-weight": 700 }, "RL & Fine-Tunes (8)"));
    layoutChipGrid(itemsD3, { x: 838, y: 390, w: 348, h: 80, cols: 3, gapX: 4, gapY: 4, theme: "terra", badge: "D3 · REJECTED RL" });

    // Wire up filter pills (#archFilter)
    const filterEl = document.getElementById("archFilter");
    if (filterEl) {
      filterEl.querySelectorAll("[data-arch-filter]").forEach((btn) => {
        btn.onclick = () => {
          filterEl.querySelectorAll("[data-arch-filter]").forEach((b) => b.classList.remove("active"));
          btn.classList.add("active");
          const f = btn.dataset.archFilter;
          allChipEntries.forEach(({ g, kind }) => {
            let match = true;
            if (f === "shipped") match = kind !== "rejected";
            else if (f !== "all") match = kind === f;
            g.classList.toggle("is-dimmed", !match);
          });
        };
      });
    }

    wrap.appendChild(svg);
  }

  /* ------------------------------------------------------------------------
     Slide 12: Unified Full-Width Model Diagram (Teacher → Student → LoRA)
     ------------------------------------------------------------------------ */
  function renderRlProcess() {
    const wrap = document.getElementById("chartRlProcess");
    if (!wrap) return;
    wrap.innerHTML = "";

    const W = 1180, H = 148;
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMin meet" });

    // Arrowhead markers
    const defs = svgEl("defs");
    [["rlArrSlate", "#60728D"], ["rlArrIndigo", "#6B6CA8"], ["rlArrGold", "#B39236"]].forEach(([id, col]) => {
      const m = svgEl("marker", { id, viewBox: "0 0 10 10", refX: 8.5, refY: 5, markerWidth: 6.5, markerHeight: 6.5, orient: "auto" });
      m.appendChild(svgEl("path", { d: "M 1 1.5 L 9 5 L 1 8.5 z", fill: col }));
      defs.appendChild(m);
    });
    svg.appendChild(defs);

    // Unified Full-Bleed Outer Frame
    svg.appendChild(svgEl("rect", {
      x: 2, y: 2, width: W - 4, height: H - 4, rx: 8,
      fill: "#FCFBF8", stroke: "#D8D4CC", "stroke-width": 1.1
    }));

    // Top Distillation / Target Log-Prob Bridge from Stage 1 Teacher → Stage 3 LoRA
    svg.appendChild(svgEl("path", {
      d: "M 176 34 L 176 15 L 972 15 L 972 32",
      fill: "none", stroke: "#6B6CA8", "stroke-width": 1.35, "stroke-dasharray": "4 3",
      "marker-end": "url(#rlArrIndigo)"
    }));
    svg.appendChild(svgEl("rect", {
      x: 416, y: 6, width: 320, height: 18, rx: 9,
      fill: "#F1F1FA", stroke: "#B7B8DE", "stroke-width": 0.9
    }));
    svg.appendChild(svgEl("text", {
      x: 576, y: 18.2, "text-anchor": "middle", fill: "#454689",
      "font-family": "JetBrains Mono, monospace", "font-size": 9.4, "font-weight": 700
    }, "ARC-3 gold traces + teacher log-probs  P_teacher(y | x)"));

    // Helper: Stage Header Badge
    function drawStageBox(x, y, w, h, num, title, fill, stroke, badgeBg, badgeFg) {
      svg.appendChild(svgEl("rect", { x, y, width: w, height: h, rx: 7, fill, stroke, "stroke-width": 1.2 }));
      svg.appendChild(svgEl("circle", { cx: x + 16, cy: y + 14, r: 8.5, fill: badgeBg, stroke, "stroke-width": 1 }));
      svg.appendChild(svgEl("text", { x: x + 16, y: y + 17.5, "text-anchor": "middle", fill: badgeFg, "font-family": "Inter, sans-serif", "font-size": 10, "font-weight": 800 }, num));
      svg.appendChild(svgEl("text", { x: x + 29, y: y + 17.5, fill: "#14171A", "font-family": "Inter, sans-serif", "font-size": 11.4, "font-weight": 700 }, title));
    }

    // ------------------------------------------------------------------
    // STAGE 1: Full-Accuracy Teacher (x = 14..346, y = 34..138)
    // ------------------------------------------------------------------
    drawStageBox(14, 34, 332, 104, "1", "Full-Accuracy Teacher (8-bit / Full)", "#F4F5F7", "#73859E", "#E2E8F0", "#2E4360");

    // Mini ARC-3 4×4 board icon
    const gColors = ["#14171a","#14171a","#1e93ff","#14171a", "#14171a","#ffdc00","#1e93ff","#14171a", "#4fcc30","#14171a","#14171a","#f93c31", "#14171a","#14171a","#14171a","#f93c31"];
    svg.appendChild(svgEl("rect", { x: 24, y: 62, width: 34, height: 34, rx: 4, fill: "#14171a", stroke: "#94a3b8" }));
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        svg.appendChild(svgEl("rect", { x: 27 + c * 7, y: 65 + r * 7, width: 6, height: 6, rx: 1, fill: gColors[r * 4 + c] }));
      }
    }
    svg.appendChild(svgEl("text", { x: 41, y: 108, "text-anchor": "middle", fill: "#5C5B66", "font-family": "JetBrains Mono, monospace", "font-size": 8.2, "font-weight": 600 }, "ARC-3"));
    svg.appendChild(svgEl("line", { x1: 59, y1: 79, x2: 72, y2: 79, stroke: "#60728D", "stroke-width": 1.2, "marker-end": "url(#rlArrSlate)" }));

    // Attention + GDN trunk box
    svg.appendChild(svgEl("rect", { x: 75, y: 60, width: 82, height: 42, rx: 5, fill: "#FFFFFF", stroke: "#9AA7BA" }));
    svg.appendChild(svgEl("text", { x: 116, y: 77, "text-anchor": "middle", fill: "#14171A", "font-family": "Inter, sans-serif", "font-size": 9.3, "font-weight": 700 }, "Attn + GDN"));
    svg.appendChild(svgEl("text", { x: 116, y: 90, "text-anchor": "middle", fill: "#5C5B66", "font-family": "JetBrains Mono, monospace", "font-size": 8.4 }, "FP8 / BF16"));
    svg.appendChild(svgEl("line", { x1: 157, y1: 79, x2: 170, y2: 79, stroke: "#60728D", "stroke-width": 1.2, "marker-end": "url(#rlArrSlate)" }));

    // Full 512-Expert MoE Grid (all 40 cells lit!)
    svg.appendChild(svgEl("rect", { x: 173, y: 56, width: 162, height: 50, rx: 5, fill: "#FFFFFF", stroke: "#9AA7BA" }));
    svg.appendChild(svgEl("text", { x: 254, y: 68, "text-anchor": "middle", fill: "#2E4360", "font-family": "JetBrains Mono, monospace", "font-size": 8.6, "font-weight": 700 }, "512 / 512 Routed Experts"));
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 12; c++) {
        svg.appendChild(svgEl("rect", {
          x: 184 + c * 11.8, y: 73 + r * 9.5, width: 9.2, height: 7.2, rx: 1.4,
          fill: (r + c) % 3 === 0 ? "#4C6A92" : "#8AA2C4"
        }));
      }
    }
    svg.appendChild(svgEl("text", { x: 180, y: 126, "text-anchor": "middle", fill: "#5C5B66", "font-family": "Inter, sans-serif", "font-size": 9.5 }, "48 MoE layers · max accuracy · slow throughput"));

    // Arrow 1 → 2
    svg.appendChild(svgEl("line", { x1: 346, y1: 86, x2: 398, y2: 86, stroke: "#6B6CA8", "stroke-width": 1.5, "marker-end": "url(#rlArrIndigo)" }));
    svg.appendChild(svgEl("text", { x: 372, y: 78, "text-anchor": "middle", fill: "#454689", "font-family": "JetBrains Mono, monospace", "font-size": 8.3, "font-weight": 700 }, "prune"));
    svg.appendChild(svgEl("text", { x: 372, y: 98, "text-anchor": "middle", fill: "#454689", "font-family": "JetBrains Mono, monospace", "font-size": 8.3, "font-weight": 700 }, "+ quant"));

    // ------------------------------------------------------------------
    // STAGE 2: Fast Compressed Student (x = 402..736, y = 34..138)
    // ------------------------------------------------------------------
    drawStageBox(402, 34, 334, 104, "2", "Fast Compressed Student (High TPS)", "#F6F6FA", "#8889BA", "#E6E6F6", "#454689");

    // Pruned Expert Grid (1/3 experts faded/dropped!)
    svg.appendChild(svgEl("rect", { x: 412, y: 56, width: 162, height: 50, rx: 5, fill: "#FFFFFF", stroke: "#BDBEE0" }));
    svg.appendChild(svgEl("text", { x: 493, y: 68, "text-anchor": "middle", fill: "#454689", "font-family": "JetBrains Mono, monospace", "font-size": 8.6, "font-weight": 700 }, "512 → 341 Experts Kept"));
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 12; c++) {
        const dropped = c >= 8; // rightmost 1/3 pruned
        svg.appendChild(svgEl("rect", {
          x: 423 + c * 11.8, y: 73 + r * 9.5, width: 9.2, height: 7.2, rx: 1.4,
          fill: dropped ? "#F1F1F5" : "#7D7EB8",
          stroke: dropped ? "#D4D4E0" : "none", "stroke-width": dropped ? 0.7 : 0,
          "stroke-dasharray": dropped ? "1.5 1.5" : "none"
        }));
      }
    }

    // 3-bit / 4-bit Packed Codes Box
    svg.appendChild(svgEl("rect", { x: 582, y: 56, width: 144, height: 50, rx: 5, fill: "#FFFFFF", stroke: "#BDBEE0" }));
    svg.appendChild(svgEl("text", { x: 654, y: 68, "text-anchor": "middle", fill: "#454689", "font-family": "JetBrains Mono, monospace", "font-size": 8.6, "font-weight": 700 }, "3-bit / 4-bit Weights"));
    const bits = ["010", "101", "111", "001", "110", "011"];
    bits.forEach((b, idx) => {
      const rx = 591 + (idx % 3) * 43;
      const ry = 74 + Math.floor(idx / 3) * 15;
      svg.appendChild(svgEl("rect", { x: rx, y: ry, width: 38, height: 12.5, rx: 2.5, fill: "#EDEDF7", stroke: "#B5B6DC", "stroke-width": 0.75 }));
      svg.appendChild(svgEl("text", { x: rx + 19, y: ry + 9.2, "text-anchor": "middle", fill: "#3F407D", "font-family": "JetBrains Mono, monospace", "font-size": 8.2, "font-weight": 700 }, b));
    });
    svg.appendChild(svgEl("text", { x: 569, y: 126, "text-anchor": "middle", fill: "#5C5B66", "font-family": "Inter, sans-serif", "font-size": 9.5 }, "Stripped-down student · much faster TPS · precision drift"));

    // Arrow 2 → 3
    svg.appendChild(svgEl("line", { x1: 736, y1: 86, x2: 788, y2: 86, stroke: "#B39236", "stroke-width": 1.5, "marker-end": "url(#rlArrGold)" }));
    svg.appendChild(svgEl("text", { x: 762, y: 78, "text-anchor": "middle", fill: "#7A5C14", "font-family": "JetBrains Mono, monospace", "font-size": 8.3, "font-weight": 700 }, "freeze"));
    svg.appendChild(svgEl("text", { x: 762, y: 98, "text-anchor": "middle", fill: "#7A5C14", "font-family": "JetBrains Mono, monospace", "font-size": 8.3, "font-weight": 700 }, "base W"));

    // ------------------------------------------------------------------
    // STAGE 3: ARC-Specific LoRA Re-Correction (x = 792..1166, y = 34..138)
    // ------------------------------------------------------------------
    drawStageBox(792, 34, 374, 104, "3", "ARC-Specific LoRA Re-Correction", "#FAF8F3", "#CAB372", "#F2E9CE", "#7A5C14");

    // Input x node
    svg.appendChild(svgEl("text", { x: 808, y: 85, "text-anchor": "middle", fill: "#14171A", "font-family": "JetBrains Mono, monospace", "font-size": 10.5, "font-weight": 700 }, "x"));
    // Split to frozen W (top) and LoRA A->B (bottom)
    svg.appendChild(svgEl("path", { d: "M 816 82 L 826 82 L 826 67 L 840 67", fill: "none", stroke: "#767E86", "stroke-width": 1.2, "marker-end": "url(#rlArrSlate)" }));
    svg.appendChild(svgEl("path", { d: "M 826 82 L 826 98 L 840 98", fill: "none", stroke: "#B39236", "stroke-width": 1.3, "marker-end": "url(#rlArrGold)" }));

    // Top frozen fast weights W
    svg.appendChild(svgEl("rect", { x: 843, y: 55, width: 146, height: 24, rx: 4.5, fill: "#F1F2F4", stroke: "#A8B0BA" }));
    svg.appendChild(svgEl("text", { x: 916, y: 70.5, "text-anchor": "middle", fill: "#475569", "font-family": "JetBrains Mono, monospace", "font-size": 9.1, "font-weight": 700 }, "Frozen Fast W (341·3b/4b)"));

    // Bottom trainable small LoRA A -> B
    svg.appendChild(svgEl("rect", { x: 843, y: 87, width: 58, height: 22, rx: 4, fill: "#FEF3C7", stroke: "#C9962B", "stroke-width": 1.2 }));
    svg.appendChild(svgEl("text", { x: 872, y: 101.2, "text-anchor": "middle", fill: "#7A5C14", "font-family": "JetBrains Mono, monospace", "font-size": 9.0, "font-weight": 700 }, "LoRA A"));
    svg.appendChild(svgEl("line", { x1: 901, y1: 98, x2: 926, y2: 98, stroke: "#B39236", "stroke-width": 1.2, "marker-end": "url(#rlArrGold)" }));
    svg.appendChild(svgEl("rect", { x: 929, y: 87, width: 60, height: 22, rx: 4, fill: "#FEF3C7", stroke: "#C9962B", "stroke-width": 1.2 }));
    svg.appendChild(svgEl("text", { x: 959, y: 101.2, "text-anchor": "middle", fill: "#7A5C14", "font-family": "JetBrains Mono, monospace", "font-size": 9.0, "font-weight": 700 }, "LoRA B"));

    // Merge at (+) circle
    svg.appendChild(svgEl("path", { d: "M 989 67 L 1016 67 L 1016 74", fill: "none", stroke: "#767E86", "stroke-width": 1.2 }));
    svg.appendChild(svgEl("path", { d: "M 989 98 L 1016 98 L 1016 91", fill: "none", stroke: "#B39236", "stroke-width": 1.3 }));
    svg.appendChild(svgEl("circle", { cx: 1016, cy: 82.5, r: 8.5, fill: "#FFFFFF", stroke: "#7A5C14", "stroke-width": 1.3 }));
    svg.appendChild(svgEl("text", { x: 1016, y: 86, "text-anchor": "middle", fill: "#7A5C14", "font-family": "JetBrains Mono, monospace", "font-size": 12, "font-weight": 800 }, "+"));

    // Output pill
    svg.appendChild(svgEl("line", { x1: 1025, y1: 82.5, x2: 1039, y2: 82.5, stroke: "#B39236", "stroke-width": 1.3, "marker-end": "url(#rlArrGold)" }));
    svg.appendChild(svgEl("rect", { x: 1042, y: 63, width: 114, height: 39, rx: 5, fill: "#FFFFFF", stroke: "#CAB372" }));
    svg.appendChild(svgEl("text", { x: 1099, y: 79, "text-anchor": "middle", fill: "#14171A", "font-family": "Inter, sans-serif", "font-size": 9.4, "font-weight": 700 }, "ARC-Tuned Fast"));
    svg.appendChild(svgEl("text", { x: 1099, y: 92, "text-anchor": "middle", fill: "#9A441D", "font-family": "JetBrains Mono, monospace", "font-size": 8.4, "font-weight": 700 }, "KL −23% · 0/8 Kag"));

    svg.appendChild(svgEl("text", { x: 979, y: 126, "text-anchor": "middle", fill: "#5C5B66", "font-family": "Inter, sans-serif", "font-size": 9.5 }, "Small LoRA re-corrects fast model for ARC-3 boards — but shifted thinking length"));

    wrap.appendChild(svg);
  }

  /* ------------------------------------------------------------------------
     Slide 12: Thinking Length vs Score Change (THINK)
     ------------------------------------------------------------------------ */
  function renderThink() {
    const wrap = document.getElementById("chartThink");
    if (!wrap) return;
    wrap.innerHTML = "";
    const W = 560, H = 315;
    const padL = 56, padR = 24, padT = 22, padB = 42;
    const xOf = (v) => padL + ((v + 56) / 118) * (W - padL - padR);
    const yOf = (v) => padT + ((4 - v) / 29) * (H - padT - padB);
    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMin meet" });

    svg.appendChild(svgEl("rect", { x: padL, y: yOf(1.9), width: W - padL - padR, height: yOf(-1.9) - yOf(1.9), fill: "#14171a", opacity: 0.06 }));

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

    svg.appendChild(svgEl("circle", { cx: xOf(0), cy: yOf(0), r: 5.5, fill: "#2b8a3e", stroke: "#fff", "stroke-width": 2 }));
    svg.appendChild(svgEl("text", { x: xOf(0) + 9, y: yOf(0) - 7, fill: "#1f6b30", "font-family": "JetBrains Mono, monospace", "font-size": 10.5, "font-weight": 700 }, "Base model (0, 0)"));

    DATA.THINK.forEach((pt) => {
      const x = xOf(pt.dx), y = yOf(pt.dy);
      const g = svgEl("g");
      g.appendChild(svgEl("line", { x1: xOf(0), y1: yOf(0), x2: x, y2: y, stroke: "#eb6834", "stroke-width": 1.2, "stroke-dasharray": "3 3", opacity: 0.45 }));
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
     Slide 13: Full-Width 37-Submission Public LB Staircase (KAGGLE)
     ------------------------------------------------------------------------ */
  function renderKaggle() {
    const wrap = document.getElementById("chartKaggle");
    if (!wrap) return;
    wrap.innerHTML = "";
    const W = 1120, H = 350;
    const padL = 48, padR = 28, padT = 34, padB = 34;

    const parseD = (s) => new Date(s + "T12:00:00Z").getTime();
    const tMin = parseD("2026-09-20"), tMax = parseD("2026-11-03");
    const xOf = (ds) => padL + ((parseD(ds) - tMin) / (tMax - tMin)) * (W - padL - padR);
    const yOf = (v) => padT + (1 - v / 66) * (H - padT - padB);

    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMin meet" });

    const band = (d1, d2, fill, label, lblCol) => {
      const x1 = xOf(d1), x2 = xOf(d2);
      svg.appendChild(svgEl("rect", { x: x1, y: padT, width: x2 - x1, height: H - padT - padB, fill, opacity: 0.45 }));
      svg.appendChild(svgEl("text", { x: (x1 + x2) / 2, y: padT - 10, "text-anchor": "middle", fill: lblCol, "font-family": "JetBrains Mono, monospace", "font-size": 11, "font-weight": 700 }, label));
    };
    band("2026-09-20", "2026-10-13", "#e8f1fc", "SPEED ERA (7.36 → 41.97)", "#19539b");
    band("2026-10-13", "2026-10-23", "#eaf5ec", "HARNESS ERA (41.97 → 52.82)", "#1f6b30");
    band("2026-10-23", "2026-11-03", "#fdeee7", "PLATEAU (9 DROPS)", "#b8461a");

    [0, 15, 30, 45, 60].forEach((t) => {
      const y = yOf(t);
      svg.appendChild(svgEl("line", { x1: padL, y1: y, x2: W - padR, y2: y, stroke: "#dfe3dc", "stroke-dasharray": t ? "3 3" : "none" }));
      svg.appendChild(svgEl("text", { x: padL - 10, y: y + 4, "text-anchor": "end", fill: "#767e86", "font-family": "JetBrains Mono, monospace", "font-size": 11 }, String(t)));
    });

    [["2026-09-21", "21 Sep"], ["2026-10-01", "1 Oct"], ["2026-10-12", "12 Oct"], ["2026-10-23", "23 Oct"], ["2026-11-02", "2 Nov"]].forEach(([d, lbl]) => {
      svg.appendChild(svgEl("text", { x: xOf(d), y: H - 10, "text-anchor": "middle", fill: "#767e86", "font-family": "JetBrains Mono, monospace", "font-size": 11 }, lbl));
    });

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
    svg.appendChild(svgEl("polyline", { points: stair.map((p) => p.join(",")).join(" "), fill: "none", stroke: "#2a78d6", "stroke-width": 2.6 }));

    const callouts = [
      { d: "2026-09-21", s: 7.36, txt: "7.36 vLLM", lx: 10, ly: -22, anchor: "start" },
      { d: "2026-10-03", s: 28.94, txt: "28.94 Daniel + drafter", lx: -18, ly: -28, anchor: "end" },
      { d: "2026-10-12", s: 41.97, txt: "41.97 (32 lanes)", lx: -18, ly: -26, anchor: "end" },
      { d: "2026-10-18", s: 52.82, txt: "52.82 (140k, T=0.5)", lx: -20, ly: -22, anchor: "end" },
      { d: "2026-10-23", s: 56.02, txt: "56.02 PEAK ★", lx: 0, ly: -19, anchor: "middle" },
      { d: "2026-10-22", s: 0.00, txt: "0.00 (66m model load closed scorecard)", lx: -16, ly: -14, anchor: "end" }
    ];
    callouts.forEach((c) => {
      const px = xOf(c.d), py = yOf(c.s);
      const tx = px + c.lx, ty = py + c.ly;
      svg.appendChild(svgEl("line", {
        x1: px, y1: py - 5, x2: tx + (c.anchor === "end" ? 2 : c.anchor === "start" ? -2 : 0), y2: ty + 4,
        stroke: c.s === 56.02 ? "#2b8a3e" : c.s === 0 ? "#eb6834" : "#8f959a",
        "stroke-width": 1.2, "stroke-dasharray": "2 2"
      }));
      svg.appendChild(svgEl("text", {
        x: tx, y: ty, "text-anchor": c.anchor,
        fill: c.s === 56.02 ? "#1f6b30" : c.s === 0 ? "#b8461a" : "#14171a",
        "font-family": "JetBrains Mono, monospace", "font-size": c.s === 56.02 ? 12 : 10.5, "font-weight": 700,
        "paint-order": "stroke", stroke: "#ffffff", "stroke-width": 4.5, "stroke-linejoin": "round"
      }, c.txt));
    });

    let runBest = -1;
    DATA.KAGGLE.forEach(([d, s, cat, desc]) => {
      const isNewBest = s > runBest;
      if (isNewBest) runBest = s;
      const isPeak = s === 56.02;
      const cx = xOf(d), cy = yOf(s);
      const c = svgEl("circle", {
        cx, cy, r: isPeak ? 7 : isNewBest ? 5.2 : 4.5,
        fill: isPeak ? "#2b8a3e" : isNewBest ? "#2a78d6" : "#ffffff",
        stroke: isPeak ? "#ffffff" : isNewBest ? "#ffffff" : "#eb6834",
        "stroke-width": isPeak ? 2.4 : isNewBest ? 1.6 : 2.1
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

  function pad2(n) { return String(n).padStart(2, "0"); }

  function buildOverview() {
    overviewGrid.innerHTML = "";
    slides.forEach((sl, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ov-item" + (idx === current ? " current" : "");
      btn.innerHTML = `<div class="ov-num">${pad2(idx + 1)} · ${sl.dataset.section || ""}</div><div class="ov-title">${sl.dataset.title || ""}</div>`;
      btn.addEventListener("click", () => { goTo(idx); toggleOverview(false); });
      overviewGrid.appendChild(btn);
    });
  }

  function goTo(idx, updateHash = true) {
    current = Math.max(0, Math.min(total - 1, idx));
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
    overviewGrid.querySelectorAll(".ov-item").forEach((item, i) => item.classList.toggle("current", i === current));
    hideTip();
    if (typeof renderReviewPins === "function") renderReviewPins();
    if (typeof closeReviewPopover === "function") closeReviewPopover();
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
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.().catch(() => {});
  }

  /* ------------------------------------------------------------------------
     Middle-Click Slide Review & Annotation Tool
     ------------------------------------------------------------------------ */
  const REVIEW_STORAGE_KEY = "arc3_slide_reviews_v1";
  const REVIEW_PINS_KEY = "arc3_slide_reviews_pins_v1";
  const REVIEW_AUTOMIC_KEY = "arc3_slide_reviews_automic_v2";
  const pinsLayer = document.getElementById("reviewPinsLayer");
  const reviewPopover = document.getElementById("reviewPopover");
  const rpMeta = document.getElementById("rpMeta");
  const rpCtx = document.getElementById("rpCtx");
  const rpMicBtn = document.getElementById("rpMicBtn");
  const rpMicLabel = document.getElementById("rpMicLabel");
  const rpVoiceStatus = document.getElementById("rpVoiceStatus");
  const rpAutoMic = document.getElementById("rpAutoMic");
  const rpInput = document.getElementById("rpInput");
  const rpSave = document.getElementById("rpSave");
  const rpCancel = document.getElementById("rpCancel");
  const rpDelete = document.getElementById("rpDelete");
  const reviewDrawer = document.getElementById("reviewDrawer");
  const btnPinMode = document.getElementById("btnPinMode");
  const btnReview = document.getElementById("btnReview");
  const reviewCountBadge = document.getElementById("reviewCountBadge");
  const rdCount = document.getElementById("rdCount");
  const rdClose = document.getElementById("rdClose");
  const rdCopyAll = document.getElementById("rdCopyAll");
  const rdAddHere = document.getElementById("rdAddHere");
  const rdTogglePins = document.getElementById("rdTogglePins");
  const rdClearAll = document.getElementById("rdClearAll");
  const rdList = document.getElementById("rdList");

  let reviewNotes = [];
  let pinsVisible = true;
  let pinMode = false;
  let autoMicEnabled = false;
  let draftReview = null;
  let clearArmed = false;

  function togglePinMode(force) {
    pinMode = force !== undefined ? force : !pinMode;
    document.body.classList.toggle("pin-mode", pinMode);
    btnPinMode?.classList.toggle("active", pinMode);
  }
  btnPinMode?.addEventListener("click", () => togglePinMode());

  // Web Speech API voice dictation controller
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  let recognition = null;
  let isRecordingVoice = false;
  let voiceBaseText = "";
  let voiceFinalText = "";

  function setVoiceUI(recording, statusText = "") {
    isRecordingVoice = recording;
    if (rpMicBtn) rpMicBtn.classList.toggle("recording", recording);
    if (rpMicLabel) rpMicLabel.textContent = recording ? "Stop Mic" : "Browser Mic";
    if (rpVoiceStatus) {
      rpVoiceStatus.classList.toggle("live", recording);
      if (statusText) rpVoiceStatus.textContent = statusText;
      else if (recording) rpVoiceStatus.textContent = "Listening… speak now";
      else rpVoiceStatus.textContent = "Ready — dictate with Wispr Flow or type";
    }
  }

  function stopVoiceDictation() {
    if (recognition) {
      try { recognition.onresult = null; recognition.onerror = null; recognition.onend = null; recognition.stop(); } catch (_) {}
      recognition = null;
    }
    if (isRecordingVoice) setVoiceUI(false, "Voice paused — press Enter to save");
  }

  function startVoiceDictation() {
    if (!SpeechRec) {
      setVoiceUI(false, "Browser Speech API unavailable — use OS voice or type");
      return;
    }
    if (isRecordingVoice) {
      stopVoiceDictation();
      return;
    }
    stopVoiceDictation();
    const rec = new SpeechRec();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";
    voiceBaseText = rpInput ? rpInput.value.trim() : "";
    voiceFinalText = "";

    rec.onstart = () => setVoiceUI(true, "Listening… speak your feedback");
    rec.onresult = (event) => {
      let interim = "";
      let finals = "";
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        const t = res[0]?.transcript || "";
        if (res.isFinal) finals += t;
        else interim += t;
      }
      voiceFinalText = finals.trim();
      const combined = [voiceBaseText, voiceFinalText, interim.trim()].filter(Boolean).join(" ").replace(/\s+/g, " ");
      if (rpInput) {
        rpInput.value = combined;
        rpInput.scrollTop = rpInput.scrollHeight;
      }
    };
    rec.onerror = (ev) => {
      const code = ev.error || "error";
      recognition = null;
      if (code === "not-allowed" || code === "service-not-allowed") {
        setVoiceUI(false, "Mic permission blocked — allow mic or type here");
      } else if (code === "no-speech") {
        setVoiceUI(false, "No speech detected — click Start Voice to retry");
      } else if (code === "network") {
        setVoiceUI(false, "Speech service offline — use OS voice or type");
      } else {
        setVoiceUI(false, `Voice stopped (${code}) — type or retry`);
      }
    };
    rec.onend = () => {
      recognition = null;
      if (isRecordingVoice) setVoiceUI(false, "Voice finished — press Enter to save");
    };

    recognition = rec;
    try {
      rec.start();
    } catch (_) {
      recognition = null;
      setVoiceUI(false, "Could not start mic — click Start Voice to retry");
    }
  }

  try {
    const saved = JSON.parse(localStorage.getItem(REVIEW_STORAGE_KEY) || "[]");
    if (Array.isArray(saved)) reviewNotes = saved;
    const savedVis = localStorage.getItem(REVIEW_PINS_KEY);
    if (savedVis === "0") pinsVisible = false;
    const savedAutoMic = localStorage.getItem(REVIEW_AUTOMIC_KEY);
    if (savedAutoMic === "1") autoMicEnabled = true;
    if (rpAutoMic) rpAutoMic.checked = autoMicEnabled;
  } catch (_) {}

  rpAutoMic?.addEventListener("change", () => {
    autoMicEnabled = !!rpAutoMic.checked;
    try { localStorage.setItem(REVIEW_AUTOMIC_KEY, autoMicEnabled ? "1" : "0"); } catch (_) {}
  });
  rpMicBtn?.addEventListener("click", () => startVoiceDictation());

  function persistReviews() {
    try {
      localStorage.setItem(REVIEW_STORAGE_KEY, JSON.stringify(reviewNotes));
      localStorage.setItem(REVIEW_PINS_KEY, pinsVisible ? "1" : "0");
    } catch (_) {}
  }

  function extractTargetContext(target) {
    if (!target || !(target instanceof Element)) return "";
    // SVG architecture node or chart card
    const archNode = target.closest(".arch-node");
    if (archNode) {
      const t = archNode.querySelector("text");
      if (t && t.textContent) return t.textContent.trim().slice(0, 44);
    }
    const tableRow = target.closest("tr");
    if (tableRow) {
      const td = tableRow.querySelector("td, th");
      if (td && td.textContent) return td.textContent.trim().replace(/\s+/g, " ").slice(0, 44);
    }
    const direct = target.closest("h1, h2, h3, button, .metric, .card, .chart-card, .p-block, .closing-stat, .game-tile");
    if (direct) {
      const hdr = direct.querySelector(".card-label, .chart-title, .m-k, .pb-hdr, h1, h2, h3") || direct;
      const txt = (hdr.textContent || "").trim().replace(/\s+/g, " ");
      if (txt) return txt.slice(0, 44);
    }
    const raw = (target.textContent || "").trim().replace(/\s+/g, " ");
    return raw.slice(0, 40);
  }

  function toggleReviewDrawer(force) {
    if (!reviewDrawer) return;
    const open = force !== undefined ? force : !reviewDrawer.classList.contains("open");
    reviewDrawer.classList.toggle("open", open);
    btnReview?.classList.toggle("active", open);
    if (open) renderReviewDrawer();
  }

  function closeReviewPopover() {
    stopVoiceDictation();
    if (!reviewPopover) return;
    reviewPopover.classList.remove("open");
    draftReview = null;
  }

  function openReviewPopover({ id = null, slideIdx, xPct, yPct, context = "", text = "", clientX, clientY, autoStartVoice = false }) {
    if (!reviewPopover) return;
    stopVoiceDictation();
    draftReview = { id, slideIdx, xPct, yPct, context };
    rpMeta.textContent = `Slide ${slideIdx + 1}`;
    rpCtx.textContent = context ? `· ${context}` : `· (${xPct}%, ${yPct}%)`;
    rpCtx.title = context || "";
    rpInput.value = text;
    rpDelete.style.display = id ? "inline-flex" : "none";
    rpSave.textContent = id ? "Update" : "Save";
    setVoiceUI(false);

    reviewPopover.classList.add("open");
    const popW = Math.min(340, window.innerWidth - 24);
    const popH = reviewPopover.offsetHeight || 195;
    let left = (clientX ?? (window.innerWidth * xPct / 100)) + 14;
    let top = (clientY ?? ((window.innerHeight - 52) * yPct / 100)) + 14;
    if (left + popW > window.innerWidth - 12) left = Math.max(12, left - popW - 28);
    if (top + popH > window.innerHeight - 66) top = Math.max(12, top - popH - 28);
    reviewPopover.style.left = `${Math.round(left)}px`;
    reviewPopover.style.top = `${Math.round(top)}px`;

    setTimeout(() => { rpInput.focus(); rpInput.setSelectionRange(rpInput.value.length, rpInput.value.length); }, 10);
    if (autoStartVoice && autoMicEnabled && SpeechRec) {
      startVoiceDictation();
    }
  }

  function saveDraftReview() {
    stopVoiceDictation();
    if (!draftReview) return;
    const text = rpInput.value.trim();
    if (!text) {
      if (draftReview.id) deleteReviewNote(draftReview.id);
      closeReviewPopover();
      return;
    }
    if (draftReview.id) {
      const existing = reviewNotes.find((n) => n.id === draftReview.id);
      if (existing) existing.text = text;
    } else {
      reviewNotes.push({
        id: `rv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        slideIdx: draftReview.slideIdx,
        xPct: draftReview.xPct,
        yPct: draftReview.yPct,
        context: draftReview.context,
        text,
        createdAt: Date.now()
      });
    }
    if (!pinsVisible) pinsVisible = true;
    persistReviews();
    closeReviewPopover();
    renderReviewPins();
    renderReviewDrawer();
  }

  function deleteReviewNote(id) {
    reviewNotes = reviewNotes.filter((n) => n.id !== id);
    persistReviews();
    renderReviewPins();
    renderReviewDrawer();
  }

  function renderReviewPins(pulseId = null) {
    if (!pinsLayer) return;
    pinsLayer.classList.toggle("pins-hidden", !pinsVisible);
    pinsLayer.innerHTML = "";

    const totalCount = reviewNotes.length;
    if (reviewCountBadge) {
      reviewCountBadge.textContent = String(totalCount);
      reviewCountBadge.style.display = totalCount > 0 ? "inline-flex" : "none";
    }
    if (rdCount) rdCount.textContent = String(totalCount);
    if (rdTogglePins) rdTogglePins.textContent = pinsVisible ? "Hide Pins" : "Show Pins";

    const slideNotes = reviewNotes.filter((n) => n.slideIdx === current);
    slideNotes.forEach((n, idx) => {
      const pin = document.createElement("button");
      pin.type = "button";
      pin.className = "review-pin" + (n.id === pulseId ? " pulse" : "");
      pin.style.left = `${n.xPct}%`;
      pin.style.top = `${n.yPct}%`;
      pin.textContent = String(idx + 1);
      pin.title = `Slide ${n.slideIdx + 1} note #${idx + 1}: ${n.text}`;
      bindTip(pin, `<b>Note #${idx + 1} · Slide ${n.slideIdx + 1}</b><br>${n.text.replace(/</g, "&lt;")}<span class="tt-sub">${n.context ? n.context + " · " : ""}Click pin to edit or delete</span>`);
      pin.addEventListener("click", (e) => {
        e.stopPropagation();
        hideTip();
        const r = pin.getBoundingClientRect();
        openReviewPopover({
          id: n.id,
          slideIdx: n.slideIdx,
          xPct: n.xPct,
          yPct: n.yPct,
          context: n.context,
          text: n.text,
          clientX: r.left + r.width / 2,
          clientY: r.top + r.height / 2
        });
      });
      pinsLayer.appendChild(pin);
    });
  }

  function renderReviewDrawer() {
    if (!rdList) return;
    rdList.innerHTML = "";
    if (!reviewNotes.length) {
      rdList.innerHTML = `<div class="rd-empty">No review notes yet.<br><br><strong>Right-click</strong> anywhere on a slide to drop a comment pin, dictate with Wispr Flow (or type), press <strong>Enter</strong>, then click <strong>Copy All for Agent</strong>.</div>`;
      return;
    }

    const sorted = [...reviewNotes].sort((a, b) => (a.slideIdx - b.slideIdx) || (a.createdAt - b.createdAt));
    sorted.forEach((n) => {
      const slideTitle = slides[n.slideIdx]?.dataset.title || `Slide ${n.slideIdx + 1}`;
      const item = document.createElement("div");
      item.className = "rd-item" + (n.slideIdx === current ? " on-current" : "");
      item.innerHTML = `
        <div class="rd-item-top">
          <span class="rd-item-slide">Slide ${n.slideIdx + 1} · ${slideTitle}</span>
          <button type="button" class="rd-item-del" title="Delete note">✕</button>
        </div>
        ${n.context ? `<div class="rd-item-ctx">@ ${n.context.replace(/</g, "&lt;")} (${n.xPct}%, ${n.yPct}%)</div>` : `<div class="rd-item-ctx">@ (${n.xPct}%, ${n.yPct}%)</div>`}
        <div class="rd-item-text"></div>
      `;
      item.querySelector(".rd-item-text").textContent = n.text;
      item.querySelector(".rd-item-del").addEventListener("click", (e) => {
        e.stopPropagation();
        deleteReviewNote(n.id);
      });
      item.addEventListener("click", () => {
        goTo(n.slideIdx);
        if (!pinsVisible) { pinsVisible = true; persistReviews(); }
        renderReviewPins(n.id);
      });
      rdList.appendChild(item);
    });
  }

  function formatReviewsMarkdown() {
    if (!reviewNotes.length) return "";
    const sorted = [...reviewNotes].sort((a, b) => (a.slideIdx - b.slideIdx) || (a.createdAt - b.createdAt));
    const lines = ["## Slide Review Notes", ""];
    sorted.forEach((n) => {
      const title = slides[n.slideIdx]?.dataset.title || `Slide ${n.slideIdx + 1}`;
      const loc = n.context ? `[${n.context} · x:${n.xPct}%, y:${n.yPct}%]` : `[x:${n.xPct}%, y:${n.yPct}%]`;
      lines.push(`- **Slide ${n.slideIdx + 1} (${title})** ${loc}: ${n.text.replace(/\n+/g, " / ")}`);
    });
    return lines.join("\n");
  }

  function copyReviewsToClipboard() {
    if (!reviewNotes.length) return;
    const md = formatReviewsMarkdown();
    const finish = () => {
      if (!rdCopyAll) return;
      const orig = rdCopyAll.textContent;
      rdCopyAll.textContent = `Copied ${reviewNotes.length} note${reviewNotes.length === 1 ? "" : "s"}!`;
      rdCopyAll.classList.add("copied");
      setTimeout(() => { rdCopyAll.textContent = orig; rdCopyAll.classList.remove("copied"); }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(md).then(finish).catch(() => {
        fallbackCopy(md);
        finish();
      });
    } else {
      fallbackCopy(md);
      finish();
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (_) {}
    document.body.removeChild(ta);
  }

  function dropPinAtEvent(e) {
    if (draftReview && rpInput && rpInput.value.trim()) {
      saveDraftReview();
    }
    const usableH = Math.max(1, window.innerHeight - 52);
    const xPct = Math.max(2, Math.min(98, Math.round((e.clientX / window.innerWidth) * 100)));
    const yPct = Math.max(2, Math.min(96, Math.round((e.clientY / usableH) * 100)));
    const context = extractTargetContext(e.target);
    openReviewPopover({
      slideIdx: current,
      xPct,
      yPct,
      context,
      clientX: e.clientX,
      clientY: e.clientY,
      autoStartVoice: true
    });
  }

  // Trigger pin drop via:
  // 1) Right-Click anywhere on a slide (Shift+Right-Click keeps native browser menu)
  // 2) Alt + Left-Click anywhere on a slide
  // 3) Regular Left-Click while Pin Mode (P) is active
  document.addEventListener("contextmenu", (e) => {
    if (e.shiftKey) return;
    const ignored = e.target.closest(".hud, .overview-modal, .review-drawer, .review-popover, .notes-drawer, .review-pin, input, textarea");
    if (ignored) return;
    e.preventDefault();
    e.stopPropagation();
    dropPinAtEvent(e);
  }, true);

  function handlePinTrigger(e) {
    const ignored = e.target.closest(".hud, .overview-modal, .review-drawer, .review-popover, .notes-drawer, .review-pin");
    if (ignored) return;

    const isAltLeft = e.button === 0 && e.altKey;
    const isPinModeLeft = e.button === 0 && pinMode;

    if (!isAltLeft && !isPinModeLeft) return;

    e.preventDefault();
    e.stopPropagation();

    if (e.type === "mousedown") {
      dropPinAtEvent(e);
    }
  }
  document.addEventListener("mousedown", handlePinTrigger, true);
  document.addEventListener("click", (e) => {
    if ((e.altKey || pinMode) && !e.target.closest(".hud, .overview-modal, .review-drawer, .review-popover, .notes-drawer, .review-pin")) {
      e.preventDefault();
      e.stopPropagation();
    }
  }, true);

  rpSave?.addEventListener("click", saveDraftReview);
  rpCancel?.addEventListener("click", closeReviewPopover);
  rpDelete?.addEventListener("click", () => {
    if (draftReview?.id) deleteReviewNote(draftReview.id);
    closeReviewPopover();
  });
  rpInput?.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { e.preventDefault(); closeReviewPopover(); }
    else if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); saveDraftReview(); }
  });
  document.addEventListener("mousedown", (e) => {
    if (e.button === 0 && reviewPopover?.classList.contains("open")) {
      if (!e.target.closest(".review-popover") && !e.target.closest(".review-pin")) {
        closeReviewPopover();
      }
    }
  });

  btnReview?.addEventListener("click", () => toggleReviewDrawer());
  rdClose?.addEventListener("click", () => toggleReviewDrawer(false));
  rdCopyAll?.addEventListener("click", copyReviewsToClipboard);
  rdAddHere?.addEventListener("click", () => {
    openReviewPopover({
      slideIdx: current,
      xPct: 50,
      yPct: 32,
      context: slides[current]?.dataset.title || "",
      clientX: Math.round(window.innerWidth * 0.45),
      clientY: Math.round(window.innerHeight * 0.28)
    });
  });
  rdTogglePins?.addEventListener("click", () => {
    pinsVisible = !pinsVisible;
    persistReviews();
    renderReviewPins();
  });
  rdClearAll?.addEventListener("click", () => {
    if (!reviewNotes.length) return;
    if (!clearArmed) {
      clearArmed = true;
      rdClearAll.textContent = "Confirm?";
      setTimeout(() => { clearArmed = false; if (rdClearAll) rdClearAll.textContent = "Clear"; }, 2600);
      return;
    }
    clearArmed = false;
    rdClearAll.textContent = "Clear";
    reviewNotes = [];
    persistReviews();
    closeReviewPopover();
    renderReviewPins();
    renderReviewDrawer();
  });

  btnPrev.addEventListener("click", () => goTo(current - 1));
  btnNext.addEventListener("click", () => goTo(current + 1));
  btnNotes.addEventListener("click", () => toggleNotes());
  btnOverview.addEventListener("click", () => toggleOverview());
  closeOverview.addEventListener("click", () => toggleOverview(false));
  overviewModal.addEventListener("click", (e) => { if (e.target === overviewModal) toggleOverview(false); });
  btnFullscreen.addEventListener("click", toggleFullscreen);

  document.addEventListener("keydown", (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = (e.target && e.target.tagName) || "";
    if (tag === "INPUT" || tag === "TEXTAREA") return;

    if (e.key === "Escape") {
      if (reviewPopover?.classList.contains("open")) { closeReviewPopover(); return; }
      if (pinMode) { togglePinMode(false); return; }
      if (reviewDrawer?.classList.contains("open")) { toggleReviewDrawer(false); return; }
      if (overviewModal.classList.contains("open")) { toggleOverview(false); return; }
      if (notesDrawer.classList.contains("open")) { toggleNotes(false); return; }
      return;
    }
    if (overviewModal.classList.contains("open")) return;

    if (current === 1 && simDoAction) {
      const k = e.key.toLowerCase();
      if (k === "w") { e.preventDefault(); simDoAction(1); return; }
      if (k === "s") { e.preventDefault(); simDoAction(2); return; }
      if (k === "a") { e.preventDefault(); simDoAction(3); return; }
      if (k === "d") { e.preventDefault(); simDoAction(4); return; }
      if (k === "z") { e.preventDefault(); simDoAction(5); return; }
      if (k === "r") { e.preventDefault(); simDoReset?.(); return; }
    }

    if (e.key === "ArrowRight" || e.key === "PageDown" || (e.key === " " && tag !== "BUTTON")) {
      e.preventDefault(); goTo(current + 1);
    } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault(); goTo(current - 1);
    } else if (e.key === "Home") {
      e.preventDefault(); goTo(0);
    } else if (e.key === "End") {
      e.preventDefault(); goTo(total - 1);
    } else if (e.key === "p" || e.key === "P") {
      togglePinMode();
    } else if (e.key === "c" || e.key === "C") {
      toggleReviewDrawer();
    } else if (e.key === "n" || e.key === "N") {
      toggleNotes();
    } else if (e.key === "g" || e.key === "G") {
      toggleOverview();
    } else if (e.key === "f" || e.key === "F") {
      toggleFullscreen();
    }
  });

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

  const tpsSortToggle = document.getElementById("tpsSortToggle");
  if (tpsSortToggle) {
    tpsSortToggle.querySelectorAll(".seg-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        tpsSortToggle.querySelectorAll(".seg-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        renderTimeChart(btn.dataset.tpsOrder);
      });
    });
  }

  // Render everything
  initLiveGameSimulator();
  renderGameSplit();
  renderModelSizes();
  initPromptExplorer();
  initTrimWindowAnim();
  renderDelta2("all");
  renderMemTall();
  renderStep();
  renderLanes();
  renderLadder();
  renderTimeChart("chrono");
  renderFullSolution();
  renderRlProcess();
  renderThink();
  renderKaggle();
  buildOverview();

  const initialMatch = location.hash.match(/^#slide-(\d+)$/);
  goTo(initialMatch ? parseInt(initialMatch[1], 10) - 1 : 0, false);
})();
