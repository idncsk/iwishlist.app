"use client";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { snowEnabled, subscribeSnow } from "@/components/theme";

/**
 * Snowy background for the Christmas theme. A fixed canvas behind the page
 * content with three depth layers. Wind drifts slowly over time and reacts to
 * pointer movement and scrolling, so the snow feels alive without being busy.
 *
 * Cheap by design: one canvas, plain circles, capped flake count and device
 * pixel ratio, paused in background tabs, disabled for reduced motion and when
 * the visitor switches snow off.
 */

type Flake = { x: number; y: number; r: number; depth: number; speed: number; phase: number; sway: number; alpha: number };

const LAYERS = [
  { depth: 0.35, size: [0.6, 1.3], speed: [12, 22], alpha: [0.35, 0.55] }, // far
  { depth: 0.65, size: [1.2, 2.2], speed: [22, 38], alpha: [0.55, 0.8] }, // mid
  { depth: 1.0, size: [2.0, 3.4], speed: [38, 60], alpha: [0.75, 0.95] }, // near
] as const;

const rand = (a: number, b: number) => a + Math.random() * (b - a);

const motionQuery = () => window.matchMedia("(prefers-reduced-motion: reduce)");
const subscribeMotion = (cb: () => void) => {
  const m = motionQuery();
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

export function Snowfall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const enabled = useSyncExternalStore(subscribeSnow, snowEnabled, () => false);
  const reduced = useSyncExternalStore(subscribeMotion, () => motionQuery().matches, () => true);
  const active = enabled && !reduced;

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let w = 0;
    let h = 0;
    let flakes: Flake[] = [];
    let raf = 0;
    let last = performance.now();
    let t = 0;
    // Wind: slow base drift + gusts from pointer/scroll that decay.
    let gust = 0;
    let lift = 0;
    let lastPointerX: number | null = null;
    let lastScrollY = window.scrollY;

    const isDark = () => document.documentElement.classList.contains("dark");

    function spawn(layer: (typeof LAYERS)[number], anywhere: boolean): Flake {
      return {
        x: Math.random() * w,
        y: anywhere ? Math.random() * h : -10,
        r: rand(layer.size[0], layer.size[1]),
        depth: layer.depth,
        speed: rand(layer.speed[0], layer.speed[1]),
        phase: Math.random() * Math.PI * 2,
        sway: rand(0.4, 1.2),
        alpha: rand(layer.alpha[0], layer.alpha[1]),
      };
    }

    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas!.width = Math.round(w * dpr);
      canvas!.height = Math.round(h * dpr);
      canvas!.style.width = `${w}px`;
      canvas!.style.height = `${h}px`;
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      // ~1 flake per 7,000 px², capped: light on phones, generous on desktops.
      const total = Math.min(260, Math.max(50, Math.round((w * h) / 7000)));
      const perLayer = [0.45, 0.35, 0.2].map((f) => Math.round(total * f));
      flakes = LAYERS.flatMap((layer, i) => Array.from({ length: perLayer[i] }, () => spawn(layer, true)));
    }

    function frame(now: number) {
      const dt = Math.min(0.05, (now - last) / 1000); // clamp after tab switches
      last = now;
      t += dt;

      const baseWind = Math.sin(t * 0.13) * 14 + Math.sin(t * 0.047 + 1.3) * 10;
      gust *= Math.pow(0.35, dt);
      lift *= Math.pow(0.2, dt);

      ctx!.clearRect(0, 0, w, h);
      ctx!.fillStyle = isDark() ? "#ffffff" : "#c7d4e4";

      for (const f of flakes) {
        const wind = (baseWind + gust) * f.depth;
        f.phase += dt * f.sway;
        f.x += (wind + Math.sin(f.phase) * 10 * f.depth) * dt;
        f.y += (f.speed - lift * f.depth) * dt;

        if (f.y > h + 10) {
          f.y = -10;
          f.x = Math.random() * w;
        } else if (f.y < -20) f.y = h + 5;
        if (f.x > w + 10) f.x = -10;
        else if (f.x < -10) f.x = w + 10;

        ctx!.globalAlpha = f.alpha;
        ctx!.beginPath();
        ctx!.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx!.fill();
      }
      ctx!.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    }

    const onPointer = (e: PointerEvent) => {
      if (lastPointerX !== null) gust = Math.max(-90, Math.min(90, gust + (e.clientX - lastPointerX) * 0.6));
      lastPointerX = e.clientX;
    };
    const onScroll = () => {
      const dy = window.scrollY - lastScrollY;
      lastScrollY = window.scrollY;
      lift = Math.max(-80, Math.min(80, lift + dy * 0.8)); // scrolling down: flakes float up a bit
    };
    const onVisibility = () => {
      if (document.hidden) cancelAnimationFrame(raf);
      else {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      }
    };

    resize();
    raf = requestAnimationFrame(frame);
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [active]);

  if (!active) return null;
  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 z-0" />;
}
