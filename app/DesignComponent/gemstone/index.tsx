"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Gem, Plus, X } from "lucide-react";
import type { GemItem } from "@/types";
import { GEM_TYPE_OPTIONS, SHAPE_OPTIONS } from "@/components/attribute";
import {
  sanitizeNumericInput,
  preventNonNumericKeys,
} from "@/service/numberHook";

interface GemstoneProps {
  onDataChange?: (data: any[]) => void;
  initialData?: any[];
}

/* ---- Các lớp dùng chung cho hiệu ứng Liquid Glass (đồng bộ Sidebar) ---- */
const GLASS_PANEL =
  "rounded-2xl border border-white/60 bg-white/45 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_16px_rgba(120,80,0,0.06)]";

const GLASS_CONTROL =
  "w-full rounded-xl border border-white/70 bg-white/60 px-2.5 py-1.5 text-xs font-medium text-gray-800 backdrop-blur-sm shadow-[inset_0_1px_2px_rgba(120,80,0,0.06),0_1px_0_rgba(255,255,255,0.85)] transition-all duration-200 focus:bg-white/90 focus:ring-2 focus:ring-amber-400/50 focus:border-amber-400/70 focus:outline-none placeholder:text-gray-400";

function GemStoneFormContent({ onDataChange, initialData }: GemstoneProps) {
  const searchParams = useSearchParams();
  const pID = searchParams.get("productId") || searchParams.get("productID");

  const [stones, setStones] = useState<GemItem[]>(() => {
    const validStones = initialData?.filter(
      (item: any) => item.gemType || item.shape || item.weight,
    );

    if (validStones && validStones.length > 0) {
      return validStones.map((item: any) => ({
        gemStoneID: Number(item.gemStoneID || item.ID || 0),
        gemType: item.gemType || "",
        shape: item.shape || "",
        size: item.size || "",
        weight: Number(item.weight) || 0,
        quantity: Number(item.quantity) || 0,
        color: item.color || "White",
      }));
    }
    // Dòng trống mặc định chuẩn hóa dùng gemStoneID = 0
    return [
      {
        gemStoneID: 0,
        gemType: "",
        shape: "",
        size: "",
        weight: 0,
        quantity: 0,
        color: "White",
      },
    ];
  });

  const [isFetching, setIsFetching] = useState<boolean>(false);

  useEffect(() => {
    if (!pID) return;

    const fetchGemstone = async () => {
      setIsFetching(true);
      try {
        const response = await fetch(`/api/gemstone?productID=${pID}`);
        const result = await response.json();
        const rawData = result.gemstone || result.data;

        if (result.success && Array.isArray(rawData) && rawData.length > 0) {
          const formattedStones = rawData.map((item: any) => ({
            gemStoneID: Number(item.gemStoneID || 0),
            gemType: item.gemType || "",
            shape: item.shape || "",
            size: item.size || "",
            weight: Number(item.weight) || 0,
            quantity: Number(item.quantity) || 1,
            color: item.color || "White",
          }));
          setStones(formattedStones);
          if (onDataChange) onDataChange(formattedStones);
        } else {
          // Giữ lại đúng 1 dòng trắng mặc định sẵn có của state ban đầu
        }
      } catch (error) {
        console.error("❌ Error fetching gemstone:", error);
      } finally {
        setIsFetching(false);
      }
    };

    fetchGemstone();
  }, [pID]);

  //****Add data vao table GemStone***********//
  const handleAddStone = () => {
    const lastItem = stones.length > 0 ? stones[stones.length - 1] : null;

    const updatedList = [
      ...stones,
      {
        gemStoneID: 0, // Dòng mới luôn có ID = 0 để Backend nhận diện là INSERT
        gemType: lastItem ? lastItem.gemType : "",
        shape: lastItem ? lastItem.shape : "",
        size: lastItem ? lastItem.size : "",
        weight: lastItem ? lastItem.weight : 0,
        quantity: lastItem ? lastItem.quantity : 1,
        color: lastItem ? lastItem.color : "White",
      },
    ];
    setStones(updatedList);
    if (onDataChange) onDataChange(updatedList);
  };

  //****Xóa dòng trong table GemStone***********//
  const handleRemoveStone = async (indexToRemove: number) => {
    const itemToRemove = stones[indexToRemove];

    // Nếu dòng này đã tồn tại trong Database (gemStoneID > 0) -> Gọi API DELETE trực tiếp xuống SQL Server
    if (itemToRemove && Number(itemToRemove.gemStoneID) > 0) {
      try {
        const res = await fetch(
          `/api/gemstone?id=${Number(itemToRemove.gemStoneID)}`,
          {
            method: "DELETE",
          },
        );
        const data = await res.json();
        if (!data.success) {
          console.error("Lỗi khi xóa trong DB:", data.error);
          return;
        }
      } catch (error) {
        console.error("Lỗi kết nối khi xóa:", error);
        return;
      }
    }

    const updatedList = stones.filter((_, index) => index !== indexToRemove);

    // Đảm bảo luôn giữ lại ít nhất 1 dòng trống nếu xóa hết sạch
    const finalList =
      updatedList.length > 0
        ? updatedList
        : [
            {
              gemStoneID: 0,
              gemType: "",
              shape: "",
              size: "",
              weight: 0,
              quantity: 1,
              color: "White",
            },
          ];

    setStones(finalList);
    if (onDataChange) onDataChange(finalList);
  };

  //*********Bắt thay đổi của form************//
  const handleGemstoneChange = (index: number, field: string, value: any) => {
    const updatedList = stones.map((item, idx) =>
      idx === index ? { ...item, [field]: value } : item,
    );

    setStones(updatedList);
    if (onDataChange) {
      onDataChange(updatedList);
    }
  };

  return (
    <div className="space-y-3">
      {/* HEADER */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className="grid h-6 w-6 place-items-center rounded-lg border border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white shadow-[0_3px_10px_rgba(245,158,11,0.35),inset_0_1px_0_rgba(255,255,255,0.7)]">
            <Gem className="h-3.5 w-3.5" strokeWidth={2.25} />
          </span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900 sm:text-sm">
            Gemstone Information
          </h3>
          {isFetching && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-white/55 px-2.5 py-0.5 text-[10px] font-semibold text-amber-700 backdrop-blur-sm">
              <span className="h-2.5 w-2.5 animate-spin rounded-full border border-amber-500 border-t-transparent" />
              Loading...
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleAddStone}
          className="group inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-white/50 bg-linear-to-b from-amber-300/90 to-amber-500/90 text-white shadow-[0_4px_14px_rgba(245,158,11,0.38),inset_0_1px_0_rgba(255,255,255,0.7)] transition-all duration-300 hover:scale-105 hover:brightness-105 active:scale-95"
          title="Add rows"
        >
          <Plus
            className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90"
            strokeWidth={2.5}
          />
        </button>
      </div>

      {/* TABLE */}
      <div className={`overflow-x-auto ${GLASS_PANEL}`}>
        <table className="w-full text-left text-xs text-gray-700">
          <thead className="border-b border-white/60 bg-amber-100/45 text-[11px] font-bold uppercase tracking-wider text-amber-950">
            <tr>
              <th className="border-r border-white/50 px-3 py-2.5">Type</th>
              <th className="border-r border-white/50 px-3 py-2.5">Shape</th>
              <th className="border-r border-white/50 px-3 py-2.5">Size</th>
              <th className="border-r border-white/50 px-3 py-2.5">
                Weight (CT)
              </th>
              <th className="border-r border-white/50 px-3 py-2.5">
                Quantity (Pcs)
              </th>
              <th className="border-r border-white/50 px-3 py-2.5">Color</th>
              <th className="w-11 px-2 py-2.5 text-center"></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/50">
            {stones.map((item, index) => (
              <tr
                key={
                  item.gemStoneID ? `db-${item.gemStoneID}` : `local-${index}`
                }
                className="transition-colors duration-200 hover:bg-white/40"
              >
                {/* TYPE */}
                <td className="w-36 border-r border-white/50 p-2">
                  <select
                    value={item.gemType || ""}
                    onChange={(e) =>
                      handleGemstoneChange(index, "gemType", e.target.value)
                    }
                    className={`${GLASS_CONTROL} cursor-pointer`}
                  >
                    <option value="">-- Select Gem --</option>
                    {Array.isArray(GEM_TYPE_OPTIONS) &&
                      GEM_TYPE_OPTIONS.map((opt, idx) => {
                        const val =
                          typeof opt === "object" && opt !== null
                            ? opt.value
                            : opt;
                        return (
                          <option key={idx} value={val}>
                            {val}
                          </option>
                        );
                      })}
                  </select>
                </td>

                {/* SHAPE */}
                <td className="w-36 border-r border-white/50 p-2">
                  <select
                    value={item.shape || ""}
                    onChange={(e) =>
                      handleGemstoneChange(index, "shape", e.target.value)
                    }
                    className={`${GLASS_CONTROL} cursor-pointer`}
                  >
                    <option value="">--Select shape--</option>
                    {Array.isArray(SHAPE_OPTIONS) &&
                      SHAPE_OPTIONS.map((opt, idx) => {
                        const lbl =
                          typeof opt === "object" && opt !== null
                            ? opt.label
                            : opt;
                        return (
                          <option key={idx} value={lbl}>
                            {lbl}
                          </option>
                        );
                      })}
                  </select>
                </td>

                {/* SIZE */}
                <td className="w-28 border-r border-white/50 p-2">
                  <input
                    type="text"
                    value={item.size || ""}
                    onChange={(e) =>
                      handleGemstoneChange(index, "size", e.target.value)
                    }
                    placeholder="2.0 x 2.0"
                    className={GLASS_CONTROL}
                  />
                </td>

                {/* WEIGHT */}
                <td className="w-24 border-r border-white/50 p-2">
                  <input
                    type="text"
                    value={item.weight ?? ""}
                    onChange={(e) => {
                      const sanitizedVal = sanitizeNumericInput(
                        e.target.value,
                        { allowDecimal: true },
                      );
                      const updatedStones = [...stones];
                      updatedStones[index].weight = sanitizedVal as any;
                      setStones(updatedStones);
                    }}
                    onBlur={(e) => {
                      const updatedStones = [...stones];
                      const val = e.target.value;
                      updatedStones[index].weight =
                        val === "" || val === "." ? 0 : parseFloat(val);
                      setStones(updatedStones);
                      if (onDataChange) onDataChange(updatedStones);
                    }}
                    className={`${GLASS_CONTROL} text-right font-mono`}
                  />
                </td>

                {/* QUANTITY */}
                <td className="w-24 border-r border-white/50 p-2">
                  <input
                    type="text"
                    inputMode="decimal"
                    onKeyDown={preventNonNumericKeys}
                    value={item.quantity ?? 1}
                    onChange={(e) => {
                      const sanitized = sanitizeNumericInput(e.target.value, {
                        allowDecimal: false,
                        allowEmpty: true,
                      });
                      handleGemstoneChange(index, "quantity", sanitized);
                    }}
                    onBlur={() => {
                      handleGemstoneChange(
                        index,
                        "quantity",
                        Number(item.quantity) || 1,
                      );
                    }}
                    placeholder="1"
                    className={`${GLASS_CONTROL} text-right font-mono`}
                  />
                </td>

                {/* COLOR */}
                <td className="w-28 border-r border-white/50 p-2">
                  <input
                    type="text"
                    value={item.color || ""}
                    onChange={(e) =>
                      handleGemstoneChange(index, "color", e.target.value)
                    }
                    placeholder="Color..."
                    className={GLASS_CONTROL}
                  />
                </td>

                {/* ACTION DELETE */}
                <td className="p-2 text-center align-middle">
                  {stones.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveStone(index)}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-transparent text-red-500 transition-all duration-200 hover:border-red-200/70 hover:bg-red-500/10 hover:text-red-600 active:scale-90"
                      title="Delete row"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function GemStone({ onDataChange }: GemstoneProps) {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-white/60 bg-white/45 p-3 text-xs font-semibold text-amber-800 backdrop-blur-md">
          Initializing the Gems table...
        </div>
      }
    >
      <GemStoneFormContent onDataChange={onDataChange} />
    </Suspense>
  );
}
