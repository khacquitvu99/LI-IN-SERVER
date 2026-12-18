"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  FileText,
  PencilRuler,
  Printer,
  Flame,
  Waves,
  Gem,
  Sparkles,
  Layers,
  CircleCheck,
  Clock,
} from "lucide-react";
import { GlassPanel, GlassSpinner, cx } from "@/components/ui/glass";

const stages = [
  { name: "New Order", Icon: Clock }, // 1
  { name: "Quotation", Icon: FileText }, // 2
  { name: "Design 3D", Icon: PencilRuler }, // 3
  { name: "Printing/CNC", Icon: Printer }, // 4
  { name: "Casting", Icon: Flame }, // 5
  { name: "Sanding", Icon: Waves }, // 6
  { name: "Setting Gem", Icon: Gem }, // 7
  { name: "Polishing", Icon: Sparkles }, // 8
  { name: "Plating", Icon: Layers }, // 9
  { name: "Completed", Icon: CircleCheck }, // 10
];

export default function ProductionProgress() {
  const searchParams = useSearchParams();
  const pID = searchParams.get("productId");

  const [currentStage, setCurrentStage] = useState<number>(1);
  const [productName, setProductName] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    if (!pID) {
      setCurrentStage(1);
      setProductName("");
      setLoading(false);
      return;
    }

    // Chọn sản phẩm khác khi request cũ chưa xong: bỏ qua kết quả của request cũ
    let cancelled = false;

    const fetchProductProgress = async () => {
      setLoading(true);
      try {
        const response = await fetch(
          `/api/product?productID=${encodeURIComponent(pID)}`,
          { method: "GET", headers: { "Content-Type": "application/json" } },
        );

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const textData = await response.text();
        if (cancelled) return;
        if (!textData || textData.trim() === "") return;

        const result = JSON.parse(textData);
        const productData = result.product || result.data || result;

        if (productData) {
          const statusFromDB =
            productData.productStatus ??
            productData.ProductStatus ??
            productData.status ??
            1;
          setCurrentStage(Number(statusFromDB));

          setProductName(
            productData.ProductName ||
              productData.productName ||
              productData.name ||
              `PRODUCT #${pID}`,
          );
        }
      } catch (error) {
        if (cancelled) return;
        console.error("❌ Error fetching product progress:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchProductProgress();
    return () => {
      cancelled = true;
    };
  }, [pID]);

  const normalizedStage = Math.max(1, currentStage || 1);
  const currentIndex = normalizedStage - 1;
  const progress = Math.min(
    100,
    Math.round((normalizedStage / stages.length) * 100),
  );
  // Ở bước cuối (Completed) mọi bước đều xong; trước đây bước này vẫn hiện "In Progress"
  const allDone = normalizedStage >= stages.length;

  return (
    <GlassPanel loading={loading}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-extrabold uppercase tracking-wide text-amber-950">
            {productName || "No product selected"}
          </h2>
          {loading && (
            <span className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-amber-700">
              <GlassSpinner />
              Đang đồng bộ từ DB...
            </span>
          )}
        </div>
        <span className="rounded-2xl border border-white/70 bg-white/55 px-3 py-1 text-lg font-extrabold tabular-nums text-amber-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_rgba(120,80,0,0.06)]">
          {progress}%
        </span>
      </div>

      {/* Thanh tiến độ */}
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        aria-label="Production progress"
        className="mb-6 h-2.5 overflow-hidden rounded-full border border-white/70 bg-white/45 shadow-[inset_0_1px_2px_rgba(120,80,0,0.12)]"
      >
        <div
          className="h-full rounded-full bg-linear-to-r from-amber-300 to-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)] transition-all duration-500"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Các bước */}
      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-5 lg:grid-cols-10">
        {stages.map((stage, index) => {
          const Icon = stage.Icon;
          const isCompleted = allDone || index < currentIndex;
          const isCurrent = !allDone && index === currentIndex;

          return (
            <li
              key={stage.name}
              aria-current={isCurrent ? "step" : undefined}
              className="flex flex-col items-center text-center"
            >
              <span
                className={cx(
                  "mb-2 grid size-10 place-items-center rounded-2xl border transition-all duration-300",
                  isCompleted &&
                    "border-emerald-200/80 bg-emerald-100/60 text-emerald-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]",
                  isCurrent &&
                    "border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white shadow-[0_4px_14px_rgba(245,158,11,0.4),inset_0_1px_0_rgba(255,255,255,0.7)]",
                  !isCompleted &&
                    !isCurrent &&
                    "border-white/70 bg-white/45 text-amber-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]",
                )}
              >
                {isCompleted ? <CircleCheck size={20} /> : <Icon size={20} />}
              </span>

              <span className="line-clamp-1 text-xs font-bold text-amber-950">
                {stage.name}
              </span>
              <span
                className={cx(
                  "mt-1 text-[10px] font-bold",
                  isCompleted
                    ? "text-emerald-600"
                    : isCurrent
                      ? "text-amber-600"
                      : "text-amber-700/40",
                )}
              >
                {isCompleted ? "Success" : isCurrent ? "In Progress" : "Pending"}
              </span>
            </li>
          );
        })}
      </ol>
    </GlassPanel>
  );
}
