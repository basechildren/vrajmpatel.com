/*
 * Architecture figure engine.
 *
 * A figure is a pure function of time. The server renders every diagram in its
 * finished state, so the no-JS, print and reduced-motion views are the final
 * frame. This script only animates that markup: render(t) derives every style
 * from t alone, which makes playback seekable and pausable without drift.
 *
 * Markup contract (inside one [data-figure] root):
 *   svg[data-figure-stage]            one or more stages; the visible one plays
 *   [data-fig="id"]                   a node or chip that lights up
 *   path[data-from][data-to]          an edge; data-loop="n" marks a feedback edge
 *                                     played after the main flow, in order n
 *   [data-edge-label="from>to"]       a label that appears when its edge lands
 *   [data-figure-caption] > [data-at] narration lines keyed by node id ("end" last)
 *   button[data-figure-control]       Pause / Play / Replay
 */

// Timing (ms). Edge duration follows length so every packet moves at one steady speed.
const SPEED = 0.13; // px per ms
const EDGE_MIN = 800;
const EDGE_MAX = 1500;
const HANDOFF = 340; // a node is visibly lit before its outgoing edges start
const LIGHT = 620; // node fade from dim to full
const GLOW_IN = 380;
const GLOW_HOLD = 800;
const GLOW_OUT = 800;
const LOOP_GAP = 700;
const ARROW_IN = 280;
const DIM = 0.32;
const SVG_NS = "http://www.w3.org/2000/svg";

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const easeOut = (p: number) => 1 - Math.pow(1 - p, 3);
// Smooth start and stop without the cubic's harsh middle acceleration.
const easeInOut = (p: number) => 0.5 - Math.cos(Math.PI * p) / 2;

interface Edge {
  path: SVGPathElement;
  from: string;
  to: string;
  start: number;
  end: number;
  length: number;
  labels: SVGElement[];
  maskPath: SVGPathElement | null;
  mask: SVGMaskElement | null;
  packet: SVGCircleElement | null;
  arrow: SVGPathElement | null;
  /** Points sampled along the path once, so frames never measure geometry. */
  samples: Float32Array | null;
}

interface Stage {
  svg: SVGSVGElement;
  lit: Map<string, number>;
  /** Extra glow moments, e.g. when a feedback loop lands on a node. */
  pulses: Map<string, number[]>;
  nodes: Map<string, SVGElement[]>;
  edges: Edge[];
  total: number;
  prepared: boolean;
}

const edgeDuration = (length: number) => Math.min(EDGE_MAX, Math.max(EDGE_MIN, length / SPEED));

