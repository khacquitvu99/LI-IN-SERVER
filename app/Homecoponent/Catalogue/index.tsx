"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";

type Group =
  | "Rings"
  | "Chains"
  | "Bracelets"
  | "Earrings"
  | "Watches"
  | "Others";

interface ImageItem {
  src: string;
  category: string;
  title: string;
  group: Group;
}

const FILTERS = [
  "All",
  "Rings",
  "Chains",
  "Bracelets",
  "Earrings",
  "Watches",
  "Others",
] as const;
type Filter = (typeof FILTERS)[number];

const images: ImageItem[] = [
  // id=1
  {
    src: "/chain1.png",
    category: "CHAINS",
    title: "Iced-Out Cuban Chain",
    group: "Chains",
  },
   // id=2
  {
    src: "/penda.png",
    category: "Others",
    title: "Diamond Set Iced Chain & Pendant",
    group: "Others",
  },
   // id=3
  {
    src: "DSC3867.JPG",
    category: "Rings",
    title: "Custom-Crafted Ring",
    group: "Rings",
  },
   // id=4
  {
    src: "/earring2.jpg",
    category: "Earrings",
    title: "Pearl Earrings",
    group: "Earrings",
  },
   // id=5
  {
    src: "/Grills.png",
    category: "Grills",
    title: "Grills Jewelry Collection",
    group: "Others",
  },
   // id=6
  {
    src: "/pendant1.png",
    category: "Pendant",
    title: "Pendant with Gemstone Inlay",
    group: "Others",
  },
   // id=7
  {
    src: "/glass1.png",
    category: "Glasses",
    title: "Glasses Collection",
    group: "Others",
  },
   // id=8
  {
    src: "/watch1.png",
    category: "Watches",
    title: "Watches Diamond",
    group: "Watches",
  },
   // id=9
  {
    src: "/catier+bacalet.png",
    category: "Accessories",
    title: "Premium Gold-Plated Brooch",
    group: "Others",
  },
   // id=10
  {
    src: "/ring3.png",
    category: "Men's Rings",
    title: "Feng Shui Gemstone Men's Ring",
    group: "Rings",
  },
   // id=11
  {
    src: "/watch2.png",
    category: "Watches",
    title: "Diamond-Set Watch",
    group: "Watches",
  },
   // id=12
  {
    src: "/chain2.png",
    category: "Gifts",
    title: "Jewelry Gift Set",
    group: "Others",
  },
];

/* ---- Smoothness settings for the 3D effect (tweak here) ---- */
const TILT_X = 12; // max tilt on the X axis (deg)
const TILT_Y = 14; // max tilt on the Y axis (deg)
const PARALLAX = 12; // image parallax shift (px)
const EASE = 0.1; // 0.05 = very smooth/slow, 0.2 = fast/tight follow

const IDLE_VARS = {
  "--rx": "0deg",
  "--ry": "0deg",
  "--mx": "50%",
  "--my": "50%",
  "--tx": "0px",
  "--ty": "0px",
} as CSSProperties;

interface Pose {
  rx: number;
  ry: number;
  mx: number;
  my: number;
  tx: number;
  ty: number;
}
const REST: Pose = { rx: 0, ry: 0, mx: 50, my: 50, tx: 0, ty: 0 };

