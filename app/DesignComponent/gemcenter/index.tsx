"use client";

import { useEffect, useState, startTransition } from "react";
import { useSearchParams } from "next/navigation";
import { Gem } from "lucide-react";
import { getGemPrice } from "@/lib/costGemType";
import { GEM_TYPE_OPTIONS, SHAPE_OPTIONS } from "@/components/attribute";
import {
  sanitizeNumericInput,
  preventNonNumericKeys,
} from "@/service/numberHook";

interface GemCenterProps {
  data?: any;
  onDataChange: (data: any) => void;
  readOnly?: boolean;
}

/* ---- Các lớp dùng chung cho hiệu ứng Liquid Glass (đồng bộ Sidebar) ---- */
const GLASS_PANEL =
  "rounded-2xl border border-white/60 bg-white/45 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_16px_rgba(120,80,0,0.06)]";

const GLASS_CONTROL =
  "w-full rounded-xl border border-white/70 bg-white/60 px-2.5 py-1.5 text-xs font-medium text-gray-800 backdrop-blur-sm shadow-[inset_0_1px_2px_rgba(120,80,0,0.06),0_1px_0_rgba(255,255,255,0.85)] transition-all duration-200 focus:bg-white/90 focus:ring-2 focus:ring-amber-400/50 focus:border-amber-400/70 focus:outline-none disabled:cursor-not-allowed disabled:opacity-65";