function buildStage(svg: SVGSVGElement): Stage {
  const nodes = new Map<string, SVGElement[]>();
  svg.querySelectorAll<SVGElement>("[data-fig]").forEach((el) => {
    const id = el.dataset.fig!;
    nodes.set(id, [...(nodes.get(id) ?? []), el]);
  });

  const all = [...svg.querySelectorAll<SVGPathElement>("path[data-from][data-to]")];
  const lengths = new Map(all.map((p) => [p, p.getTotalLength()]));
  const main = all.filter((p) => !p.dataset.loop);
  const loops = all
    .filter((p) => p.dataset.loop)
    .sort((a, b) => Number(a.dataset.loop) - Number(b.dataset.loop));

  const incoming = new Map<string, SVGPathElement[]>();
  main.forEach((p) => incoming.set(p.dataset.to!, [...(incoming.get(p.dataset.to!) ?? []), p]));
  const inLoop = new Set(loops.flatMap((p) => [p.dataset.from!, p.dataset.to!]));
  const lit = new Map<string, number>();
  let stagger = 0;
  nodes.forEach((_, id) => {
    if (!incoming.has(id) && !inLoop.has(id)) lit.set(id, stagger++ * 160);
  });

  // An edge leaves once its source is lit; a node lights when its last incoming edge lands.
  const edgeTimes = new Map<SVGPathElement, [number, number]>();
  for (let pass = 0; pass < nodes.size + 1; pass++) {
    main.forEach((p) => {
      const from = lit.get(p.dataset.from!);
      if (from === undefined || edgeTimes.has(p)) return;
      const start = from + HANDOFF;
      edgeTimes.set(p, [start, start + edgeDuration(lengths.get(p)!)]);
    });
    incoming.forEach((paths, id) => {
      if (lit.has(id) || !paths.every((p) => edgeTimes.has(p))) return;
      lit.set(id, Math.max(...paths.map((p) => edgeTimes.get(p)![1])));
    });
  }

  const pulses = new Map<string, number[]>();
  let cursor = Math.max(0, ...lit.values(), ...[...edgeTimes.values()].map(([, end]) => end)) + LIGHT;
  loops.forEach((p) => {
    let start = cursor + LOOP_GAP;
    const from = p.dataset.from!;
    const to = p.dataset.to!;
    if (!lit.has(from)) {
      lit.set(from, start);
      start += HANDOFF + LIGHT * 0.5;
    }
    const end = start + edgeDuration(lengths.get(p)!) * 1.15;
    edgeTimes.set(p, [start, end]);
    if (!lit.has(to)) lit.set(to, end);
    else pulses.set(to, [...(pulses.get(to) ?? []), end]);
    cursor = end;
  });
  nodes.forEach((_, id) => {
    if (!lit.has(id)) lit.set(id, cursor);
  });

  const edges: Edge[] = all.map((path) => {
    const [start, end] = edgeTimes.get(path)!;
    const key = `${path.dataset.from}>${path.dataset.to}`;
    return {
      path,
      from: path.dataset.from!,
      to: path.dataset.to!,
      start,
      end,
      length: lengths.get(path)!,
      labels: [...svg.querySelectorAll<SVGElement>(`[data-edge-label="${key}"]`)],
      maskPath: null,
      mask: null,
      packet: null,
      arrow: null,
      samples: null,
    };
  });

  const lastGlow = Math.max(...lit.values(), ...[...pulses.values()].flat());
  const total = Math.max(cursor, ...edges.map((e) => e.end + ARROW_IN), lastGlow + GLOW_IN + GLOW_HOLD + GLOW_OUT);
  return { svg, lit, pulses, nodes, edges, total, prepared: false };
}

let maskId = 0;

/**
 * Build the animation-only helpers: a mask that reveals each edge along its length (so solid
 * and dashed lines draw the same way), a travelling packet, and a separate arrowhead that can
 * fade in instead of popping. All are removed again by clear().
 */
