"use client";
import { useEffect, useRef } from "react";

/**
 * Christmas backdrop: three layers of snowy hills with fir trees fixed to the
 * bottom of the viewport (a snowman stands in the front row), plus Santa's
 * sleigh crossing the sky now and then.
 *
 * Parallax: layers shift sideways with the pointer and sink as the page
 * scrolls, each by its depth. The motion goes through two CSS variables
 * (--px, --sy) that are eased in a rAF loop. Nothing animates with reduced
 * motion; the scene then stays still and Santa is hidden (CSS).
 *
 * The geometry is generated from a fixed seed, so server and client render
 * the same markup.
 */

const W = 1600;
const H = 220;

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type LayerSpec = {
  key: "far" | "mid" | "near";
  seed: number;
  base: number; // hill baseline (y)
  amp: number; // hill waviness
  trees: number;
  height: [number, number];
  /** Sideways shift at full pointer deflection, and sink at full scroll (px). */
  shift: number;
  sink: number;
  caps: boolean;
};

const LAYERS: LayerSpec[] = [
  { key: "far", seed: 7, base: 150, amp: 14, trees: 34, height: [34, 58], shift: 8, sink: 6, caps: false },
  { key: "mid", seed: 21, base: 176, amp: 12, trees: 20, height: [58, 88], shift: 18, sink: 10, caps: true },
  { key: "near", seed: 42, base: 200, amp: 9, trees: 9, height: [92, 128], shift: 34, sink: 14, caps: true },
];

/** Gap in the front row where the snowman stands. */
const SNOWMAN_X = 980;

function hill(spec: LayerSpec) {
  const r = mulberry32(spec.seed);
  const p1 = r() * 6.28;
  const p2 = r() * 6.28;
  const y = (x: number) =>
    spec.base + Math.sin(x / 210 + p1) * spec.amp + Math.sin(x / 97 + p2) * spec.amp * 0.35;
  let d = `M0 ${H} L0 ${y(0).toFixed(1)}`;
  for (let x = 20; x <= W; x += 20) d += ` L${x} ${y(x).toFixed(1)}`;
  return { d: `${d} L${W} ${H}Z`, y };
}

function tree(x: number, ground: number, h: number, caps: boolean) {
  const w = h * 0.62;
  const trunkH = h * 0.12;
  const top = ground - h;
  const body: string[] = [];
  const snow: string[] = [];
  // Three stacked tiers, each wider and lower than the last.
  for (let i = 0; i < 3; i++) {
    const tTop = top + i * h * 0.24;
    const tBot = tTop + h * 0.42;
    const half = (w / 2) * (0.55 + i * 0.22);
    body.push(`M${x} ${tTop}L${x + half} ${tBot}L${x - half} ${tBot}Z`);
    if (caps) {
      // Snow resting on the upper part of each tier.
      const sy = tTop + h * 0.13;
      const sh = half * 0.31;
      snow.push(
        `M${x} ${tTop}L${x + sh} ${sy}Q${x + sh * 0.4} ${sy + 3} ${x} ${sy - 1}Q${x - sh * 0.4} ${sy + 3} ${x - sh} ${sy}Z`,
      );
    }
  }
  const trunk = `M${x - w * 0.07} ${ground - trunkH - 2}h${w * 0.14}v${trunkH + 6}h${-w * 0.14}Z`;
  return { body: body.join(""), snow: snow.join(""), trunk };
}

function buildLayer(spec: LayerSpec) {
  const r = mulberry32(spec.seed * 31);
  const { d, y } = hill(spec);
  const trees: ReturnType<typeof tree>[] = [];
  const step = W / spec.trees;
  for (let i = 0; i < spec.trees; i++) {
    const x = step * (i + 0.5) + (r() - 0.5) * step * 0.8;
    if (spec.key === "near" && Math.abs(x - SNOWMAN_X) < 110) continue;
    const h = spec.height[0] + r() * (spec.height[1] - spec.height[0]);
    trees.push(tree(x, y(x) + 4, h, spec.caps));
  }
  return { ...spec, hill: d, trees, ground: y };
}

const SCENE = LAYERS.map(buildLayer);

function Snowman({ x, ground }: { x: number; ground: number }) {
  const b = ground - 20;
  return (
    <g className="ws-snowman">
      {/* stick arms */}
      <path d={`M${x - 15} ${b - 40}l-26 -16m6 4l-6 -9M${x + 15} ${b - 40}l25 -18m-7 5l5 -9`} className="ws-stick" />
      <circle cx={x} cy={b} r={26} className="ws-ball" />
      <circle cx={x} cy={b - 38} r={19} className="ws-ball" />
      <circle cx={x} cy={b - 66} r={13} className="ws-ball" />
      {/* buttons */}
      <circle cx={x} cy={b - 44} r={2} className="ws-coal" />
      <circle cx={x} cy={b - 34} r={2} className="ws-coal" />
      <circle cx={x} cy={b - 6} r={2.2} className="ws-coal" />
      {/* face */}
      <circle cx={x - 4.5} cy={b - 69} r={1.7} className="ws-coal" />
      <circle cx={x + 4.5} cy={b - 69} r={1.7} className="ws-coal" />
      <path d={`M${x} ${b - 65}l13 3l-13 2z`} className="ws-carrot" />
      {/* scarf */}
      <path d={`M${x - 13} ${b - 56}q13 6 26 0v5q-13 6 -26 0z`} className="ws-scarf" />
      <path d={`M${x + 6} ${b - 52}l4 15l6 -1l-3 -15z`} className="ws-scarf" />
      {/* hat */}
      <path d={`M${x - 17} ${b - 77}h34v4h-34z`} className="ws-coal" />
      <path d={`M${x - 10} ${b - 77}v-17h20v17z`} className="ws-coal" />
      <path d={`M${x - 10} ${b - 82}h20v4h-20z`} className="ws-scarf" />
    </g>
  );
}