export default function GemCenterContent({
  data = {},
  onDataChange,
  readOnly = false,
}: GemCenterProps) {
  const searchParams = useSearchParams();
  const pID = searchParams.get("productId") || searchParams.get("productID");

  const [isFetching, setIsFetching] = useState<boolean>(false);

  // State nội bộ khởi tạo thuần Object
  const [internalData, setInternalData] = useState<any>({
    name: "Center Gem",
    shape: "",
    type: "",
    size: "",
    cost: "",
  });

  // ==================== TỰ FETCH DỮ LIỆU ĐỘC LẬP TỪ API ====================
  useEffect(() => {
    let isMounted = true;

    // 1. NGAY KHI ĐỔI pID: Reset state về mặc định ngay lập tức để tránh dính data cũ
    const emptyForm = {
      id: 1,
      name: "Center Gem",
      shape: "",
      type: "",
      size: "",
      cost: 0,
    };

    if (!pID) {
      setInternalData(emptyForm);
      onDataChange(emptyForm);
      return;
    }

    const fetchGemCenter = async () => {
      setIsFetching(true);
      try {
        const response = await fetch(`/api/gemcenter?productID=${pID}`);
        const result = await response.json();
        const rawData = result.data;

        // Lấy phần tử đầu tiên nếu là mảng, hoặc object trực tiếp
        const item = Array.isArray(rawData) ? rawData[0] : rawData;

        if (!isMounted) return;

        // 2. NẾU CÓ DỮ LIỆU: Map chuẩn theo các cột Backend trả về
        if (item && Object.keys(item).length > 0) {
          const shape = String(item.shape || "").trim();
          const type = String(item.type || "").trim();
          const size = String(item.size || "").trim();
          const qty = Number(item.quantity || 1);

          const unitPrice = getGemPrice(type, shape);
          const calculatedCost = unitPrice ? unitPrice * qty : 0;

          const formatted = {
            id: Number(item.ID || item.id) || 1,
            name: "Center Gem",
            shape: shape,
            type: type,
            size: size,
            cost:
              item.cost !== undefined && item.cost !== null
                ? Number(item.cost)
                : calculatedCost,
          };

          startTransition(() => {
            setInternalData(formatted);
            onDataChange(formatted);
          });
        } else {
          // 3. NẾU API TRẢ VỀ RỖNG (Sản phẩm không có dữ liệu) -> ÉP RESET VỀ FORM TRẮNG
          startTransition(() => {
            setInternalData(emptyForm);
            onDataChange(emptyForm);
          });
        }
      } catch (error) {
        console.error("❌ Lỗi khi fetch GemCenter:", error);
        // Lỗi cũng reset về form trắng
        setInternalData(emptyForm);
        onDataChange(emptyForm);
      } finally {
        if (isMounted) {
          setIsFetching(false);
        }
      }
    };

    fetchGemCenter();

    return () => {
      isMounted = false;
    };
  }, [pID]);

  const handleCenterGemChange = (field: string, value: string) => {
    const updated = { ...internalData, [field]: value };

    if (field === "type" || field === "shape") {
      const unitPrice = getGemPrice(updated.type || "", updated.shape || "");
      if (unitPrice !== undefined && unitPrice !== null) {
        updated.cost = unitPrice;
      }
    }
    setInternalData(updated);
    onDataChange(updated);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-800 sm:text-sm">
          <span className="grid h-6 w-6 place-items-center rounded-lg border border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white shadow-[0_3px_10px_rgba(245,158,11,0.35),inset_0_1px_0_rgba(255,255,255,0.7)]">
            <Gem className="h-3.5 w-3.5" strokeWidth={2.25} />
          </span>
          <span>GemCenter Details</span>
        </div>

        {isFetching && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-white/55 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 backdrop-blur-sm">
            <span className="h-2.5 w-2.5 animate-spin rounded-full border border-amber-500 border-t-transparent" />
            Loading...
          </span>
        )}
      </div>

      <div className={`overflow-hidden ${GLASS_PANEL}`}>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-white/60 bg-amber-100/45 text-[11px] font-bold uppercase tracking-wider text-amber-950">
                <th className="w-1/5 border-r border-white/50 px-3 py-2.5">
                  Name
                </th>
                <th className="w-1/5 border-r border-white/50 px-3 py-2.5">
                  Shape
                </th>
                <th className="w-1/5 border-r border-white/50 px-3 py-2.5">
                  Type
                </th>
                <th className="w-1/5 border-r border-white/50 px-3 py-2.5">
                  Size
                </th>
                <th className="w-1/5 px-3 py-2.5">Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/50">
              <tr className="transition-colors duration-200 hover:bg-white/40">
                {/* NAME */}
                <td className="border-r border-white/50 bg-white/25 px-3 py-2 align-middle text-xs font-bold text-gray-800 sm:text-sm">
                  <input
                    type="text"
                    readOnly
                    value={internalData.name || "Center Gem"}
                    className="w-full cursor-default border-none bg-transparent px-1 py-1 text-xs font-bold text-gray-800 outline-none"
                  />
                </td>

                {/* SHAPE */}
                <td className="border-r border-white/50 p-2 align-middle">
                  <select
                    disabled={readOnly}
                    value={internalData.shape || ""}
                    onChange={(e) =>
                      handleCenterGemChange("shape", e.target.value)
                    }
                    className={`${GLASS_CONTROL} cursor-pointer`}
                  >
                    <option value="">-- Select shape --</option>
                    {Array.isArray(SHAPE_OPTIONS) &&
                      SHAPE_OPTIONS.map((opt, idx) => {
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

                {/* TYPE */}
                <td className="border-r border-white/50 p-2 align-middle">
                  <select
                    disabled={readOnly}
                    value={internalData.type || ""}
                    onChange={(e) =>
                      handleCenterGemChange("type", e.target.value)
                    }
                    className={`${GLASS_CONTROL} cursor-pointer`}
                  >
                    <option value="">-- Select type --</option>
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

                {/* SIZE */}
                <td className="border-r border-white/50 p-2 align-middle">
                  <input
                    disabled={readOnly}
                    type="text"
                    value={internalData.size || ""}
                    onChange={(e) =>
                      handleCenterGemChange("size", e.target.value)
                    }
                    placeholder="5.0 x 7.0"
                    className={GLASS_CONTROL}
                  />
                </td>

                {/* COST */}
                <td className="p-2 align-middle">
                  <input
                    disabled={readOnly}
                    type="text"
                    inputMode="decimal"
                    onKeyDown={preventNonNumericKeys}
                    value={internalData.cost ?? ""}
                    onChange={(e) => {
                      const sanitized = sanitizeNumericInput(e.target.value, {
                        allowDecimal: true,
                        allowEmpty: true,
                      });
                      handleCenterGemChange("cost", sanitized);
                    }}
                    onBlur={() => {
                      if (
                        internalData.cost !== "" &&
                        internalData.cost !== undefined
                      ) {
                        handleCenterGemChange(
                          "cost",
                          String(Number(internalData.cost) || 0),
                        );
                      }
                    }}
                    placeholder="0"
                    className={`${GLASS_CONTROL} border-amber-200/80 bg-amber-50/45 text-right font-mono font-bold text-red-700`}
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
