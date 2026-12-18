"use client";

import { useRef, useState } from "react";
import { motion, Variants } from "framer-motion";

interface CatalogItem {
  id: number;
  title: string;
  category: string;
  image: string;
  gridClass: string;
  type?: "product" | "promo";
  slides?: string[]; // có slides => ô này hiển thị dạng slider (chỉ ảnh)
}

/* ---- Các lớp dùng chung cho hiệu ứng Liquid Glass ---- */
const GLASS_EDGE =
  "shadow-[0_8px_32px_rgba(120,80,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.25)]";

const GLASS_SHELL = `relative overflow-hidden rounded-3xl border border-white/60 bg-white/75 backdrop-blur-2xl backdrop-saturate-150 supports-backdrop-filter:bg-white/45 ${GLASS_EDGE}`;

const GLASS_TILE =
  "group relative overflow-hidden border border-white/70 bg-white/65 backdrop-blur-md shadow-[0_8px_24px_rgba(120,80,0,0.08),inset_0_1px_0_rgba(255,255,255,0.85)] transition-all duration-500 hover:-translate-y-0.5 hover:border-amber-300/80 hover:shadow-[0_16px_36px_rgba(180,110,0,0.18),inset_0_1px_0_rgba(255,255,255,0.95)] cursor-pointer";

const catalogData: CatalogItem[] = [
  {
    id: 1,
    title: "BST Nhẫn Kim Cương Solitaire",
    category: "HERO COLLECTION",
    image: "/img1.jpg",
    gridClass: "col-span-2 row-span-2 rounded-3xl",
    type: "product",
    // 👉 Thêm / bớt / đổi ảnh slider ở đây (tên file nằm trong thư mục public)
    slides: [
      "/imgBG.png",
      "/img1.jpg",
      "/img11.jpg",
      "/img12.jpg",
      "/img13.jpg",
      "/img14.jpg",
      "/img15.jpg",
      "/img16.jpg",
      "/img17.jpg",
      "/img18.jpg",
      "/img19.jpg",
      "/img20.jpg",
      "/img21.jpg",
      "/img22.jpg",
      "/img23.jpg",
      "/img24.jpg",
    ],
  },
  {
    id: 2,
    title: "Giày Thể Thao Sneaker",
    category: "Footwear",
    image: "/img2.jpg",
    gridClass: "col-span-1 row-span-1 rounded-2xl",
    type: "product",
  },
  {
    id: 3,
    title: "Túi Đựng Cao Cấp",
    category: "Packaging",
    image: "/img3.jpg",
    gridClass: "col-span-1 row-span-1 rounded-2xl",
    type: "product",
  },
  {
    id: 4,
    title: "Khung Decor Treo Tường",
    category: "Home Decor",
    image: "/img4.jpg",
    gridClass: "col-span-2 row-span-1 rounded-2xl",
    type: "product",
  },
  {
    id: 5,
    title: "Đồng Hồ SmartWatch",
    category: "Gadgets",
    image: "/img5.jpg",
    gridClass: "col-span-1 row-span-2 rounded-2xl",
    type: "product",
  },
  {
    id: 6,
    title: "Giày Đá Bóng Pro",
    category: "Sports",
    image: "/img6.jpg",
    gridClass:
      "col-span-1 row-span-1 rounded-full aspect-square ring-2 ring-amber-300/80 p-1.5",
    type: "product",
  },
  {
    id: 7,
    title: "Bộ Chăm Sóc SkinCare",
    category: "Beauty",
    image: "/img10.jpg",
    gridClass: "col-span-2 row-span-1 rounded-2xl",
    type: "product",
  },
  {
    id: 8,
    title: "Túi Vải Mini Eco",
    category: "Accessories",
    image: "/img8.jpg",
    gridClass: "col-span-1 row-span-1 rounded-2xl",
    type: "product",
  },
  {
    id: 9,
    title: "Nến Thơm Thư Giãn",
    category: "Lifestyle",
    image: "/img9.jpg",
    gridClass: "col-span-1 row-span-1 rounded-2xl",
    type: "product",
  },
  {
    id: 10,
    title: "Kính Mát Thời Trang",
    category: "Eyewear",
    image: "/img7.jpg",
    gridClass: "col-span-1 row-span-1 rounded-2xl",
    type: "product",
  },
];

