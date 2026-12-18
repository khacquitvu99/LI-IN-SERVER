"use client";

import { useCallback, useEffect, useRef, useState } from "react";

interface SlideItem {
  id: number;
  title: string;
  subtitle: string;
  tag: string;
  image: string;
}

const slideData: SlideItem[] = [
  {
    id: 1,
    title: "Trang Sức Vàng 18K Khảm Kim Cương",
    subtitle: "Bộ sưu tập chế tác thủ công xu hướng 2026",
    tag: "BST Mới",
    image: "DSC_4201.JPG",
  },
  {
    id: 2,
    title: "Nhẫn Đá Gemstone Tinh Xảo",
    subtitle: "Định hình phong cách quý phái & hiện đại",
    tag: "Nổi Bật",
    image: "/pic2.jpg",
  },
  {
    id: 3,
    title: "Thiết Kế Chế Tác Theo Yêu Cầu",
    subtitle: "Công nghệ dựng 3D sắc nét từng chi tiết",
    tag: "Dịch Vụ VIP",
    image: "DSC_4217.JPG",
  },
  {
    id: 4,
    title: "Dây Chuyền Ngọc Trai Thanh Lịch",
    subtitle: "Vẻ đẹp tinh tế cho mọi dịp đặc biệt",
    tag: "Bán Chạy",
    image: "/pic4.jpg",
  },
  {
    id: 5,
    title: "Bộ Trang Sức Quà Tặng Cao Cấp",
    subtitle: "Trao gửi yêu thương bằng món quà ý nghĩa",
    tag: "Quà Tặng",
    image: "DSC_3749.JPG",
  },
  {
    id: 6,
    title: "Bộ Trang Sức Quà Tặng Cao Cấp",
    subtitle: "Trao gửi yêu thương bằng món quà ý nghĩa",
    tag: "Quà Tặng",
    image: "DSC_3649.JPG",
  },
  {
    id: 7,
    title: "Bộ Trang Sức Quà Tặng Cao Cấp",
    subtitle: "Trao gửi yêu thương bằng món quà ý nghĩa",
    tag: "Quà Tặng",
    image: "DSC_383.jpg",
  },
];

const AUTOPLAY_MS = 5000;

export default function ModernSlider() {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const total = slideData.length;

  const goTo = useCallback(
    (i: number) => setCurrent((i + total) % total),
    [total],
  );
  const next = useCallback(() => setCurrent((p) => (p + 1) % total), [total]);
  const prev = useCallback(
    () => setCurrent((p) => (p - 1 + total) % total),
    [total],
  );

  // Điều khiển bằng bàn phím
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  // Vuốt trên mobile
  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    if (Math.abs(dx) > 50) (dx < 0 ? next : prev)();
    touchStartX.current = null;
  };

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <section
      className="relative w-full max-w-7xl mx-auto h-140 md:h-160 overflow-hidden rounded-3xl bg-black select-none"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      <style>{`
        @keyframes kenburns { from { transform: scale(1); } to { transform: scale(1.12); } }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes fillBar { from { transform: scaleX(0); } to { transform: scaleX(1); } }
        .ms-kenburns { animation: kenburns 8s ease-out forwards; }
        .ms-fade-up { opacity: 0; animation: fadeUp 0.8s cubic-bezier(.2,.7,.2,1) forwards; }
        .ms-fill { transform-origin: left; animation: fillBar ${AUTOPLAY_MS}ms linear forwards; }
      `}</style>

      {/* LỚP ẢNH: crossfade + zoom nhẹ (không còn lớp phủ) */}
      {slideData.map((slide, i) => (
        <div
          key={slide.id}
          className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
            i === current ? "opacity-100 z-10" : "opacity-0 z-0"
          }`}
          aria-hidden={i !== current}
        >
          <img
            src={slide.image}
            alt={slide.title}
            className={`w-full h-full object-cover ${i === current ? "ms-kenburns" : ""}`}
          />
        </div>
      ))}

      {/* HEADER: bộ đếm + nút điều hướng */}
      <div className="absolute top-6 left-6 right-6 z-20 flex items-center justify-between text-white">
        <div className="flex items-baseline gap-2 font-mono drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
          <span className="text-3xl font-bold tabular-nums">
            {pad(current + 1)}
          </span>
          <span className="text-white/70 text-sm">/ {pad(total)}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={prev}
            aria-label="Slide trước"
            className="grid place-items-center w-11 h-11 rounded-full bg-white/10 backdrop-blur-md border border-white/20 hover:bg-amber-400 hover:text-amber-950 hover:border-amber-400 transition active:scale-90 cursor-pointer"
          >
            <svg
              className="w-5 h-5"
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
            aria-label="Slide sau"
            className="grid place-items-center w-11 h-11 rounded-full bg-white/10 backdrop-blur-md border border-white/20 hover:bg-amber-400 hover:text-amber-950 hover:border-amber-400 transition active:scale-90 cursor-pointer"
          >
            <svg
              className="w-5 h-5"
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
      </div>

      {/* NỘI DUNG CHỮ: key đổi theo slide để chạy lại animation */}
      <div
        key={current}
        className="absolute z-20 left-6 md:left-12 bottom-36 md:bottom-12 max-w-xl text-white"
      >
        <span
          className="ms-fade-up inline-flex items-center gap-2 px-3 py-1 mb-4 text-xs font-semibold uppercase tracking-widest rounded-full bg-amber-400 text-amber-950"
          style={{ animationDelay: "0.15s" }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-amber-950" />
          {slideData[current].tag}
        </span>
        <h2
          className="ms-fade-up text-3xl md:text-5xl font-bold leading-tight tracking-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]"
          style={{ animationDelay: "0.3s" }}
        >
          {slideData[current].title}
        </h2>
        <p
          className="ms-fade-up mt-3 text-sm md:text-base text-white/90 drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]"
          style={{ animationDelay: "0.45s" }}
        >
          {slideData[current].subtitle}
        </p>
      </div>

      {/* DẢI THUMBNAIL kèm thanh tiến trình tự chạy */}
      <div className="absolute z-20 bottom-6 left-6 right-6 md:left-auto md:right-8 md:bottom-8 flex gap-2 md:gap-3 justify-center md:justify-end">
        {slideData.map((slide, i) => {
          const active = i === current;
          return (
            <button
              key={slide.id}
              onClick={() => goTo(i)}
              aria-label={`Chuyển tới slide ${i + 1}`}
              className={`relative overflow-hidden rounded-xl border transition-all duration-500 cursor-pointer ${
                active
                  ? "w-24 h-20 md:w-36 md:h-24 border-amber-400 shadow-lg shadow-amber-400/20"
                  : "w-11 h-20 md:w-20 md:h-24 border-white/20 opacity-70 hover:opacity-100"
              }`}
            >
              <img
                src={slide.image}
                alt=""
                className="w-full h-full object-cover"
              />
              <div
                className={`absolute inset-0 transition ${active ? "bg-black/10" : "bg-black/40"}`}
              />
              {active && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/30">
                  <div
                    key={current}
                    className="ms-fill h-full bg-amber-400"
                    style={{
                      animationPlayState: paused ? "paused" : "running",
                    }}
                    onAnimationEnd={next}
                  />
                </div>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