function prepare(stage: Stage) {
  if (stage.prepared) return;
  stage.prepared = true;
  const svg = stage.svg;
  let defs = svg.querySelector("defs");
  if (!defs) defs = svg.insertBefore(document.createElementNS(SVG_NS, "defs"), svg.firstChild);

  stage.edges.forEach((edge) => {
    // Sample geometry before anything changes the path's length units.
    const count = Math.max(24, Math.ceil(edge.length / 3));
    const samples = new Float32Array((count + 1) * 2);
    for (let i = 0; i <= count; i++) {
      const pt = edge.path.getPointAtLength((edge.length * i) / count);
      samples[i * 2] = pt.x;
      samples[i * 2 + 1] = pt.y;
    }
    edge.samples = samples;
    const n = count;
    const tip = { x: samples[n * 2], y: samples[n * 2 + 1] };
    const back = { x: samples[(n - 1) * 2], y: samples[(n - 1) * 2 + 1] };

    if (edge.path.classList.contains("arch-edge--async")) {
      // Dashed lines can't use their own dash offset to draw in, so reveal them through a
      // mask clipped tightly to the edge (a small region keeps the per-frame cost low).
      const bb = edge.path.getBBox();
      const id = `fig-mask-${++maskId}`;
      const mask = document.createElementNS(SVG_NS, "mask");
      mask.setAttribute("id", id);
      mask.setAttribute("maskUnits", "userSpaceOnUse");
      mask.setAttribute("x", String(bb.x - 8));
      mask.setAttribute("y", String(bb.y - 8));
      mask.setAttribute("width", String(bb.width + 16));
      mask.setAttribute("height", String(bb.height + 16));
      const reveal = document.createElementNS(SVG_NS, "path");
      reveal.setAttribute("d", edge.path.getAttribute("d")!);
      reveal.setAttribute("pathLength", "1");
      reveal.setAttribute("fill", "none");
      reveal.setAttribute("stroke", "#fff");
      reveal.setAttribute("stroke-width", "6");
      reveal.setAttribute("stroke-dasharray", "1 2");
      reveal.style.strokeDashoffset = "1";
      mask.appendChild(reveal);
      defs!.appendChild(mask);
      edge.mask = mask;
      edge.maskPath = reveal;
      edge.path.setAttribute("mask", `url(#${id})`);
    } else {
      // Solid lines draw in with their own dash offset: no mask, nearly free.
      edge.path.setAttribute("pathLength", "1");
      edge.path.style.strokeDasharray = "1 2";
      edge.path.style.strokeDashoffset = "1";
      edge.maskPath = edge.path;
    }
    edge.path.style.markerEnd = "none";

    // Arrowhead drawn at the end point, oriented along the final tangent.
    const angle = (Math.atan2(tip.y - back.y, tip.x - back.x) * 180) / Math.PI;
    const arrow = document.createElementNS(SVG_NS, "path");
    // Match the static marker exactly (8-unit box, ref 7,4, 6 units wide in stroke widths),
    // so swapping back to the marker at the end is invisible.
    const k = (6 / 8) * (parseFloat(getComputedStyle(edge.path).strokeWidth) || 1.6);
    const pt = (x: number, y: number) => `${((x - 7) * k).toFixed(2)} ${((y - 4) * k).toFixed(2)}`;
    arrow.setAttribute("d", `M ${pt(0, 0)} L ${pt(8, 4)} L ${pt(0, 8)} Z`);
    arrow.setAttribute("class", "fig-arrow");
    arrow.setAttribute("aria-hidden", "true");
    arrow.setAttribute("transform", `translate(${tip.x.toFixed(2)} ${tip.y.toFixed(2)}) rotate(${angle.toFixed(1)})`);
    arrow.style.opacity = "0";
    svg.appendChild(arrow);
    edge.arrow = arrow;

    const packet = document.createElementNS(SVG_NS, "circle");
    packet.setAttribute("r", "3.6");
    packet.setAttribute("cx", "0");
    packet.setAttribute("cy", "0");
    packet.setAttribute("class", "fig-packet");
    packet.setAttribute("aria-hidden", "true");
    packet.style.opacity = "0";
    svg.appendChild(packet);
    edge.packet = packet;
  });
}

/** Write a style only when it changes, so idle elements cost nothing per frame. */
function set(el: SVGElement, prop: string, value: string) {
  const cache = ((el as SVGElement & { __fig?: Record<string, string> }).__fig ??= {});
  if (cache[prop] === value) return;
  cache[prop] = value;
  el.style.setProperty(prop, value);
}

function glowAt(t: number, at: number) {
  if (t < at) return 0;
  const rise = easeOut(seg(t, at, at + GLOW_IN));
  const fall = 1 - easeInOut(seg(t, at + GLOW_IN + GLOW_HOLD, at + GLOW_IN + GLOW_HOLD + GLOW_OUT));
  return Math.min(rise, fall);
}

