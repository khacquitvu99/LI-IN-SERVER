"use client";

import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import type { GrillzStyleItem } from "@/types";

interface GrillzStyleProps {
  productId?: number | string;
  onDataChange?: (data: GrillzStyleItem[]) => void;
}

// Dòng trống để luôn có chỗ nhập khi sản phẩm chưa có dữ liệu
const EMPTY_ROW: GrillzStyleItem = { grillzID: 1, quantity: 0, styleName: "" };

/* ---- Các lớp dùng chung cho hiệu ứng Liquid Glass (đồng bộ Sidebar) ---- */
const GLASS_CARD =
  "relative overflow-hidden rounded-2xl border border-white/60 bg-white/45 p-4 backdrop-blur-md backdrop-saturate-150 shadow-[0_8px_24px_rgba(120,80,0,0.08),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.25)] transition-all duration-300 hover:bg-white/55";

const GLASS_INPUT =
  "w-full rounded-xl border border-white/70 bg-white/60 px-4 py-2.5 text-xs font-medium text-gray-900 backdrop-blur-sm shadow-[inset_0_1px_2px_rgba(120,80,0,0.06),0_1px_0_rgba(255,255,255,0.85)] transition-all duration-200 focus:bg-white/90 focus:ring-2 focus:ring-amber-400/50 focus:border-amber-400/70 focus:outline-none placeholder:text-gray-400";

// API có thể trả: mảng, { grillz }, { Grillzdetails } hoặc 1 object
function toList(data: any): GrillzStyleItem[] {
  const raw = data?.Grillzdetails ?? data;
  const rows = Array.isArray(raw) ? raw : (raw?.grillz ?? [raw]);

  return rows
    .filter(
      (r: any) =>
        r &&
        (r.styleName ??
          r.StyleName ??
          r.quantity ??
          r.Quantity ??
          r.quality) !== undefined,
    )
    .map((r: any, index: number) => ({
      ...r,
      grillzID: r.grillzID ?? r.GrillzID ?? index + 1,
      quantity: Number(r.quantity ?? r.Quantity ?? r.quality ?? 0),
      styleName: r.styleName ?? r.StyleName ?? "",
    }));
}

export default function GrillzStyle({
  productId: productIdProp,
  onDataChange,
}: GrillzStyleProps) {
  const searchParams = useSearchParams();
  // Ưu tiên productId do component cha truyền vào, không có mới lấy từ URL
  const productId =
    productIdProp ||
    searchParams.get("productId") ||
    searchParams.get("productID");

  const [grillz, setGrillz] = useState<GrillzStyleItem[]>([EMPTY_ROW]);

  const onDataChangeRef = useRef(onDataChange);
  useEffect(() => {
    onDataChangeRef.current = onDataChange;
  }, [onDataChange]);

  useEffect(() => {
    setGrillz([EMPTY_ROW]);
    onDataChangeRef.current?.([]);
    if (!productId) return;

    let isCancelled = false;

    async function fetchGrillzData() {
      try {
        const id = encodeURIComponent(String(productId));
        const res = await fetch(
          `/api/grillzdetail?productID=${id}&productId=${id}`,
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const list = toList(await res.json());

        if (!isCancelled && list.length > 0) {
          setGrillz(list);
          onDataChangeRef.current?.(list);
        }
      } catch (error) {
        console.error("Error fetching grillz style:", error);
      }
    }

    void fetchGrillzData();

    return () => {
      isCancelled = true;
    };
  }, [productId]);

  const handleGrillzChange = (
    grillzID: number,
    field: keyof GrillzStyleItem,
    value: number | string,
  ) => {
    const updatedList = grillz.map((item) =>
      item.grillzID === grillzID ? { ...item, [field]: value } : item,
    );

    setGrillz(updatedList);
    onDataChangeRef.current?.(updatedList);
  };

  return (
    <div className="space-y-3">
      {grillz.map((item: GrillzStyleItem, index: number) => {
        const currentId = item.grillzID ?? index;
        return (
          <div key={currentId} className={GLASS_CARD}>
            {/* Vệt phản chiếu trên mặt kính */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 top-0 h-1/2 rounded-b-full bg-linear-to-b from-white/45 to-transparent"
            />

            <div className="relative grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Quantity */}
              <div className="space-y-2">
                <label className="block px-1 text-[11px] font-bold uppercase tracking-wider text-amber-900">
                  Quantity
                </label>
                <input
                  type="number"
                  min={0}
                  value={item.quantity ?? ""}
                  onChange={(e) =>
                    handleGrillzChange(
                      currentId,
                      "quantity",
                      e.target.value === "" ? 0 : Number(e.target.value),
                    )
                  }
                  placeholder="Enter Qty..."
                  className={`${GLASS_INPUT} font-mono`}
                />
              </div>

              {/* Style */}
              <div className="space-y-2">
                <label className="block px-1 text-[11px] font-bold uppercase tracking-wider text-amber-900">
                  Style
                </label>
                <input
                  type="text"
                  value={item.styleName ?? ""}
                  onChange={(e) =>
                    handleGrillzChange(currentId, "styleName", e.target.value)
                  }
                  placeholder="Enter style name..."
                  className={GLASS_INPUT}
                />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