/* ------------------------------------------------------------------ */
/*  3D CARD: smooth tilt (per-frame lerp) + glare + image parallax      */
/* ------------------------------------------------------------------ */
function TiltCard({ item, index }: { item: ImageItem; index: number }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const tiltRef = useRef<HTMLDivElement>(null);
  const raf = useRef<number | null>(null);
  const target = useRef<Pose>({ ...REST }); // where the pointer wants to go
  const current = useRef<Pose>({ ...REST }); // what is currently displayed
  const [shown, setShown] = useState(false);

  // Reveal on scroll
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(
    () => () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
    },
    [],
  );

  // Loop: every frame, move "current" a little closer to "target"
  const tick = () => {
    const tilt = tiltRef.current;
    if (!tilt) {
      raf.current = null;
      return;
    }
    const t = target.current;
    const c = current.current;
    let moving = false;

    (Object.keys(t) as (keyof Pose)[]).forEach((k) => {
      const d = t[k] - c[k];
      if (Math.abs(d) > 0.01) {
        c[k] += d * EASE;
        moving = true;
      } else {
        c[k] = t[k];
      }
    });

    tilt.style.setProperty("--rx", `${c.rx.toFixed(3)}deg`);
    tilt.style.setProperty("--ry", `${c.ry.toFixed(3)}deg`);
    tilt.style.setProperty("--mx", `${c.mx.toFixed(2)}%`);
    tilt.style.setProperty("--my", `${c.my.toFixed(2)}%`);
    tilt.style.setProperty("--tx", `${c.tx.toFixed(2)}px`);
    tilt.style.setProperty("--ty", `${c.ty.toFixed(2)}px`);

    raf.current = moving ? requestAnimationFrame(tick) : null;
  };

  const start = () => {
    if (raf.current === null) raf.current = requestAnimationFrame(tick);
  };

  const getPos = (e: ReactPointerEvent<HTMLDivElement>) => {
    const wrap = wrapRef.current;
    if (!wrap) return null;
    const r = wrap.getBoundingClientRect();
    return {
      px: (e.clientX - r.left) / r.width,
      py: (e.clientY - r.top) / r.height,
    };
  };

  const canTilt = (e: ReactPointerEvent<HTMLDivElement>) =>
    e.pointerType === "mouse" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // On enter: place the glare right at the pointer (no flying in from the center);
  // the tilt itself eases in from 0 through the lerp loop.
  const onEnter = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!canTilt(e)) return;
    const p = getPos(e);
    if (!p) return;
    target.current.mx = current.current.mx = p.px * 100;
    target.current.my = current.current.my = p.py * 100;
  };

  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!canTilt(e)) return;
    const p = getPos(e);
    if (!p) return;
    const t = target.current;
    t.rx = (0.5 - p.py) * 2 * TILT_X;
    t.ry = (p.px - 0.5) * 2 * TILT_Y;
    t.mx = p.px * 100;
    t.my = p.py * 100;
    t.tx = (0.5 - p.px) * 2 * PARALLAX;
    t.ty = (0.5 - p.py) * 2 * PARALLAX;
    start();
  };

  // On leave: return to rest (glare keeps its position so it fades out in place)
  const onLeave = () => {
    const t = target.current;
    t.rx = 0;
    t.ry = 0;
    t.tx = 0;
    t.ty = 0;
    start();
  };

  return (
    <div
      ref={wrapRef}
      className={`mb-4 break-inside-avoid transition-all duration-700 ease-out ${
        shown
          ? "translate-y-0 scale-100 opacity-100"
          : "translate-y-12 scale-95 opacity-0"
      }`}
      style={{
        perspective: "1000px",
        transitionDelay: `${(index % 4) * 100}ms`,
      }}
    >
      <div
        ref={tiltRef}
        tabIndex={0}
        role="button"
        aria-label={item.title}
        onPointerEnter={onEnter}
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        onBlur={onLeave}
        className="group relative cursor-pointer rounded-2xl p-px outline-none transition-[translate,scale,box-shadow] duration-500 ease-[cubic-bezier(.22,.61,.36,1)] focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 shadow-[0_10px_30px_-12px_rgba(120,72,0,0.35)] hover:shadow-[0_30px_60px_-20px_rgba(180,100,0,0.55)] hover:-translate-y-1 hover:scale-[1.03]"
        style={{
          ...IDLE_VARS,
          /* transform is NOT in the transition: the lerp loop above drives the tilt */
          transform: "rotateX(var(--rx)) rotateY(var(--ry))",
          transformStyle: "preserve-3d",
          willChange: "transform",
          background:
            "radial-gradient(260px circle at var(--mx) var(--my), rgba(251,191,36,0.95), rgba(253,230,138,0.45) 45%, rgba(251,191,36,0.25))",
        }}
      >
        {/* IMAGE FRAME (clipped with rounded corners) */}
        <div className="relative overflow-hidden rounded-[15px] bg-amber-50">
          <img
            src={item.src}
            alt={item.title}
            loading="lazy"
            draggable={false}
            className="block h-auto w-full object-cover transition-[scale] duration-700 ease-[cubic-bezier(.22,.61,.36,1)] group-hover:scale-110"
            style={{
              translate: "var(--tx) var(--ty)",
              willChange: "translate, scale",
            }}
          />

          {/* Glare: light spot that follows the pointer */}
          <div
            className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 ease-out group-hover:opacity-100"
            style={{
              background:
                "radial-gradient(circle at var(--mx) var(--my), rgba(255,255,255,0.38), transparent 55%)",
            }}
          />

          {/* Diagonal mirror-like shine sweep */}
          <div className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 -translate-x-full bg-linear-to-r from-transparent via-white/50 to-transparent transition-none group-hover:translate-x-[400%] group-hover:transition-transform group-hover:duration-1000 group-hover:ease-out" />
        </div>

        {/* FLOATING 3D LAYER: text "pops" above the image */}
        <div
          className="pointer-events-none absolute inset-px"
          style={{ transform: "translateZ(40px)" }}
        >
          {/* Frosted-glass info panel (doesn't cover the whole image) */}
          <div className="absolute inset-x-3 bottom-3 transition-all duration-500 ease-[cubic-bezier(.22,.61,.36,1)] md:translate-y-4 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100 md:group-focus-visible:translate-y-0 md:group-focus-visible:opacity-100">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-white/25 bg-black/35 px-4 py-3 backdrop-blur-md">
              <div className="min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-widest text-amber-300">
                  {item.category}
                </span>
                <h3 className="truncate text-sm font-semibold text-white md:text-base">
                  {item.title}
                </h3>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  CATEGORY SECTION                                                    */
/* ------------------------------------------------------------------ */
export default function ListCard() {
  const [filter, setFilter] = useState<Filter>("All");

  const visible = useMemo(
    () =>
      filter === "All" ? images : images.filter((i) => i.group === filter),
    [filter],
  );

  const counts = useMemo(() => {
    const c: Record<string, number> = { All: images.length };
    for (const i of images) c[i.group] = (c[i.group] ?? 0) + 1;
    return c;
  }, []);

  return (
    <section className="relative mx-auto mt-16 w-full max-w-7xl overflow-hidden rounded-3xl bg-linear-to-b from-amber-50 via-white to-orange-50/50 p-4 md:p-10">
      <style>{`
        @keyframes lc-shimmer { from { background-position: 0% center; } to { background-position: 200% center; } }
        @keyframes lc-drift {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(40px, 30px) scale(1.15); }
        }
        .lc-shimmer { animation: lc-shimmer 6s linear infinite; }
        .lc-blob { animation: lc-drift 14s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .lc-shimmer, .lc-blob { animation: none; }
        }
      `}</style>

      {/* Softly drifting aurora background */}
      <div className="lc-blob pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-amber-300/30 blur-3xl" />
      <div
        className="lc-blob pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-rose-300/25 blur-3xl"
        style={{ animationDelay: "-6s" }}
      />

      <div className="relative z-10">
        {/* HEADING */}
        <div className="mb-10 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/60 bg-white/70 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.25em] text-amber-700 backdrop-blur">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
            </span>
            Collection
          </span>

          <h2 className="lc-shimmer mt-5 bg-linear-to-r from-gray-900 via-amber-500 to-gray-900 bg-size-[200%_auto] bg-clip-text text-4xl font-bold tracking-tight text-transparent md:text-5xl">
            Catalogue Jewelry
          </h2>

          {/* FILTERS */}
          <div className="mt-8 flex flex-wrap justify-center gap-2">
            {FILTERS.map((f) => {
              const active = f === filter;
              return (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  aria-pressed={active}
                  className={`cursor-pointer rounded-full px-4 py-2 text-sm font-medium transition-all duration-300 active:scale-95 ${
                    active
                      ? "scale-105 bg-linear-to-r from-amber-400 to-amber-500 text-amber-950 shadow-lg shadow-amber-400/40"
                      : "border border-amber-200/70 bg-white/70 text-gray-600 hover:-translate-y-0.5 hover:border-amber-400 hover:text-amber-700"
                  }`}
                >
                  {f}
                  <span
                    className={`ml-2 rounded-full px-1.5 py-0.5 text-[10px] ${
                      active ? "bg-amber-950/15" : "bg-amber-100 text-amber-700"
                    }`}
                  >
                    {counts[f] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* MASONRY GRID: changing the filter replays the reveal animation */}
        <div key={filter} className="columns-2 gap-4 md:columns-4">
          {visible.map((item, i) => (
            <TiltCard key={`${item.src}-${item.title}`} item={item} index={i} />
          ))}
        </div>

        {/* CTA */}
        <div className="mt-10 flex justify-center">
          <button className="group inline-flex cursor-pointer items-center gap-2 rounded-full bg-gray-900 px-7 py-3 text-sm font-semibold text-white transition-all duration-300 hover:bg-amber-400 hover:text-amber-950 hover:shadow-lg hover:shadow-amber-400/40 active:scale-95">
            View Full Collection
            <svg
              className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2.5"
                d="M5 12h14m-6-6l6 6-6 6"
              />
            </svg>
          </button>
        </div>
      </div>
    </section>
  );
}