function render(stage: Stage, t: number) {
  stage.nodes.forEach((els, id) => {
    const at = stage.lit.get(id) ?? 0;
    const p = easeOut(seg(t, at - 60, at + LIGHT));
    const glow = Math.max(glowAt(t, at), ...(stage.pulses.get(id) ?? []).map((pt) => glowAt(t, pt)));
    const opacity = (DIM + (1 - DIM) * p).toFixed(3);
    const hl = glow.toFixed(3);
    els.forEach((el) => {
      set(el, "opacity", opacity);
      set(el, "--fig-glow", hl);
    });
  });

  stage.edges.forEach((edge) => {
    const raw = seg(t, edge.start, edge.end);
    const p = easeInOut(raw);
    if (edge.maskPath) set(edge.maskPath, "stroke-dashoffset", (1 - p).toFixed(4));
    if (edge.arrow) set(edge.arrow, "opacity", easeOut(seg(t, edge.end - 40, edge.end + ARROW_IN)).toFixed(3));
    edge.labels.forEach((label) => set(label, "opacity", easeOut(seg(t, edge.end - 80, edge.end + 320)).toFixed(3)));
    if (edge.packet) {
      // Fade in as it leaves, fade out as it arrives: no pop at either end.
      const fade = Math.min(seg(raw, 0, 0.12), 1 - seg(raw, 0.82, 1));
      set(edge.packet, "opacity", raw > 0 && raw < 1 ? fade.toFixed(3) : "0");
      if (raw > 0 && raw < 1 && edge.samples) {
        const n = edge.samples.length / 2 - 1;
        const f = p * n;
        const i = Math.min(n - 1, Math.floor(f));
        const k = f - i;
        const x = edge.samples[i * 2] + (edge.samples[i * 2 + 2] - edge.samples[i * 2]) * k;
        const y = edge.samples[i * 2 + 1] + (edge.samples[i * 2 + 3] - edge.samples[i * 2 + 1]) * k;
        set(edge.packet, "transform", `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`);
      }
    }
  });
}

/** Remove every helper and inline style: back to the server-rendered final frame. */
function clear(stage: Stage) {
  stage.nodes.forEach((els) =>
    els.forEach((el) => {
      el.style.removeProperty("opacity");
      el.style.removeProperty("--fig-glow");
      delete (el as SVGElement & { __fig?: unknown }).__fig;
    }),
  );
  stage.edges.forEach((edge) => {
    edge.path.removeAttribute("mask");
    edge.path.removeAttribute("pathLength");
    edge.path.style.removeProperty("marker-end");
    edge.path.style.removeProperty("stroke-dasharray");
    edge.path.style.removeProperty("stroke-dashoffset");
    delete (edge.path as SVGElement & { __fig?: unknown }).__fig;
    edge.labels.forEach((label) => {
      label.style.removeProperty("opacity");
      delete (label as SVGElement & { __fig?: unknown }).__fig;
    });
    edge.mask?.remove();
    edge.packet?.remove();
    edge.arrow?.remove();
    edge.mask = edge.maskPath = edge.packet = edge.arrow = null;
    edge.samples = null;
  });
  stage.prepared = false;
}

