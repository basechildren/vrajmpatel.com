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

const EDGE = 460;
const HOP = 140;
const LIGHT = 260;
const PULSE = 720;
const LOOP_GAP = 320;
const LOOP_EDGE = 620;
const DIM = 0.3;

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const easeOut = (p: number) => 1 - Math.pow(1 - p, 3);
const easeInOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

interface Edge {
  path: SVGPathElement;
  from: string;
  to: string;
  start: number;
  end: number;
  dashed: boolean;
  labels: SVGElement[];
  packet: SVGCircleElement | null;
  length: number;
}

interface Stage {
  svg: SVGSVGElement;
  lit: Map<string, number>;
  nodes: Map<string, SVGElement[]>;
  edges: Edge[];
  total: number;
}

function buildStage(svg: SVGSVGElement): Stage {
  const nodes = new Map<string, SVGElement[]>();
  svg.querySelectorAll<SVGElement>("[data-fig]").forEach((el) => {
    const id = el.dataset.fig!;
    nodes.set(id, [...(nodes.get(id) ?? []), el]);
  });

  const all = [...svg.querySelectorAll<SVGPathElement>("path[data-from][data-to]")];
  all.forEach((p) => {
    if (!p.classList.contains("arch-edge--async")) p.setAttribute("pathLength", "1");
  });
  const main = all.filter((p) => !p.dataset.loop);
  const loops = all
    .filter((p) => p.dataset.loop)
    .sort((a, b) => Number(a.dataset.loop) - Number(b.dataset.loop));

  // Sources: nodes with no incoming main edge light first, in document order.
  const incoming = new Map<string, SVGPathElement[]>();
  main.forEach((p) => incoming.set(p.dataset.to!, [...(incoming.get(p.dataset.to!) ?? []), p]));
  const inLoop = new Set(loops.flatMap((p) => [p.dataset.from!, p.dataset.to!]));
  const lit = new Map<string, number>();
  let stagger = 0;
  nodes.forEach((_, id) => {
    if (!incoming.has(id) && !inLoop.has(id)) lit.set(id, stagger++ * 80);
  });

  // Relax: an edge starts once its source is lit; a node lights after its last incoming edge lands.
  const edgeTimes = new Map<SVGPathElement, [number, number]>();
  for (let pass = 0; pass < nodes.size + 1; pass++) {
    main.forEach((p) => {
      const from = lit.get(p.dataset.from!);
      if (from === undefined || edgeTimes.has(p)) return;
      const start = from + LIGHT * 0.6 + HOP * 0.4;
      edgeTimes.set(p, [start, start + EDGE]);
    });
    incoming.forEach((paths, id) => {
      if (lit.has(id) || !paths.every((p) => edgeTimes.has(p))) return;
      lit.set(id, Math.max(...paths.map((p) => edgeTimes.get(p)![1])));
    });
  }

  let cursor = Math.max(0, ...lit.values()) + LIGHT;
  loops.forEach((p) => {
    let start = cursor + LOOP_GAP;
    const from = p.dataset.from!;
    const to = p.dataset.to!;
    // A node that only takes part in the feedback loop appears when the loop reaches it.
    if (!lit.has(from)) {
      lit.set(from, start);
      start += LIGHT;
    }
    edgeTimes.set(p, [start, start + LOOP_EDGE]);
    if (!lit.has(to)) lit.set(to, start + LOOP_EDGE);
    cursor = start + LOOP_EDGE;
  });
  // Anything unreachable still ends lit.
  nodes.forEach((_, id) => {
    if (!lit.has(id)) lit.set(id, cursor);
  });

  const edges: Edge[] = all
    .filter((p) => edgeTimes.has(p))
    .map((path) => {
      const [start, end] = edgeTimes.get(path)!;
      const key = `${path.dataset.from}>${path.dataset.to}`;
      return {
        path,
        from: path.dataset.from!,
        to: path.dataset.to!,
        start,
        end,
        dashed: path.classList.contains("arch-edge--async"),
        labels: [...svg.querySelectorAll<SVGElement>(`[data-edge-label="${key}"]`)],
        packet: null,
        length: 0,
      };
    });

  const total = Math.max(cursor, ...edges.map((e) => e.end), ...lit.values()) + PULSE;
  return { svg, lit, nodes, edges, total };
}

function ensurePackets(stage: Stage) {
  stage.edges.forEach((edge) => {
    if (edge.packet) return;
    edge.length = edge.path.getTotalLength();
    const packet = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    packet.setAttribute("r", "3.6");
    packet.setAttribute("class", "fig-packet");
    packet.setAttribute("aria-hidden", "true");
    packet.style.opacity = "0";
    stage.svg.appendChild(packet);
    edge.packet = packet;
  });
}

function render(stage: Stage, t: number) {
  stage.nodes.forEach((els, id) => {
    const at = stage.lit.get(id) ?? 0;
    const p = easeOut(seg(t, at, at + LIGHT));
    const active = t >= at && t < at + PULSE;
    els.forEach((el) => {
      el.style.opacity = (DIM + (1 - DIM) * p).toFixed(3);
      el.classList.toggle("is-active", active);
    });
  });
  // Feedback edges re-pulse their target when they land.
  stage.edges.forEach((edge) => {
    if (!edge.path.dataset.loop) return;
    if (t >= edge.end && t < edge.end + PULSE) {
      stage.nodes.get(edge.to)?.forEach((el) => el.classList.add("is-active"));
    }
  });

  stage.edges.forEach((edge) => {
    const raw = seg(t, edge.start, edge.end);
    const p = easeInOut(raw);
    const path = edge.path;
    if (edge.dashed) {
      path.style.opacity = raw <= 0 ? "0" : (0.25 + 0.75 * p).toFixed(3);
    } else {
      path.style.visibility = raw <= 0 ? "hidden" : "";
      path.style.strokeDasharray = "1 1";
      path.style.strokeDashoffset = String(1 - p);
    }
    path.style.markerEnd = raw >= 1 ? "" : "none";
    edge.labels.forEach((label) => {
      label.style.opacity = easeOut(seg(t, edge.end - 120, edge.end + 200)).toFixed(3);
    });
    if (edge.packet) {
      const moving = raw > 0 && raw < 1;
      edge.packet.style.opacity = moving ? "1" : "0";
      if (moving) {
        const point = path.getPointAtLength(p * edge.length);
        edge.packet.setAttribute("cx", point.x.toFixed(1));
        edge.packet.setAttribute("cy", point.y.toFixed(1));
      }
    }
  });
}

/** Restore the server-rendered final frame. */
function clear(stage: Stage) {
  stage.nodes.forEach((els) =>
    els.forEach((el) => {
      el.style.opacity = "";
      el.classList.remove("is-active");
    }),
  );
  stage.edges.forEach((edge) => {
    const s = edge.path.style;
    s.opacity = s.visibility = s.strokeDasharray = s.strokeDashoffset = s.markerEnd = "";
    edge.labels.forEach((label) => (label.style.opacity = ""));
    edge.packet?.remove();
    edge.packet = null;
  });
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
    ensurePackets(stage);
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
      ensurePackets(stage);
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
  render(stage, 0);
  caption(0);
  sync();

  new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && entry.intersectionRatio >= 0.3) {
          if (state === "idle") play(0);
          else if (state === "paused" && !userPaused) play();
        } else if (!entry.isIntersecting && state === "playing") {
          pause();
        }
      });
    },
    { threshold: [0, 0.3] },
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
