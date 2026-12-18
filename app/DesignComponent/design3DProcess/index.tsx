"use client";

import { useState, useEffect, startTransition } from "react";
import { useSearchParams } from "next/navigation";
import { Layers } from "lucide-react";
import type { DsProgressItem } from "@/types";

interface DsProcessingProps {
  onDataChange?: (data: any[]) => void;
}

/* ---- Các lớp dùng chung cho hiệu ứng Liquid Glass (đồng bộ Sidebar) ---- */
const GLASS_EDGE =
  "shadow-[0_8px_32px_rgba(120,80,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.25)]";

const GLASS_PANEL =
  "rounded-2xl border border-white/60 bg-white/45 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_16px_rgba(120,80,0,0.06)]";

const GLASS_INPUT =
  "w-full rounded-xl border border-white/70 bg-white/60 px-3 py-2 text-sm font-medium text-gray-800 backdrop-blur-sm shadow-[inset_0_1px_2px_rgba(120,80,0,0.06),0_1px_0_rgba(255,255,255,0.85)] transition-all duration-200 focus:bg-white/90 focus:ring-2 focus:ring-amber-400/50 focus:border-amber-400/70 focus:outline-none placeholder:text-gray-400";

export default function Design3D({ onDataChange }: DsProcessingProps) {
  // 1. Tự động đọc productID trực tiếp từ URL Search Params
  const searchParams = useSearchParams();
  const pID = searchParams.get("productId");

  // State quản lý danh sách tiến độ thiết kế (mảng nhiều dòng)
  const [designers, setDesigners] = useState<DsProgressItem[]>([
    {
      id: 1,
      designer: "",
      completedAt: "",
      processImage: "",
    },
  ]);

  // Lấy thời gian hiện tại
  const getMinDateTimeLocal = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    const hours = String(now.getHours()).padStart(2, "0");
    const minutes = String(now.getMinutes()).padStart(2, "0");

    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  // 2. Tự động gọi API route lấy dữ liệu từ SQL khi pID trên URL thay đổi
  useEffect(() => {
    if (!pID) {
      setDesigners([
        {
          id: 1,
          designer: "",
          completedAt: "",
          processImage: "",
        },
      ]);
      return;
    }

    const fetchDsProcessing = async () => {
      try {
        const response = await fetch(`/api/DsProcess?productID=${pID}`);
        const result = await response.json();
        const rawData = result.DsProcessing || result.data || result.dsprocess;
        startTransition(() => {
          if (result.success && Array.isArray(rawData) && rawData.length > 0) {
            const formattedData = rawData.map((item: any, index: number) => ({
              id: item.processingID || item.ID || Date.now() + index,
              designer: item.designer || "",
              processImage: item.processImage || "",
              // Cắt chuỗi ngày tháng về định dạng YYYY-MM-DDTHH:mm để input datetime-local nhận diện được
              completedAt: item.completedAt
                ? item.completedAt.slice(0, 16)
                : "",
            }));
            setDesigners(formattedData);
          } else {
            setDesigners([
              {
                id: 1,
                designer: "",
                completedAt: "",
                processImage: "",
              },
            ]);
          }
        });
      } catch (error) {
        console.error("❌ Error fetching DsProcessing:", error);
      }
    };

    fetchDsProcessing();
  }, [pID]);

  // Hàm cập nhật state local khi người dùng gõ hoặc chọn thay đổi trên form
  const handleDesignerChange = (
    id: number,
    field: keyof DsProgressItem,
    value: string,
  ) => {
    // 1. Tạo danh sách mới dựa trên state hiện tại
    const updatedList = designers.map((item) =>
      item.id === id ? { ...item, [field]: value } : item,
    );

    // 2. Cập nhật state nội bộ của component con
    setDesigners(updatedList);

    // 3. Gọi onDataChange đẩy dữ liệu lên trang cha (DesignPage)
    if (onDataChange) {
      onDataChange(updatedList);
    }
  };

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
              <Layers className="h-4.5 w-4.5" strokeWidth={2.25} />
            </div>
            <div>
              <h2 className="text-base font-bold uppercase tracking-tight text-gray-900">
                3D Design Progress
              </h2>
              <p className="text-[11px] font-semibold text-amber-700/90">
                Designer Assignment &amp; Completion
              </p>
            </div>
          </div>

          <span className="rounded-full border border-white/60 bg-white/50 px-3 py-1 text-[11px] font-bold text-amber-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
            {designers.length} row(s)
          </span>
        </div>

        {/* TABLE DSPROCESSING */}
        <div className={`w-full overflow-hidden ${GLASS_PANEL}`}>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/60 bg-amber-100/40 text-[11px] font-bold uppercase tracking-wider text-amber-900/90">
                  <th className="w-1/2 border-r border-white/50 px-3.5 py-3">
                    Designer
                  </th>
                  <th className="w-1/2 px-3.5 py-3">Completed At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/50">
                {designers.map((item: DsProgressItem) => (
                  <tr
                    key={item.id}
                    className="transition-colors duration-200 hover:bg-white/40"
                  >
                    {/* DESIGNER NAME */}
                    <td className="border-r border-white/50 p-2.5 align-middle">
                      <input
                        type="text"
                        value={item.designer || ""}
                        onChange={(e) =>
                          handleDesignerChange(
                            item.id,
                            "designer",
                            e.target.value,
                          )
                        }
                        placeholder="Enter designer name..."
                        className={GLASS_INPUT}
                      />
                    </td>

                    {/* COMPLETED AT */}
                    <td className="p-2.5 align-middle">
                      <input
                        type="datetime-local"
                        min={getMinDateTimeLocal()}
                        value={item.completedAt || ""}
                        onChange={(e) =>
                          handleDesignerChange(
                            item.id,
                            "completedAt",
                            e.target.value,
                          )
                        }
                        className={`${GLASS_INPUT} cursor-pointer`}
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