function mount(root: HTMLElement) {
  const svgs = [...root.querySelectorAll<SVGSVGElement>("svg[data-figure-stage]")];
  const button = root.querySelector<HTMLButtonElement>("[data-figure-control]");
  const lines = [...root.querySelectorAll<HTMLElement>("[data-figure-caption] [data-at]")];
  if (!svgs.length || !button) return;

  const stages = new Map<SVGSVGElement, Stage>();
  const stageFor = (svg: SVGSVGElement) => {
    let stage = stages.get(svg);
    if (!stage) stages.set(svg, (stage = buildStage(svg)));
    return stage;
  };
  const visible = () => svgs.find((svg) => svg.getBoundingClientRect().width > 0) ?? svgs[0];

  let stage = stageFor(visible());
  let t = 0;
  let state: "idle" | "playing" | "paused" | "done" = "idle";
  let raf = 0;
  let last = 0;
  let userPaused = false;

  const caption = (time: number) => {
    let current = "end";
    if (Number.isFinite(time)) {
      let best = -1;
      stage.lit.forEach((at, id) => {
        if (at <= time && at >= best && lines.some((l) => l.dataset.at === id)) {
          best = at;
          current = id;
        }
      });
      if (best < 0) current = lines[0]?.dataset.at ?? "end";
    }
    lines.forEach((line) => {
      const on = line.dataset.at === current;
      line.classList.toggle("is-current", on);
      line.setAttribute("aria-hidden", String(!on));
    });
  };

  const sync = () => {
    const icon = state === "playing" ? "pause" : state === "done" ? "replay" : "play";
    const label = { pause: "Pause the animation", play: "Play the animation", replay: "Replay the animation" }[icon];
    button.setAttribute("aria-label", label);
    button.dataset.state = icon;
    root.dataset.figureState = state;
  };

  const finish = () => {
    cancelAnimationFrame(raf);
    stages.forEach(clear);
    state = "done";
    caption(Infinity);
    sync();
  };

  const frame = (ts: number) => {
    if (state !== "playing") return;
    if (last) t += Math.min(ts - last, 100);
    last = ts;
    if (t >= stage.total) return finish();
    render(stage, t);
    caption(t);
    raf = requestAnimationFrame(frame);
  };

  const play = (from?: number) => {
    const next = visible();
    if (next !== stage.svg) {
      clear(stage);
      stage = stageFor(next);
    }
    if (from !== undefined) t = from;
    prepare(stage);
    state = "playing";
    last = 0;
    sync();
    raf = requestAnimationFrame(frame);
  };

  const pause = () => {
    if (state !== "playing") return;
    cancelAnimationFrame(raf);
    state = "paused";
    sync();
  };

  button.hidden = false;
  button.addEventListener("click", () => {
    if (state === "playing") {
      userPaused = true;
      pause();
    } else if (state === "paused") {
      userPaused = false;
      play();
    } else {
      userPaused = false;
      play(0);
    }
  });

  // Exposed for screenshot tests: jump to any moment.
  (root as HTMLElement & { __figure?: unknown }).__figure = {
    seek(ms: number) {
      cancelAnimationFrame(raf);
      prepare(stage);
      t = Math.max(0, Math.min(ms, stage.total));
      state = "paused";
      render(stage, t);
      caption(t);
      sync();
    },
    get total() {
      return stage.total;
    },
    finish,
  };

  // Keyboard users and readers always get the complete diagram.
  root.addEventListener("focusin", (event) => {
    if (event.target !== button && state !== "done") finish();
  });
  window.addEventListener("beforeprint", () => {
    if (state !== "done") finish();
  });
  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches && state !== "done") finish();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });

  state = "done";
  caption(Infinity);
  sync();
  if (reducedMotion.matches || !("IntersectionObserver" in window)) return;

  // Show the opening frame before the figure scrolls in, so the first view is not a jump.
  state = "idle";
  prepare(stage);
  render(stage, 0);
  caption(0);
  sync();

  new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        // 30% of the figure, or half the screen for figures taller than the viewport.
        const enough =
          entry.intersectionRatio >= 0.3 || entry.intersectionRect.height >= window.innerHeight * 0.5;
        if (entry.isIntersecting && enough) {
          if (state === "idle") play(0);
          else if (state === "paused" && !userPaused) play();
        } else if (!entry.isIntersecting && state === "playing") {
          pause();
        }
      });
    },
    { threshold: [0, 0.1, 0.2, 0.3, 0.5] },
  ).observe(root);
}

/** Hovering or focusing a step highlights its node in every stage. */
function linkSteps(root: HTMLElement) {
  const section = root.closest("[data-system-path]");
  if (!section) return;
  section.querySelectorAll<HTMLElement>("[data-step]").forEach((step) => {
    const nodes = () => root.querySelectorAll(`[data-architecture-node="${step.dataset.step}"]`);
    const on = () => nodes().forEach((n) => n.classList.add("is-linked"));
    const off = () => nodes().forEach((n) => n.classList.remove("is-linked"));
    step.addEventListener("mouseenter", on);
    step.addEventListener("mouseleave", off);
    step.addEventListener("focusin", on);
    step.addEventListener("focusout", off);
  });
}

document.querySelectorAll<HTMLElement>("[data-figure]").forEach((root) => {
  mount(root);
  linkSteps(root);
});

export {};