const AUTOPLAY_MS = 3000;

/* ------------------------------------------------------------------ */
/*  SLIDER chỉ ảnh: crossfade + Ken Burns + tự chạy + vuốt/mũi tên      */
/* ------------------------------------------------------------------ */
function HeroSlider({ slides, alt }: { slides: string[]; alt: string }) {
  const [current, setCurrent] = useState(0);
  const [prev, setPrev] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const total = slides.length;

  const goTo = (i: number) => {
    const target = (i + total) % total;
    if (target === current) return;
    setPrev(current);
    setCurrent(target);
  };
  const next = () => goTo(current + 1);
  const previous = () => goTo(current - 1);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(dx) > 50) (dx < 0 ? next : previous)();
    touchStartX.current = null;
  };

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div
      className="absolute inset-0 select-none"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <style>{`
        @keyframes hs-kenburns { from { transform: scale(1); } to { transform: scale(1.1); } }
        @keyframes hs-fill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
        .hs-kenburns { animation: hs-kenburns 8s ease-out forwards; }
        .hs-fill { transform-origin: left; animation: hs-fill ${AUTOPLAY_MS}ms linear forwards; }
        @media (prefers-reduced-motion: reduce) {
          .hs-kenburns { animation: none; }
        }
      `}</style>

      {/* ẢNH: crossfade (slide cũ giữ zoom đến khi mờ hẳn nên không bị giật) */}
      {slides.map((src, i) => {
        const isCurrent = i === current;
        return (
          <div
            key={src + i}
            className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
              isCurrent ? "z-10 opacity-100" : "z-0 opacity-0"
            }`}
            aria-hidden={!isCurrent}
          >
            <img
              src={src}
              alt={alt}
              draggable={false}
              className={`h-full w-full object-cover ${
                isCurrent || i === prev ? "hs-kenburns" : ""
              }`}
            />
          </div>
        );
      })}

      {/* Viền phản xạ kính nhẹ phủ trên ảnh */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 shadow-[inset_0_1px_0_rgba(255,255,255,0.55),inset_0_-24px_48px_rgba(15,23,42,0.16)]"
      />

      {/* HÀNG TRÊN: bộ đếm + thanh tiến trình dạng Liquid Glass */}
      <div className="absolute top-4 right-4 left-4 z-20 flex items-center justify-between gap-4 text-white md:top-6 md:right-6 md:left-6">
        <div className="flex items-baseline gap-1.5 rounded-full border border-white/30 bg-slate-950/30 px-3.5 py-1 font-mono backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.35)]">
          <span className="text-xl font-bold tabular-nums md:text-2xl">
            {pad(current + 1)}
          </span>
          <span className="text-xs text-white/75">/ {pad(total)}</span>
        </div>

        <div className="flex items-center gap-1.5 rounded-full border border-white/25 bg-slate-950/25 px-2.5 py-1.5 backdrop-blur-md">
          {slides.map((src, i) => {
            const isActive = i === current;
            return (
              <button
                key={src + i}
                onClick={() => goTo(i)}
                aria-label={`Chuyển tới ảnh ${i + 1}`}
                className={`relative h-1.5 cursor-pointer overflow-hidden rounded-full bg-white/40 transition-all duration-500 ${
                  isActive ? "w-11" : "w-4 hover:bg-white/70"
                }`}
              >
                {isActive && (
                  <span
                    key={current}
                    className="hs-fill absolute inset-0 block bg-linear-to-r from-amber-300 to-amber-500"
                    style={{
                      animationPlayState: paused ? "paused" : "running",
                    }}
                    onAnimationEnd={next}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* MŨI TÊN: hiện khi hover (luôn hiện trên mobile) */}
      <button
        onClick={previous}
        aria-label="Ảnh trước"
        className="absolute top-1/2 left-3 z-20 grid h-10 w-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-white/35 bg-white/15 text-white backdrop-blur-md shadow-[0_6px_20px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.5)] transition-all duration-300 hover:border-amber-200 hover:bg-amber-400 hover:text-amber-950 active:scale-90 md:left-5 md:-translate-x-3 md:opacity-0 md:group-hover:translate-x-0 md:group-hover:opacity-100"
      >
        <svg
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.5"
            d="M15 19l-7-7 7-7"
          />
        </svg>
      </button>
      <button
        onClick={next}
        aria-label="Ảnh sau"
        className="absolute top-1/2 right-3 z-20 grid h-10 w-10 -translate-y-1/2 cursor-pointer place-items-center rounded-full border border-white/35 bg-white/15 text-white backdrop-blur-md shadow-[0_6px_20px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.5)] transition-all duration-300 hover:border-amber-200 hover:bg-amber-400 hover:text-amber-950 active:scale-90 md:right-5 md:translate-x-3 md:opacity-0 md:group-hover:translate-x-0 md:group-hover:opacity-100"
      >
        <svg
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.5"
            d="M9 5l7 7-7 7"
          />
        </svg>
      </button>
    </div>
  );
}

export default function About() {
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.18,
      },
    },
  };

  const itemVariants: Variants = {
    hidden: {
      opacity: 0,
      y: 70,
    },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 1.0,
        ease: [0.25, 0.1, 0.25, 1],
      },
    },
  };

  return (
    <div
      className={`${GLASS_SHELL} mx-auto w-full max-w-7xl bg-linear-to-br from-amber-50/70 via-stone-50/75 to-orange-50/65 p-4 md:p-8`}
    >
      {/* Ambient blobs tạo chiều sâu kính mờ */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-20 h-72 w-72 rounded-full bg-amber-300/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 -bottom-24 h-80 w-80 rounded-full bg-orange-200/35 blur-3xl"
      />

      {/* HEADER BỘ SƯU TẬP */}
      <div className="relative mb-6 flex items-center justify-between border-b border-white/70 pb-4">
        <div>
          <span className="inline-flex items-center rounded-full border border-white/75 bg-white/60 px-3 py-0.5 text-[11px] font-bold tracking-widest text-amber-700 uppercase shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
            Bento Grid Layout
          </span>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-gray-900">
            Li-In Department
          </h2>
        </div>
      </div>

      {/* CONTAINER GRID TÍCH HỢP ANIMATION */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: false, amount: 0.15 }}
        className="relative grid auto-rows-40 grid-flow-dense grid-cols-2 gap-4 sm:grid-cols-3 md:auto-rows-47.5 md:grid-cols-4"
      >
        {catalogData.map((item) => (
          <motion.div
            key={item.id}
            variants={itemVariants}
            className={`${GLASS_TILE} ${item.gridClass}`}
          >
            {item.slides && item.slides.length > 0 ? (
              <HeroSlider slides={item.slides} alt={item.title} />
            ) : (
              <>
                {/* Ảnh sản phẩm */}
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-full w-full rounded-[inherit] object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />

                {/* Viền sáng nội vi kiểu kính */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-[inherit] shadow-[inset_0_1px_0_rgba(255,255,255,0.65)]"
                />

                {/* Hiệu ứng ánh kim lướt nhẹ khi hover */}
                <div className="pointer-events-none absolute inset-0 translate-x-full translate-y-full bg-linear-to-tl from-transparent via-white/25 to-transparent transition-transform duration-1000 ease-in-out group-hover:-translate-x-full group-hover:-translate-y-full" />
              </>
            )}
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}
