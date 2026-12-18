"use client";

import React, { useState, useEffect, Suspense, startTransition } from "react";
import { useSearchParams } from "next/navigation";
import { Gem } from "lucide-react";
import { SideStoneItem, GemItem } from "@/types";
import { getGemPrice } from "@/lib/costGemType";

/* ---- Các lớp dùng chung cho hiệu ứng Liquid Glass (đồng bộ Sidebar) ---- */
const GLASS_EDGE =
  "shadow-[0_8px_32px_rgba(120,80,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.25)]";

const GLASS_PANEL =
  "rounded-2xl border border-white/60 bg-white/45 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_16px_rgba(120,80,0,0.06)]";

const GLASS_READONLY_INPUT =
  "w-full rounded-xl border border-white/65 bg-white/50 px-2.5 py-1.5 text-xs font-medium text-gray-700 backdrop-blur-sm shadow-[inset_0_1px_2px_rgba(120,80,0,0.05),0_1px_0_rgba(255,255,255,0.8)] outline-none cursor-not-allowed";

function StoneFormContent() {
  // 1. Lấy productId trực tiếp từ URL Search Params (?productId=...)
  const searchParams = useSearchParams();
  const pID = searchParams.get("productId");

  // State quản lý 4 dòng Side Stones cố định theo yêu cầu phân loại
  const [sideStones, setSideStones] = useState<SideStoneItem[]>([
    { shape: "Round", type: "", qty: 0, cost: "" },
    { shape: "Baguette", type: "", qty: 0, cost: "" },
    { shape: "Fancy", type: "", qty: 0, cost: "" },
    { shape: "Color", type: "", qty: 0, cost: "" },
  ]);

  // State lưu dữ liệu từ API gemstone
  const [sqlGemstoneData, setSqlGemstoneData] = useState<GemItem[]>([]);

  // 2. Fetch dữ liệu từ API theo pID
  useEffect(() => {
    if (!pID) {
      setSqlGemstoneData([]);
      return;
    }

    const fetchGemstone = async () => {
      try {
        const response = await fetch(`/api/gemstone?productID=${pID}`);
        const result = await response.json();
        const rawData = result.gemstone || result.data;

        startTransition(() => {
          if (result.success && Array.isArray(rawData) && rawData.length > 0) {
            const formattedStones = rawData.map((item: any, index: number) => ({
              ...item,
              ID: item.ID || item.gemStoneID || Date.now() + index,
              type: item.GemType || item.gemType || item.type || "",
              shape: item.Shape || item.shape || "",
              weight: item.Weight ?? item.weight ?? "",
              size: item.Size ?? item.size ?? "",
              quantity: item.Quantity ?? item.quantity ?? "",
              color: item.Color || item.color || "White",
            }));
            setSqlGemstoneData(formattedStones);
          } else {
            setSqlGemstoneData([]);
          }
        });
      } catch (error) {
        console.error("❌ Error fetch Gemstone:", error);
      }
    };

    fetchGemstone();
  }, [pID]);

  // 3. Map và phân loại dữ liệu vào 4 dòng Side Stones (Gom nhóm các shape lạ vào Fancy)
  useEffect(() => {
    if (sqlGemstoneData.length === 0) {
      setSideStones([
        { shape: "Round", type: "", qty: 0, cost: "" },
        { shape: "Baguette", type: "", qty: 0, cost: "" },
        { shape: "Fancy", type: "", qty: 0, cost: "" },
        { shape: "Color", type: "", qty: 0, cost: "" },
      ]);
      return;
    }

    setSideStones((prevSideStones) =>
      prevSideStones.map((defaultItem) => {
        const targetShape = defaultItem.shape.trim().toLowerCase();

        // Lọc các dòng trong DB khớp với logic phân loại
        const matchedDbItems = sqlGemstoneData.filter((dbItem) => {
          if (!dbItem.shape) return false;
          const dbShape = dbItem.shape.trim().toLowerCase();

          if (targetShape === "fancy") {
            // Dòng Fancy sẽ gom tất cả các shape KHÔNG PHẢI Round, Baguette, Color
            return !["round", "baguette", "color"].includes(dbShape);
          } else {
            // Các dòng còn lại khớp chính xác tên shape
            return dbShape === targetShape;
          }
        });

        if (matchedDbItems.length > 0) {
          // Lấy type từ dòng đầu tiên khớp
          const type = matchedDbItems[0].gemType || "";

          // Cộng dồn tổng Quantity của nhóm
          const totalQty = matchedDbItems.reduce(
            (sum, item) => sum + (Number(item.quantity) || 0),
            0,
          );

          // Tính cost dựa trên tổng quantity đã cộng dồn
          const unitPrice = getGemPrice(type, defaultItem.shape);
          const calculatedCost = unitPrice * totalQty;

          return {
            ...defaultItem,
            type: type,
            qty: totalQty > 0 ? totalQty : "",
            cost: calculatedCost ? calculatedCost : "",
          } as SideStoneItem;
        }

        return {
          ...defaultItem,
          type: "",
          qty: 0,
          cost: "",
        };
      }),
    );
  }, [sqlGemstoneData]);

  return (
    <div
      className={`relative mx-auto max-w-4xl overflow-hidden rounded-3xl border border-white/60 bg-white/85 p-5 backdrop-blur-2xl backdrop-saturate-150 supports-backdrop-filter:bg-white/40 sm:p-6 ${GLASS_EDGE} space-y-5`}
    >
      {/* Lớp ánh sáng khuếch tán phủ mặt kính */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/65 via-white/10 to-amber-200/20"
      />

      <div className="relative space-y-5">
        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-white/60 pb-4">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl border border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white shadow-[0_4px_14px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.7)]">
              <Gem className="h-4.5 w-4.5" strokeWidth={2.25} />
            </div>
            <div>
              <h2 className="text-base font-bold uppercase tracking-tight text-gray-900">
                Gem Details
              </h2>
              <p className="text-[11px] font-semibold text-amber-700/90">
                Side Stones Summary
              </p>
            </div>
          </div>

          <span className="rounded-full border border-white/60 bg-white/50 px-3 py-1 text-[11px] font-bold text-amber-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
            {sqlGemstoneData.length} record(s)
          </span>
        </div>

        {/* 1. BẢNG SIDE STONES */}
        <div className={`overflow-hidden ${GLASS_PANEL}`}>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/60 bg-amber-100/40 text-[11px] font-bold uppercase tracking-wider text-amber-900/90">
                  <th className="w-1/4 border-r border-white/50 px-3.5 py-3">
                    Shape
                  </th>
                  <th className="w-1/4 border-r border-white/50 px-3.5 py-3">
                    Type
                  </th>
                  <th className="w-1/4 border-r border-white/50 px-3.5 py-3">
                    Quantity
                  </th>
                  <th className="w-1/4 px-3.5 py-3">Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/50">
                {sideStones.map((item: SideStoneItem) => (
                  <tr
                    key={item.shape}
                    className="transition-colors duration-200 hover:bg-white/45"
                  >
                    <td className="border-r border-white/50 bg-white/25 px-3.5 py-2.5 align-middle text-sm font-bold text-gray-800">
                      {item.shape}
                    </td>
                    {/* Gem Type */}
                    <td className="border-r border-white/50 p-2 align-middle">
                      <input
                        type="text"
                        readOnly
                        value={item.type || ""}
                        placeholder="Gem type..."
                        className={`${GLASS_READONLY_INPUT} text-left`}
                      />
                    </td>
                    {/* Quantity */}
                    <td className="border-r border-white/50 p-2 align-middle">
                      <input
                        type="text"
                        readOnly
                        value={item.qty ?? ""}
                        placeholder="0"
                        className={`${GLASS_READONLY_INPUT} text-right font-mono`}
                      />
                    </td>
                    {/* Cost */}
                    <td className="p-2 align-middle">
                      <input
                        type="text"
                        value={item.cost}
                        readOnly
                        placeholder="0"
                        className="w-full cursor-not-allowed rounded-xl border border-amber-200/70 bg-amber-50/55 px-2.5 py-1.5 text-right font-mono text-xs font-bold text-amber-800 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] outline-none"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StoneDetailsForm() {
  return (
    <Suspense
      fallback={
        <div
          className={`mx-auto max-w-4xl rounded-3xl border border-white/60 bg-white/50 p-6 text-center text-sm font-semibold text-amber-800 backdrop-blur-xl ${GLASS_EDGE}`}
        >
          Loading Stone Details...
        </div>
      }
    >
      <StoneFormContent />
    </Suspense>
  );
}
