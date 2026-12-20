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
     Slide 6: Faithful Left-Panel Recreation of 140k Trim Animation
     ------------------------------------------------------------------------ */
  let trimAnimRunning = true;
  let trimMode = "reread"; // "reread" | "splice"
  let trimStepFn = null;

  function initTrimWindowAnim() {
    const wrap = document.getElementById("trimWindowSvgWrap");
    const modeToggle = document.getElementById("trimModeToggle");
    const playBtn = document.getElementById("trimPlayBtn");
    const stepBtn = document.getElementById("trimStepBtn");
    if (!wrap) return;

    const WIN = 140;
    const KEEP = 52;
    const SYS_K = 6;
    const NOTES_K = 5;
    const PIN = SYS_K + NOTES_K; // 11k
    const SIZES = [7, 5, 9, 6, 8, 6, 10, 5, 7, 8, 6, 9, 5, 7, 8, 6, 10, 7, 5, 8, 6, 9, 7, 5, 8, 6, 7, 9, 6, 8, 7, 5, 9, 6, 8];

    // SVG layout coordinates (viewBox 0 0 560 470)
    const VW = 560, VH = 470;
    const BX0 = 84, BX1 = 368, BW = BX1 - BX0;
    const BY0 = 32, BY1 = 454, BH = BY1 - BY0;
    const PX_PER_K = (BH - 10) / WIN;

    const svg = svgEl("svg", { viewBox: `0 0 ${VW} ${VH}`, preserveAspectRatio: "xMidYMin meet" });
    wrap.innerHTML = "";
    wrap.appendChild(svg);

    // Static chrome: outer 140k window track + pinned system prompt + notes
    svg.appendChild(svgEl("text", {
      x: BX1, y: BY0 - 9, "text-anchor": "end",
      fill: "#8f6f5c", "font-family": "JetBrains Mono, monospace", "font-size": 11.5, "font-weight": 600
    }, "140k window"));

    svg.appendChild(svgEl("rect", {
      x: BX0, y: BY0, width: BW, height: BH, rx: 9,
      fill: "#fdf6ee", stroke: "#e2cbb6", "stroke-width": 1.6
    }));

    // "always kept" left label
    svg.appendChild(svgEl("text", {
      x: BX0 - 10, y: BY0 + 20, "text-anchor": "end",
      fill: "#8f6f5c", "font-family": "Inter, sans-serif", "font-size": 11, "font-weight": 500
    }, "always"));
    svg.appendChild(svgEl("text", {
      x: BX0 - 10, y: BY0 + 34, "text-anchor": "end",
      fill: "#8f6f5c", "font-family": "Inter, sans-serif", "font-size": 11, "font-weight": 500
    }, "kept"));

    // Pinned system prompt
    const sysY = BY0 + 5;
    const sysH = SYS_K * PX_PER_K - 2;
    svg.appendChild(svgEl("rect", {
      x: BX0 + 5, y: sysY, width: BW - 10, height: sysH, rx: 4,
      fill: "#efe0d0", stroke: "#c8af98", "stroke-width": 1.2
    }));
    svg.appendChild(svgEl("text", {
      x: BX0 + 13, y: sysY + sysH / 2 + 4, fill: "#5a3d2e",
      "font-family": "Inter, sans-serif", "font-size": 11, "font-weight": 600
    }, "system prompt"));

    // Pinned notes
    const notesY = sysY + sysH + 3;
    const notesH = NOTES_K * PX_PER_K - 2;
    svg.appendChild(svgEl("rect", {
      x: BX0 + 5, y: notesY, width: BW - 10, height: notesH, rx: 4,
      fill: "#f4e4ee", stroke: "#9c5a8e", "stroke-width": 1.2
    }));
    svg.appendChild(svgEl("text", {
      x: BX0 + 13, y: notesY + notesH / 2 + 4, fill: "#74365f",
      "font-family": "Inter, sans-serif", "font-size": 11, "font-weight": 600
    }, "notes"));

    const turnStartY = notesY + notesH + 4;
    const dynamicLayer = svgEl("g");
    svg.appendChild(dynamicLayer);

    // Right-side live counter & bracket layer
    const countNum = svgEl("text", {
      x: BX1 + 16, y: BY0 + 36, fill: "#2a1a12",
      "font-family": "JetBrains Mono, monospace", "font-size": 24, "font-weight": 800
    }, "68k");
    const countSub = svgEl("text", {
      x: BX1 + 16, y: BY0 + 53, fill: "#8f6f5c",
      "font-family": "Inter, sans-serif", "font-size": 11.5, "font-weight": 500
    }, "in the prompt");
    const statusPill = svgEl("text", {
      x: BX1 + 16, y: BY0 + 75, fill: "#c4561f",
      "font-family": "JetBrains Mono, monospace", "font-size": 10.5, "font-weight": 700
    }, "");
    svg.appendChild(countNum);
    svg.appendChild(countSub);
    svg.appendChild(statusPill);

    const bracketLayer = svgEl("g");
    svg.appendChild(bracketLayer);

    // Simulation state
    let turns = []; // { id, k }
    let nextTurnId = 1;
    let state = "grow"; // "grow" | "cut" | "collapse" | "highlight"
    let stateElapsed = 0;
    let cutTurns = [];
    let keptTurns = [];
    let dropOffsetPx = 0;
    let lastAddedId = -1;

    function resetSim() {
      turns = [];
      nextTurnId = 1;
      for (let i = 0; i < 8; i++) {
        turns.push({ id: nextTurnId, k: SIZES[(nextTurnId - 1) % SIZES.length] });
        nextTurnId++;
      }
      state = "grow";
      stateElapsed = 0;
      cutTurns = [];
      keptTurns = [];
      lastAddedId = -1;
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
        // Compute kept tail (~52k) and cut initial turns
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
        if (nextTurnId > 60) resetSim();
      }
    }

    function drawTurn(x, y, h, id, k, style) {
      const g = svgEl("g", { opacity: style.opacity ?? 1 });
      g.appendChild(svgEl("rect", {
        x, y, width: BW - 10, height: Math.max(8, h - 2), rx: 4,
        fill: style.fill, stroke: style.stroke, "stroke-width": style.sw ?? 1.15,
        "stroke-dasharray": style.dash || "none"
      }));
      if (h >= 13) {
        g.appendChild(svgEl("text", {
          x: x + 8, y: y + (h - 2) / 2 + 3.5, fill: style.txt || "#2a1a12",
          "font-family": "Inter, sans-serif", "font-size": 10.5, "font-weight": 500
        }, `turn ${id}`));
        g.appendChild(svgEl("text", {
          x: x + BW - 18, y: y + (h - 2) / 2 + 3.5, "text-anchor": "end", fill: style.kTxt || "#8f6f5c",
          "font-family": "JetBrains Mono, monospace", "font-size": 10
        }, `${k}k`));
      }
      dynamicLayer.appendChild(g);
    }

    function drawBracket(y0, y1, color, line1, line2) {
      const bx = BX1 + 10;
      bracketLayer.appendChild(svgEl("path", {
        d: `M ${bx - 4} ${y0} L ${bx + 2} ${y0} L ${bx + 2} ${y1} L ${bx - 4} ${y1}`,
        fill: "none", stroke: color, "stroke-width": 1.8
      }));
      const midY = (y0 + y1) / 2;
      bracketLayer.appendChild(svgEl("text", {
        x: bx + 10, y: midY - 2, fill: color,
        "font-family": "Inter, sans-serif", "font-size": 11.5, "font-weight": 700
      }, line1));
      if (line2) {
        bracketLayer.appendChild(svgEl("text", {
          x: bx + 10, y: midY + 13, fill: color,
          "font-family": "JetBrains Mono, monospace", "font-size": 10, "font-weight": 600
        }, line2));
      }
    }

    function render() {
      dynamicLayer.innerHTML = "";
      bracketLayer.innerHTML = "";

      if (state === "grow") {
        let curY = turnStartY;
        turns.forEach((t) => {
          const h = t.k * PX_PER_K;
          const isNew = t.id === lastAddedId && stateElapsed < 280;
          drawTurn(BX0 + 5, curY, h, t.id, t.k, {
            fill: isNew ? "#f0bc9c" : "#f6d6c1",
            stroke: "#c4561f"
          });
          curY += h;
        });
        const tot = totalK(turns);
        countNum.textContent = `${tot}k`;
        countNum.setAttribute("fill", tot >= 130 ? "#c4561f" : "#2a1a12");
        statusPill.textContent = tot >= 130 ? "approaching 140k…" : "filling turn by turn";
        statusPill.setAttribute("fill", tot >= 130 ? "#c4561f" : "#8f6f5c");
      } else if (state === "cut") {
        const p = easeInOut(stateElapsed / 900);
        let curY = turnStartY;
        const cutTop = curY;
        cutTurns.forEach((t) => {
          const h = t.k * PX_PER_K;
          drawTurn(BX0 + 5 - p * 16, curY, h, t.id, t.k, {
            fill: "#ecded0", stroke: "#bea591", dash: "4 3", opacity: 1 - p * 0.72,
            txt: "#8f6f5c", kTxt: "#a88f7e"
          });
          curY += h;
        });
        const cutBot = curY - 2;
        keptTurns.forEach((t) => {
          const h = t.k * PX_PER_K;
          drawTurn(BX0 + 5, curY, h, t.id, t.k, { fill: "#f6d6c1", stroke: "#c4561f" });
          curY += h;
        });
        countNum.textContent = "140k!";
        countNum.setAttribute("fill", "#c4561f");
        statusPill.textContent = "OVERFLOW → cut initial turns";
        statusPill.setAttribute("fill", "#c4561f");
        drawBracket(cutTop + 2, cutBot, "#b8461a", "cut away", `~${cutTurns.reduce((s, t) => s + t.k, 0)}k initial turns`);
      } else if (state === "collapse") {
        const p = easeInOut(stateElapsed / 850);
        const shift = dropOffsetPx * (1 - p);
        let curY = turnStartY + shift;
        const keptTop = curY;
        const isSplice = trimMode === "splice";
        keptTurns.forEach((t) => {
          const h = t.k * PX_PER_K;
          drawTurn(BX0 + 5, curY, h, t.id, t.k, {
            fill: isSplice ? "#e6f7f0" : "#e5e6f5",
            stroke: isSplice ? "#1baf7a" : "#4d56b8",
            txt: isSplice ? "#0f6848" : "#2e3585",
            kTxt: isSplice ? "#13795b" : "#4d56b8"
          });
          curY += h;
        });
        const keptBot = curY - 2;
        const tot = totalK(keptTurns);
        countNum.textContent = `${tot}k`;
        countNum.setAttribute("fill", isSplice ? "#13795b" : "#4d56b8");
        statusPill.textContent = isSplice ? "KV blocks pushed up ↑" : "moving kept tail up ↑";
        statusPill.setAttribute("fill", isSplice ? "#13795b" : "#4d56b8");
        drawBracket(
          keptTop + 2, keptBot,
          isSplice ? "#13795b" : "#4d56b8",
          isSplice ? "kept ~52k, KV spliced ↑" : "kept ~52k, read again",
          isSplice ? "0 ms prefill (lossy)" : "or swap slot here free"
        );
      } else if (state === "highlight") {
        let curY = turnStartY;
        const keptTop = curY;
        const isSplice = trimMode === "splice";
        keptTurns.forEach((t) => {
          const h = t.k * PX_PER_K;
          drawTurn(BX0 + 5, curY, h, t.id, t.k, {
            fill: isSplice ? "#e6f7f0" : "#e5e6f5",
            stroke: isSplice ? "#1baf7a" : "#4d56b8",
            txt: isSplice ? "#0f6848" : "#2e3585",
            kTxt: isSplice ? "#13795b" : "#4d56b8"
          });
          curY += h;
        });
        const keptBot = curY - 2;
        const tot = totalK(keptTurns);
        countNum.textContent = `${tot}k`;
        countNum.setAttribute("fill", isSplice ? "#13795b" : "#4d56b8");
        statusPill.textContent = isSplice ? "0 ms prefill → keep filling" : "re-prefilled → keep filling";
        statusPill.setAttribute("fill", isSplice ? "#13795b" : "#4d56b8");
        drawBracket(
          keptTop + 2, keptBot,
          isSplice ? "#13795b" : "#4d56b8",
          isSplice ? "kept ~52k, KV spliced ↑" : "kept ~52k, read again",
          isSplice ? "0 ms prefill (lossy)" : "free swap boundary"
        );
      }
    }

    function advanceState(dt) {
      stateElapsed += dt;
      if (state === "grow" && stateElapsed >= 520) {
        stateElapsed = 0;
        addNextOrStartTrim();
      } else if (state === "cut" && stateElapsed >= 980) {
        state = "collapse";
        stateElapsed = 0;
      } else if (state === "collapse" && stateElapsed >= 900) {
        state = "highlight";
        stateElapsed = 0;
      } else if (state === "highlight" && stateElapsed >= 1350) {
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
        stateElapsed = 850;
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
     Slide 10: Wall-Clock Breakdown + Stage Waterfalls
     ------------------------------------------------------------------------ */
  function renderTimeChart(mode = "stacked") {
    const wrap = document.getElementById("chartTime");
    const legend = document.getElementById("timeLegend");
    if (!wrap) return;
    wrap.innerHTML = "";

    if (mode === "stacked") {
      legend.style.visibility = "visible";
      const W = 1120, H = 326;
      const padL = 232, padR = 172, padT = 12, padB = 26;
      const rowH = (H - padT - padB) / DATA.TIME.length;
      const maxMs = 4300;
      const wOf = (ms) => (ms / maxMs) * (W - padL - padR);
      const colors = { decode: "#2a78d6", fresh: "#eb6834", reread: "#1baf7a", perread: "#6250d6", idle: "#eda100" };
      const keys = ["decode", "fresh", "reread", "perread", "idle"];
      const labels = { decode: "Decode", fresh: "New turn", reread: "Re-read", perread: "Per-read + stalls", idle: "Idle lanes" };

      const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMin meet" });
      [0, 1000, 2000, 3000, 4000].forEach((t) => {
        const x = padL + wOf(t);
        svg.appendChild(svgEl("line", { x1: x, y1: padT, x2: x, y2: H - padB, stroke: "#e5e8e2", "stroke-dasharray": t ? "3 3" : "none" }));
        svg.appendChild(svgEl("text", { x, y: H - 6, "text-anchor": "middle", fill: "#767e86", "font-family": "JetBrains Mono, monospace", "font-size": 11 }, `${t.toLocaleString()} ms`));
      });

      DATA.TIME.forEach((r, i) => {
        const y = padT + i * rowH;
        const bh = Math.min(24, rowH - 9);
        const by = y + (rowH - bh) / 2;
        const g = svgEl("g");
        if (r.star) g.appendChild(svgEl("rect", { x: 4, y: y + 1, width: W - 8, height: rowH - 2, rx: 5, fill: "#eaf5ec" }));
        if (r.unbucketed) g.appendChild(svgEl("rect", { x: 4, y: y + 1, width: W - 8, height: rowH - 2, rx: 5, fill: "#fdf3ee" }));

        g.appendChild(svgEl("text", {
          x: padL - 12, y: by + bh / 2 + 4, "text-anchor": "end",
          fill: r.star ? "#1f6b30" : r.unbucketed ? "#b8461a" : r.ghost ? "#767e86" : "#14171a",
          "font-family": "Inter, sans-serif", "font-size": 12.2, "font-weight": (r.star || r.unbucketed) ? 700 : 500
        }, `${r.d} · ${r.n}`));

        let curX = padL, total = 0;
        if (r.unbucketed) {
          total = r.totalMs;
          const segW = wOf(total);
          const rect = svgEl("rect", {
            x: curX, y: by, width: segW, height: bh, rx: 3,
            fill: "#d67a52", stroke: "#b8461a", "stroke-width": 1, "stroke-dasharray": "4 2.5"
          });
          bindTip(rect, `<b>${r.d} · ${r.n}</b><br>Initial unoptimized Qwen3.8-Flash-Next baseline: <b>${r.tok} tok/s</b><br>Total wall-clock: <b>${total.toLocaleString()} ms / 1k tok</b> (9.0× slower than 56.02)<span class="tt-sub">Pre-SGLang baseline — unbucketed total wall-clock</span>`);
          g.appendChild(rect);
          g.appendChild(svgEl("text", {
            x: curX + segW / 2, y: by + bh / 2 + 3.5, "text-anchor": "middle",
            fill: "#ffffff", "font-family": "JetBrains Mono, monospace", "font-size": 10.2, "font-weight": 700
          }, "First Qwen3.8-Flash-Next baseline · 9.0× slower than final"));
          curX += segW;
        } else {
          keys.forEach((k) => {
            const v = r.p[k];
            total += v;
            const segW = wOf(v);
            const rect = svgEl("rect", { x: curX, y: by, width: Math.max(1, segW - 1), height: bh, rx: 2, fill: colors[k], opacity: r.ghost ? 0.55 : 1 });
            bindTip(rect, `<b>${r.d} · ${r.n}</b><br>${labels[k]}: <b>${v.toFixed(1)} ms / 1k tok</b><br>Total: <b>${Math.round(total).toLocaleString()} ms</b> (${r.tok.toLocaleString()} tok/s · ${r.lanes}g · ${r.acc} tok/pass)`);
            g.appendChild(rect);
            curX += segW;
          });
        }

        g.appendChild(svgEl("text", {
          x: curX + 8, y: by + bh / 2 + 4,
          fill: r.star ? "#1f6b30" : r.unbucketed ? "#b8461a" : "#14171a",
          "font-family": "JetBrains Mono, monospace", "font-size": 11.3, "font-weight": 700
        }, `${Math.round(total).toLocaleString()} ms · ${r.tok.toLocaleString()} tok/s${r.star ? " ★" : ""}`));
        svg.appendChild(g);
      });
      wrap.appendChild(svg);
      return;
    }

    legend.style.visibility = "hidden";
    const wf = DATA.WF[mode];
    const W = 1120, H = 310;
    const padL = 62, padR = 24, padT = 34, padB = 56;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const yOf = (v) => padT + plotH - (v / wf.max) * plotH;

    const svg = svgEl("svg", { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: "xMidYMin meet" });
    svg.appendChild(svgEl("text", { x: padL, y: 18, fill: "#14171a", "font-family": "Inter, sans-serif", "font-size": 13.5, "font-weight": 700 }, wf.label));

    const ticks = mode === "decode" ? [0, 300, 600, 900, 1200] : [0, 70, 140, 210, 280];
    ticks.forEach((t) => {
      const y = yOf(t);
      svg.appendChild(svgEl("line", { x1: padL, y1: y, x2: W - padR, y2: y, stroke: "#e5e8e2", "stroke-dasharray": t ? "3 3" : "none" }));
      svg.appendChild(svgEl("text", { x: padL - 8, y: y + 4, "text-anchor": "end", fill: "#767e86", "font-family": "JetBrains Mono, monospace", "font-size": 10.5 }, String(t)));
    });

    const cols = [];
    cols.push({ d: wf.steps[0][0], label: wf.steps[0][1], y0: 0, y1: wf.steps[0][2], val: wf.steps[0][2], type: "total" });
    for (let i = 1; i < wf.steps.length; i++) {
      const prev = wf.steps[i - 1][2], curr = wf.steps[i][2], delta = curr - prev;
      cols.push({ d: wf.steps[i][0], label: wf.steps[i][1], y0: Math.min(prev, curr), y1: Math.max(prev, curr), val: delta, curr, type: delta <= 0 ? "drop" : "rise" });
    }
    const last = wf.steps[wf.steps.length - 1];
    cols.push({ d: "23 Oct", label: "56.02 final", y0: 0, y1: last[2], val: last[2], type: "final" });

    const stepW = plotW / cols.length, barW = Math.min(92, stepW * 0.56);
    cols.forEach((c, i) => {
      const cx = padL + i * stepW + stepW / 2;
      const top = yOf(c.y1), bot = yOf(c.y0), bh = Math.max(4, bot - top);
      const fill = c.type === "total" ? wf.color : c.type === "final" ? "#2b8a3e" : c.type === "drop" ? "#1baf7a" : "#eb6834";

      const g = svgEl("g");
      g.appendChild(svgEl("rect", { x: cx - barW / 2, y: top, width: barW, height: bh, rx: 4, fill }));

      if (i > 0) {
        const prevLevel = i === cols.length - 1 ? last[2] : wf.steps[i - 1][2];
        const py = yOf(prevLevel);
        svg.appendChild(svgEl("line", { x1: cx - stepW + barW / 2, y1: py, x2: cx - barW / 2, y2: py, stroke: "#b8beb5", "stroke-dasharray": "3 2", "stroke-width": 1.2 }));
      }

      const txt = (c.type === "total" || c.type === "final") ? `${Math.round(c.val)} ms` : `${c.val > 0 ? "+" : ""}${c.val.toFixed(1)}`;
      g.appendChild(svgEl("text", { x: cx, y: top - 7, "text-anchor": "middle", fill: c.type === "rise" ? "#b8461a" : c.type === "final" ? "#1f6b30" : "#14171a", "font-family": "JetBrains Mono, monospace", "font-size": 12, "font-weight": 700 }, txt));
      g.appendChild(svgEl("text", { x: cx, y: H - 34, "text-anchor": "middle", fill: "#14171a", "font-family": "JetBrains Mono, monospace", "font-size": 11, "font-weight": 700 }, c.d));
      const short = c.label.length > 22 ? c.label.slice(0, 21) + "…" : c.label;
      g.appendChild(svgEl("text", { x: cx, y: H - 17, "text-anchor": "middle", fill: "#434a52", "font-family": "Inter, sans-serif", "font-size": 10.5 }, short));
      bindTip(g, `<b>${c.d} · ${c.label}</b><br>${c.type === "drop" || c.type === "rise" ? `Delta: <b>${c.val > 0 ? "+" : ""}${c.val.toFixed(1)} ms</b> (now ${c.curr.toFixed(1)} ms)` : `Level: <b>${c.val.toFixed(1)} ms / 1k tok</b>`}`);
      svg.appendChild(g);
    });
    wrap.appendChild(svg);
  }

  /* ------------------------------------------------------------------------
     Slide 11: Interactive Full-Solution Architecture Diagram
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

    const defaultInspect = {
      theme: "",
      badge: "OVERVIEW",
      title: "Hover any block above to inspect its measured gain",
      gain: "3.6× SGLang · 7.3× vLLM",
      desc: "2,150 tok/s whole-run · 465 ms/1k tok (−72%) · 32 concurrent decode lanes (34 admitted) · 56.02 Public LB",
      tag: "69 / 191 shipped"
    };

    function setInspector(item) {
      if (!inspector) return;
      inspector.className = "arch-inspector" + (item.theme ? ` theme-${item.theme}` : "");
      if (aiBadge) aiBadge.textContent = item.badge;
      if (aiTitle) aiTitle.textContent = item.title;
      if (aiGain) aiGain.textContent = item.gain;
      if (aiDesc) aiDesc.textContent = item.desc;
      if (aiTag) aiTag.textContent = item.tag;
    }

    const W = 1180, H = 482;
    const svg = svgEl("svg", {
      viewBox: `0 0 ${W} ${H}`,
      preserveAspectRatio: "xMidYMin meet",
      class: "arch-svg"
    });

    // Arrowhead markers
    const defs = svgEl("defs");
    function addMarker(id, color) {
      const m = svgEl("marker", {
        id, viewBox: "0 0 10 10", refX: 8.5, refY: 5,
        markerWidth: 6.5, markerHeight: 6.5, orient: "auto-start-reverse"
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
      cream:    { box: "#FAF8F3", stroke: "#CAB372", badgeBg: "#F2E9CE", badgeFg: "#7A5C14", nodeStroke: "#D9C99A", pillBg: "#E6F4EA", pillFg: "#166534" },
      lavender: { box: "#F6F6FA", stroke: "#8889BA", badgeBg: "#E6E6F6", badgeFg: "#454689", nodeStroke: "#BDBEE0", pillBg: "#E6F4EA", pillFg: "#166534" },
      slate:    { box: "#F4F5F7", stroke: "#73859E", badgeBg: "#E2E8F0", badgeFg: "#2E4360", nodeStroke: "#B5C2D3", pillBg: "#E6F4EA", pillFg: "#166534" },
      terra:    { box: "#FAF5F3", stroke: "#BE8665", badgeBg: "#F4DFD5", badgeFg: "#9A441D", nodeStroke: "#DDB39C", pillBg: "#FDEAE4", pillFg: "#B43B15" }
    };

    // 1. Top Anchor Banner
    svg.appendChild(svgEl("rect", {
      x: 8, y: 4, width: W - 16, height: 38, rx: 7,
      fill: "#F8F9FA", stroke: "#8593A8", "stroke-width": 1.2
    }));
    svg.appendChild(svgEl("text", {
      x: 20, y: 20, fill: "#14171A",
      "font-family": "Inter, sans-serif", "font-size": 12.2, "font-weight": 700
    }, "Single-GPU Kaggle Sandbox  ·  Qwen3.8-Flash-Next (176B MoE)"));
    svg.appendChild(svgEl("text", {
      x: 20, y: 35, fill: "#5C5B66",
      "font-family": "JetBrains Mono, monospace", "font-size": 10.2, "font-weight": 500
    }, "1× RTX PRO 6000 (96 GB VRAM @ 1.54 TB/s)  +  177 GB Host RAM (48 CPU Cores @ 60 GB/s)  ·  9 Hours  ·  110 Unseen Games"));

    // Right KPI outcome pill inside banner
    svg.appendChild(svgEl("rect", {
      x: 782, y: 10, width: 378, height: 26, rx: 13,
      fill: "#EAF5EC", stroke: "#7BC08C", "stroke-width": 1
    }));
    svg.appendChild(svgEl("text", {
      x: 971, y: 27, "text-anchor": "middle", fill: "#165A2B",
      "font-family": "JetBrains Mono, monospace", "font-size": 10.8, "font-weight": 700
    }, "56.02 Public LB · 2,150 tok/s · 7.3× vLLM · 3.6× SGLang"));

    // Top-down connector arrows from Banner to Columns A, B, C
    [181, 557, 966].forEach((cx) => {
      svg.appendChild(svgEl("line", {
        x1: cx, y1: 42, x2: cx, y2: 55,
        stroke: "#60728D", "stroke-width": 1.3, "marker-end": "url(#arrSlate)"
      }));
    });

    // Helper: draw section container with circular badge
    function drawSection(x, y, w, h, letter, title, sub, themeKey, dashed = false) {
      const th = THEMES[themeKey];
      svg.appendChild(svgEl("rect", {
        x, y, width: w, height: h, rx: 8,
        fill: th.box, stroke: th.stroke, "stroke-width": 1.25,
        "stroke-dasharray": dashed ? "4 3" : "none"
      }));
      // Circular letter badge
      svg.appendChild(svgEl("circle", {
        cx: x + 19, cy: y + 16, r: 9.5,
        fill: th.badgeBg, stroke: th.stroke, "stroke-width": 1
      }));
      svg.appendChild(svgEl("text", {
        x: x + 19, y: y + 19.5, "text-anchor": "middle", fill: th.badgeFg,
        "font-family": "Inter, sans-serif", "font-size": 10.5, "font-weight": 800
      }, letter));
      svg.appendChild(svgEl("text", {
        x: x + 34, y: y + 19.5, fill: "#14171A",
        "font-family": "Inter, sans-serif", "font-size": 12.2, "font-weight": 700
      }, title));
      if (sub) {
        svg.appendChild(svgEl("text", {
          x: x + w - 10, y: y + 19, "text-anchor": "end", fill: "#5C5B66",
          "font-family": "JetBrains Mono, monospace", "font-size": 9.5
        }, sub));
      }
    }

    // Track pinned / active state
    let pinnedNode = null;
    const allNodeGroups = [];

    function activateNode(g, meta) {
      allNodeGroups.forEach((el) => el.classList.remove("is-active"));
      g.classList.add("is-active");
      svg.classList.add("has-hover");
      setInspector(meta);
    }

    function clearHover() {
      if (pinnedNode) {
        activateNode(pinnedNode.g, pinnedNode.meta);
        return;
      }
      allNodeGroups.forEach((el) => el.classList.remove("is-active"));
      svg.classList.remove("has-hover");
      setInspector(defaultInspect);
    }

    svg.addEventListener("click", (e) => {
      if (!e.target.closest(".arch-node") && pinnedNode) {
        pinnedNode.g.classList.remove("is-pinned");
        pinnedNode = null;
        clearHover();
      }
    });

    // Helper: draw interactive innovation sub-card
    function drawNode(cfg) {
      const th = THEMES[cfg.theme];
      const g = svgEl("g", { class: "arch-node", tabindex: "0" });
      g.appendChild(svgEl("rect", {
        class: "node-bg",
        x: cfg.x, y: cfg.y, width: cfg.w, height: cfg.h, rx: 6,
        fill: "#FFFFFF", stroke: th.nodeStroke, "stroke-width": 1.1
      }));

      // Left subtle accent tick
      g.appendChild(svgEl("rect", {
        x: cfg.x + 1, y: cfg.y + 6, width: 3, height: cfg.h - 12, rx: 1.5,
        fill: th.stroke, opacity: 0.75
      }));

      if (cfg.compact) {
        // Compact chip (used in Section E)
        g.appendChild(svgEl("text", {
          x: cfg.x + 10, y: cfg.y + 16, fill: "#14171A",
          "font-family": "Inter, sans-serif", "font-size": 10.6, "font-weight": 700
        }, cfg.title));
        g.appendChild(svgEl("rect", {
          x: cfg.x + 8, y: cfg.y + 22, width: cfg.w - 16, height: 15, rx: 7.5,
          fill: th.pillBg
        }));
        g.appendChild(svgEl("text", {
          x: cfg.x + cfg.w / 2, y: cfg.y + 32.5, "text-anchor": "middle", fill: th.pillFg,
          "font-family": "JetBrains Mono, monospace", "font-size": 9.3, "font-weight": 700
        }, cfg.pill));
      } else if (cfg.rowCard) {
        // Horizontal bottom card (Section D): title left + compact pill top-right, unobstructed full-width subtitle below
        const pillW = Math.max(58, cfg.pill.length * 6.0 + 12);
        const pillX = cfg.x + cfg.w - pillW - 7;
        const pillY = cfg.y + 5;

        g.appendChild(svgEl("text", {
          x: cfg.x + 10, y: cfg.y + 16.5, fill: "#14171A",
          "font-family": "Inter, sans-serif", "font-size": 10.8, "font-weight": 700
        }, cfg.title));

        g.appendChild(svgEl("rect", {
          x: pillX, y: pillY, width: pillW, height: 16, rx: 8,
          fill: th.pillBg
        }));
        g.appendChild(svgEl("text", {
          x: pillX + pillW / 2, y: pillY + 11.2, "text-anchor": "middle", fill: th.pillFg,
          "font-family": "JetBrains Mono, monospace", "font-size": 8.9, "font-weight": 700
        }, cfg.pill));

        g.appendChild(svgEl("text", {
          x: cfg.x + 10, y: cfg.y + 33, fill: "#5C5B66",
          "font-family": "Inter, sans-serif", "font-size": 9.4
        }, cfg.sub));
      } else {
        // Standard card with right-aligned percentage gain pill
        const pillW = Math.max(66, cfg.pill.length * 6.6 + 14);
        const pillX = cfg.x + cfg.w - pillW - 8;
        const pillY = cfg.y + 7;

        g.appendChild(svgEl("text", {
          x: cfg.x + 11, y: cfg.y + 19, fill: "#14171A",
          "font-family": "Inter, sans-serif", "font-size": 11.3, "font-weight": 700
        }, cfg.title));

        g.appendChild(svgEl("text", {
          x: cfg.x + 11, y: cfg.y + 36, fill: "#5C5B66",
          "font-family": "Inter, sans-serif", "font-size": 9.9
        }, cfg.sub));

        g.appendChild(svgEl("rect", {
          x: pillX, y: pillY, width: pillW, height: 19, rx: 9.5,
          fill: th.pillBg
        }));
        g.appendChild(svgEl("text", {
          x: pillX + pillW / 2, y: pillY + 13, "text-anchor": "middle", fill: th.pillFg,
          "font-family": "JetBrains Mono, monospace", "font-size": 9.6, "font-weight": 700
        }, cfg.pill));
      }

      const meta = {
        theme: cfg.theme,
        badge: cfg.badge,
        title: cfg.title,
        gain: cfg.gainFull || cfg.pill,
        desc: cfg.detail,
        tag: cfg.tag
      };

      const tipHtml = `<b>${cfg.title}</b> · <span style="color:${cfg.theme === "terra" ? "#ff9e7a" : "#7ee7a8"}; font-family:JetBrains Mono,monospace;">${cfg.gainFull || cfg.pill}</span><br>${cfg.detail}<span class="tt-sub">${cfg.badge} · ${cfg.tag}</span>`;
      bindTip(g, tipHtml);

      g.addEventListener("mouseenter", () => activateNode(g, meta));
      g.addEventListener("focus", () => activateNode(g, meta));
      g.addEventListener("mouseleave", clearHover);
      g.addEventListener("blur", clearHover);
      g.addEventListener("click", (e) => {
        e.stopPropagation();
        if (pinnedNode && pinnedNode.g === g) {
          g.classList.remove("is-pinned");
          pinnedNode = null;
          clearHover();
        } else {
          if (pinnedNode) pinnedNode.g.classList.remove("is-pinned");
          g.classList.add("is-pinned");
          pinnedNode = { g, meta };
          activateNode(g, meta);
        }
      });

      allNodeGroups.push(g);
      svg.appendChild(g);
    }

    // 2. Column (A): Agent Harness & Scheduler (Warm Cream)
    drawSection(8, 56, 346, 326, "A", "Agent Harness & Scheduler", "34 admitted", "cream");

    const colA = [
      {
        title: "34 Admitted / 32 Decode Overlap",
        sub: "2 extra games hide Python & env turnaround",
        pill: "+4.7 pts",
        gainFull: "+4.7 pts board",
        detail: "Admitting 34 games over 32 live decode lanes keeps GPU saturated while agents execute Python tools and game steps.",
        tag: "Scheduling · exact"
      },
      {
        title: "Single python(code) + Segmentation",
        sub: "current_frame.segmentation · action() · run_checked()",
        pill: "1 tool",
        gainFull: "Structured perception",
        detail: "One persistent Python sandbox with connected-component segmentation, check_rule(), and multi-step scripts per turn.",
        tag: "Harness · Act I"
      },
      {
        title: "Persistent notes + 140k Trim-Refill",
        sub: "Pinned prompt + notes; cut oldest half → re-prefill ~52k",
        pill: "∞ horizon",
        gainFull: "Zero rule amnesia",
        detail: "At 140k tokens, drop oldest half of turns while keeping pinned prompt, notes, and recent turns; clean re-prefill beats splicing.",
        tag: "Memory · exact"
      },
      {
        title: "Prefix Cache + Pin Side-Calls",
        sub: "kpinbranch · verbatim \\n\\n · lost-history fix (−66%)",
        pill: "+20.9% / +8%",
        gainFull: "+20.9% & +8.0% tok/s",
        detail: "Pin side-call KV checkpoints (kpinbranch +20.9% tok/s), preserve verbatim prefix (+8.0% tok/s), and fix 48-lane lost-history re-reads (−66%).",
        tag: "KV Reuse · exact"
      },
      {
        title: "Off-Loop SHA-256 + SHM + DNS Fix",
        sub: "Hash 205→8.5 ms · SHM 59→2.5 ms · DNS 12.8s→0",
        pill: "−96% stall",
        gainFull: "−96% scheduler stall",
        detail: "Moving SHA-256 image hashing off the main scheduler loop cut a 4.2% whole-run stall by 96%; kshm (−96% copy) & kdnsfix (12.8s→0).",
        tag: "I/O Overhead · exact"
      }
    ];
    colA.forEach((n, i) => drawNode({
      ...n, theme: "cream", badge: "A · HARNESS",
      x: 18, y: 88 + i * 57, w: 326, h: 51
    }));

    // 3. Column (B): Model Compression & 96 GB VRAM (Soft Lavender)
    drawSection(378, 56, 358, 326, "B", "Model Compression & VRAM", "76 → 46.2 GiB", "lavender");

    const colB = [
      {
        title: "Expert Pruning (512 → 341 / layer)",
        sub: "Drop least-used 1/3 routed experts per MoE layer",
        pill: "−20 GiB",
        gainFull: "−20 GiB VRAM (−33% experts)",
        detail: "Dropping the least-activated third of routed experts freed ~20 GiB VRAM with negligible accuracy impact across ARC-3 games.",
        tag: "Pruning · lossy"
      },
      {
        title: "4-bit Experts + W8A8 Dense Weights",
        sub: "AutoRound 4-bit MoE · kw8 (−7.2%) · kw8a8 (−10%)",
        pill: "−39% wt",
        gainFull: "76.0 → 46.2 GiB · −10% step",
        detail: "4-bit AutoRound routed experts + 8-bit dense weights/activations (kw8 −7.2% step, kw8a8 −10% step) shrunk weights from 76 to 46.2 GiB.",
        tag: "Quantization · lossy"
      },
      {
        title: "NVFP4 4-bit KV Cache Pool",
        sub: "11.6 GiB (1.01M) → 24.5 GiB (3.80M tok) · FP8 draft",
        pill: "3.8× ctx",
        gainFull: "3.8× KV tokens (+276%)",
        detail: "NVFP4 4-bit KV (~2× per-GB density) + freed VRAM expanded cached history from 1.01M to 3.80M tokens, scaling 7→32 live lanes.",
        tag: "KV Cache · lossy"
      },
      {
        title: "Exact Dedup & Mamba Slot Trim",
        sub: "kdupe +2.04 GB · khfree +0.57 GiB · 180 slots +1.8 GiB",
        pill: "+4.4 GiB",
        gainFull: "+4.4 GiB exact VRAM",
        detail: "Deduplicated shared draft/main weights (kdupe), freed redundant 16-bit LM head (khfree), and tuned Mamba slots 212→180 (KV 3.47M→3.80M).",
        tag: "Memory Hygiene · exact"
      }
    ];
    colB.forEach((n, i) => drawNode({
      ...n, theme: "lavender", badge: "B · MEMORY",
      x: 388, y: 88 + i * 58, w: 338, h: 52
    }));

    // Proportional 96 GB VRAM bar inside Column (B)
    const vramG = svgEl("g", { class: "arch-node", tabindex: "0" });
    vramG.appendChild(svgEl("rect", {
      class: "node-bg",
      x: 388, y: 324, width: 338, height: 48, rx: 6,
      fill: "#FFFFFF", stroke: THEMES.lavender.nodeStroke, "stroke-width": 1.1
    }));
    vramG.appendChild(svgEl("text", {
      x: 398, y: 338, fill: "#14171A",
      "font-family": "JetBrains Mono, monospace", "font-size": 9.8, "font-weight": 700
    }, "Final 95 GiB VRAM Map (32 Live Lanes)"));
    vramG.appendChild(svgEl("text", {
      x: 718, y: 338, "text-anchor": "end", fill: "#166534",
      "font-family": "JetBrains Mono, monospace", "font-size": 9.5, "font-weight": 700
    }, "7 → 32 lanes"));

    const barX = 398, barY = 345, barW = 318, barH = 19;
    const segs = [
      { label: "46.2G Wt", pct: 46.2 / 95, fill: "#6B6CA8", fg: "#FFF" },
      { label: "24.5G NVFP4 KV", pct: 24.5 / 95, fill: "#1BAF7A", fg: "#FFF" },
      { label: "Mamba", pct: 10.5 / 95, fill: "#D4A72C", fg: "#14171A" },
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
        x: sx + sw / 2, y: barY + 13, "text-anchor": "middle", fill: s.fg,
        "font-family": "JetBrains Mono, monospace", "font-size": 8.6, "font-weight": 700
      }, s.label));
      sx += sw;
    });
    const vramMeta = {
      theme: "lavender",
      badge: "B · VRAM MAP",
      title: "Final 95 GiB GPU Allocation",
      gain: "3.8× KV · 32 Lanes",
      desc: "46.2 GiB weights (down from 76 GiB), 24.5 GiB NVFP4 KV (3.80M tokens), 10.5 GiB Mamba state (180 slots), ~14 GiB draft & CUDA graphs.",
      tag: "96 GB RTX PRO 6000"
    };
    bindTip(vramG, `<b>Final 95 GiB GPU Allocation</b><br>46.2 GiB weights · 24.5 GiB NVFP4 KV (3.80M tok) · 180 Mamba slots · CUDA graphs.<span class="tt-sub">Unlocked 7 → 32 concurrent games</span>`);
    vramG.addEventListener("mouseenter", () => activateNode(vramG, vramMeta));
    vramG.addEventListener("mouseleave", clearHover);
    allNodeGroups.push(vramG);
    svg.appendChild(vramG);

    // 4. Column (C): Custom SGLang Engine & Kernels (Cool Slate)
    drawSection(760, 56, 412, 326, "C", "Custom SGLang Engine & Kernels", "35.1 ms · 32g", "slate");

    const colC = [
      {
        title: "MoE Routing & Small-Batch Blocks",
        sub: "kroute −69% · kbafuse −41% · kmoebm16 −10.5% · 3-exp +5%",
        pill: "−69% / −10.5%",
        gainFull: "−69% routing · −10.5% MoE",
        detail: "One-kernel routing (kroute −69%), fused reroute+remap (kbafuse −41%), 16-row MoE tiles (kmoebm16 −10.5%), and batch-aware 3-expert routing (+5.0% speed).",
        tag: "MoE Decode · exact + lossy"
      },
      {
        title: "Int8 Dense GEMM, HC Glue & Output Head",
        sub: "kw8m/x/x3 −21–32% · kfast −6.6% · khc −17% · klmh −25%",
        pill: "−21% to −32%",
        gainFull: "−21% to −32% GEMM · −25% head",
        detail: "Row-sized int8 GEMM kernels (kw8m/x/x3), small 16-bit dense ops (kfast −6.6%), fused hyper-connection glue (−17% launches), single-launch int8 LM head (−25%).",
        tag: "Dense Decode · exact + lossy"
      },
      {
        title: "Sparse Attention, Indexer & Linear Conv",
        sub: "kidx −38% · kgdn/kconv −52% · kqkvz −58% · kqsapf −18.3%",
        pill: "−38% / −52%",
        gainFull: "−38% idx · −52% conv · −58% QKV",
        detail: "Faster sparse indexer (kidx −38%) + 4-bit prefetch (kpf44 −4.3%), fused GDN linear-attention conv (−52%), long-prompt tiles (−18.3%), zero-copy QKV (−58%).",
        tag: "Attention · exact"
      },
      {
        title: "Game-Tuned 4-Step MTP Spec Decode",
        sub: "2.69 → 3.25 tok/pass · kdsamp −90% · kdext +5.2%",
        pill: "+20.8% tok/pass",
        gainFull: "+20.8% tok/pass · −90% sample",
        detail: "Domain-tuned 4-step MTP drafters + kvd lifted acceptance from 2.69 to 3.25 tok/pass (+20.8%), paired with fast draft sampling (−90%) and 1-row extend (+5.2%).",
        tag: "Speculative · exact verify"
      },
      {
        title: "FA4 Vision & Prefill CUDA Graphs",
        sub: "fa4 −76% vision · kpgraph −35% read · kglu −42% · kprefill −19%",
        pill: "−76% / −35%",
        gainFull: "−76% vision · −35% sm. read",
        detail: "FlashAttention-4 vision encoder (−76%), host-sync-free prefill CUDA graphs (−35% small reads), fused prompt glue (−42%), and prefill MoE tiling (−19%).",
        tag: "Prefill & Vision · exact + lossy"
      }
    ];
    colC.forEach((n, i) => drawNode({
      ...n, theme: "slate", badge: "C · KERNELS",
      x: 770, y: 88 + i * 57, w: 392, h: 51
    }));

    // Horizontal arrows connecting Columns A -> B -> C
    // A <-> C prompt/token path (routed cleanly via B gap)
    svg.appendChild(svgEl("line", {
      x1: 354, y1: 170, x2: 376, y2: 170,
      stroke: "#60728D", "stroke-width": 1.4, "marker-end": "url(#arrSlate)"
    }));
    svg.appendChild(svgEl("line", {
      x1: 736, y1: 170, x2: 758, y2: 170,
      stroke: "#6B6CA8", "stroke-width": 1.4, "marker-end": "url(#arrIndigo)"
    }));
    svg.appendChild(svgEl("line", {
      x1: 736, y1: 280, x2: 758, y2: 280,
      stroke: "#6B6CA8", "stroke-width": 1.4, "marker-end": "url(#arrIndigo)"
    }));
    svg.appendChild(svgEl("line", {
      x1: 376, y1: 280, x2: 354, y2: 280,
      stroke: "#60728D", "stroke-width": 1.4, "marker-end": "url(#arrSlate)"
    }));

    // 5. Bottom Layer: (D) Host Memory & CPU Bus + (E) Quality-Gated Rejections
    // Dashed transfer arrows between top row and bottom row
    svg.appendChild(svgEl("line", {
      x1: 181, y1: 382, x2: 181, y2: 403,
      stroke: "#B39236", "stroke-width": 1.3, "stroke-dasharray": "3 2.5",
      "marker-start": "url(#arrGold)", "marker-end": "url(#arrGold)"
    }));
    svg.appendChild(svgEl("line", {
      x1: 557, y1: 382, x2: 557, y2: 403,
      stroke: "#B39236", "stroke-width": 1.3, "stroke-dasharray": "3 2.5",
      "marker-start": "url(#arrGold)", "marker-end": "url(#arrGold)"
    }));
    svg.appendChild(svgEl("text", {
      x: 565, y: 396, fill: "#8A6B1E",
      "font-family": "JetBrains Mono, monospace", "font-size": 8.8, "font-weight": 600
    }, "PCIe · PLE & KV transfers"));

    svg.appendChild(svgEl("line", {
      x1: 966, y1: 382, x2: 966, y2: 403,
      stroke: "#BE8665", "stroke-width": 1.3, "stroke-dasharray": "3 2.5",
      "marker-end": "url(#arrTerra)"
    }));
    svg.appendChild(svgEl("text", {
      x: 974, y: 396, fill: "#9A441D",
      "font-family": "JetBrains Mono, monospace", "font-size": 8.8, "font-weight": 600
    }, "blocked by quality gate"));

    // Section (D): Host Memory & CPU Bus (Warm Cream)
    drawSection(8, 405, 728, 73, "D", "Host Memory & CPU Runtime", "177 GB RAM · 48 Cores @ 60 GB/s", "cream");

    const rowD = [
      {
        title: "94 GB PLE Table",
        sub: "kpleconv chunked conv fixes OOM spike",
        pill: "−65% RAM",
        gainFull: "−65% peak conv RAM",
        detail: "94 GB per-layer embedding table stays in Host RAM; chunked embedding conv (kpleconv) cut peak RAM spike by 65% and fixed OOM.",
        tag: "Host Offload · exact"
      },
      {
        title: "24 GB KV Spill",
        sub: "khost44 async host KV write-through",
        pill: "+7.5% tok/s",
        gainFull: "+7.5% whole-run tok/s",
        detail: "24 GB Host-RAM write-through KV copy (khost44) catches evicted prefix blocks across swaps and lifts whole-run throughput by +7.5%.",
        tag: "Host KV · exact"
      },
      {
        title: "SHM & 48 Cores",
        sub: "34 Python sandboxes · kshm 59→2.5 ms",
        pill: "−96% copy",
        gainFull: "59 → 2.5 ms (−96% copy)",
        detail: "Zero-copy shared-memory image ring (kshm) + 48 host cores run 34 isolated Python sandboxes and ARC game engines without blocking GPU.",
        tag: "CPU Runtime · exact"
      }
    ];
    rowD.forEach((n, i) => drawNode({
      ...n, theme: "cream", badge: "D · HOST BUS", rowCard: true,
      x: 18 + i * 238, y: 430, w: 230, h: 42
    }));

    // Section (E): Quality-Gated Rejections (Dashed Terracotta)
    drawSection(760, 405, 412, 73, "E", "Quality-Gated Rejections", "tested & excluded", "terra", true);

    const rowE = [
      {
        title: "3-bit MoE",
        pill: "−35% think",
        gainFull: "REJECTED · −35% thinking",
        detail: "3-bit experts sped up decode & freed VRAM, but shrank thinking length by 35% and caused 2–5× more dropped tool calls on Kaggle.",
        tag: "Rejected · quality loss"
      },
      {
        title: "Vocab Trim",
        pill: "1-in-5 drift",
        gainFull: "REJECTED · 1-in-5 replies",
        detail: "Trimming output vocabulary accelerated LM head slightly, but altered 1 in 5 agent replies and degraded real game solve rate.",
        tag: "Rejected · output drift"
      },
      {
        title: "KV Splice",
        pill: "0/3 wins",
        gainFull: "REJECTED · 0/3 vs refill",
        detail: "Zero-ms KV splicing skipped the ~52k re-prefill after trimming, yet lost 0/3 head-to-head runs against clean re-prefill.",
        tag: "Rejected · RoPE drift"
      },
      {
        title: "8× RL Runs",
        pill: "0/8 beat",
        gainFull: "REJECTED · 0/8 beat base",
        detail: "Eight offline RL runs (both shorter and longer thinking policies) failed to beat the base checkpoint on held-out Kaggle games.",
        tag: "Rejected · overfit"
      }
    ];
    rowE.forEach((n, i) => drawNode({
      ...n, theme: "terra", badge: "E · REJECTED", compact: true,
      x: 770 + i * 99, y: 430, w: 94, h: 42
    }));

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
  renderTimeChart("stacked");
  renderFullSolution();
  renderThink();
  renderKaggle();
  buildOverview();

  const initialMatch = location.hash.match(/^#slide-(\d+)$/);
  goTo(initialMatch ? parseInt(initialMatch[1], 10) - 1 : 0, false);
})();