function Santa() {
  // Silhouette-ish sleigh pulled by two reindeer, drawn facing right.
  const deer = (dx: number, lead: boolean) => (
    <g transform={`translate(${dx} 0)`}>
      <path d="M0 30q2 -9 14 -9h12q6 0 7 6l-2 4q-2 3 -8 3h-17q-5 0 -6 -4z" className="ws-deer" />
      <path d="M3 34l-4 10M8 34l2 11M24 34l3 10M29 33l6 9" className="ws-deer-leg" />
      <path d="M30 24l6 -8q3 -3 6 -1l1 3l-3 2l-5 5z" className="ws-deer" />
      <path d="M38 15l-2 -7m2 7l4 -6m-4 6l-6 -4" className="ws-deer-leg" />
      {lead && <circle cx={44} cy={18} r={2.2} className="ws-nose" />}
    </g>
  );
  return (
    <svg viewBox="0 0 230 60" className="h-full w-full overflow-visible" aria-hidden>
      {/* reins */}
      <path d="M92 32Q120 26 140 30Q160 26 178 24" className="ws-rein" />
      {deer(130, false)}
      {deer(172, true)}
      {/* sack */}
      <path d="M14 32q-6 -16 6 -22q12 -2 14 10l2 12z" className="ws-sack" />
      {/* santa */}
      <path d="M40 34q0 -16 12 -18q12 2 12 18z" className="ws-coat" />
      <circle cx={53} cy={13} r={6} className="ws-face" />
      <path d="M46 12q6 -12 14 -4l6 4l-2 3l-4 -2z" className="ws-coat" />
      <circle cx={66} cy={14} r={2.2} className="ws-trim" />
      <path d="M48 16q5 8 10 0" className="ws-trim-fill" />
      {/* sleigh */}
      <path d="M8 30h80q8 0 10 -8l4 -2q-2 18 -16 20h-70q-8 0 -8 -10z" className="ws-sleigh" />
      <path d="M10 44h78q10 0 14 -8M22 40v4M76 40v4" className="ws-runner" />
    </svg>
  );
}

export function WinterScene() {
  const rootRef = useRef<HTMLDivElement>(null);

  // Once the footer scrolls into view, the scene rises with it so the trees
  // stand on the footer's snowdrift instead of being covered by the footer.
  // Layout, not motion: tracked exactly (no easing) and kept with reduced motion.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const footer = document.querySelector("footer");
      const top = footer ? footer.getBoundingClientRect().top : Infinity;
      root.style.setProperty("--lift", `${Math.max(0, Math.round(window.innerHeight - top))}px`);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    const ro = new ResizeObserver(schedule);
    ro.observe(document.body);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let px = 0;
    let sy = 0;
    let targetPx = 0;
    let targetSy = 0;
    let raf = 0;

    const tick = () => {
      px += (targetPx - px) * 0.08;
      sy += (targetSy - sy) * 0.12;
      root.style.setProperty("--px", px.toFixed(4));
      root.style.setProperty("--sy", sy.toFixed(4));
      raf = Math.abs(targetPx - px) + Math.abs(targetSy - sy) > 0.0005 ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return; // touch "pointer" jumps around; scroll drives it there
      targetPx = (e.clientX / window.innerWidth) * 2 - 1;
      kick();
    };
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      targetSy = max > 0 ? Math.min(1, window.scrollY / max) : 0;
      kick();
    };

    onScroll();
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div ref={rootRef} aria-hidden className="winter-scene pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="ws-santa">
        <div className="ws-santa-bob">
          <Santa />
        </div>
      </div>
      <div className="ws-ground">
        {SCENE.map((layer) => (
          <svg
            key={layer.key}
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="xMidYMax slice"
            className={`ws-layer ws-${layer.key}`}
            style={
              {
                "--shift": `${layer.shift}px`,
                "--sink": `${layer.sink}px`,
              } as React.CSSProperties
            }
          >
            {layer.trees.map((t, i) => (
              <g key={i}>
                <path d={t.trunk} className="ws-trunk" />
                <path d={t.body} className="ws-tree" />
                {t.snow && <path d={t.snow} className="ws-cap" />}
              </g>
            ))}
            {layer.key === "near" && <Snowman x={SNOWMAN_X} ground={layer.ground(SNOWMAN_X)} />}
            <path d={layer.hill} className="ws-hill" />
          </svg>
        ))}
      </div>
    </div>
  );
}
