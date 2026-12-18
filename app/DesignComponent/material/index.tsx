"use client";

import { useEffect, useState, startTransition } from "react";
import { useSearchParams } from "next/navigation";
import {
  sanitizeNumericInput,
  preventNonNumericKeys,
} from "@/service/numberHook";
import { Layers } from "lucide-react";
import { MATERIAL_COLOR_OPTIONS } from "@/components/attribute";
import { MaterialItem } from "@/types";

export interface MaterialProps {
  data?: any;
  onDataChange?: (data: any) => void;
  disabled?: boolean;
  isCountingView?: boolean;
}

/* ---- Các lớp dùng chung cho hiệu ứng Liquid Glass (đồng bộ Sidebar) ---- */
const GLASS_EDGE =
  "shadow-[0_8px_32px_rgba(120,80,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.25)]";

const GLASS_PANEL =
  "rounded-2xl border border-white/60 bg-white/45 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_16px_rgba(120,80,0,0.06)]";

const GLASS_FIELD_BASE =
  "w-full rounded-xl border px-3 py-2 text-sm font-medium backdrop-blur-sm transition-all duration-200 focus:outline-none placeholder:text-gray-400";

const GLASS_FIELD_ACTIVE =
  "border-white/70 bg-white/60 text-gray-800 shadow-[inset_0_1px_2px_rgba(120,80,0,0.06),0_1px_0_rgba(255,255,255,0.85)] hover:border-amber-200/80 focus:bg-white/90 focus:ring-2 focus:ring-amber-400/50 focus:border-amber-400/70";

const GLASS_FIELD_LOCKED =
  "cursor-not-allowed border-white/50 bg-white/40 text-gray-500 opacity-75 shadow-[inset_0_1px_2px_rgba(120,80,0,0.04)]";

export default function MaterialForm({
  onDataChange,
  disabled = false,
  isCountingView = false,
}: MaterialProps) {
  const searchParams = useSearchParams();
  const productId =
    searchParams.get("productId") || searchParams.get("productID");

  const [materials, setMaterials] = useState<any>({
    materialID: 1,
    type: "",
    color: "",
    designWeight: 0,
    finishedWeight: 0,
  });
  const [loading, setLoading] = useState(false);

  const isLocked = disabled || isCountingView;

  // ==================== TỰ ĐỘNG LOAD DỮ LIỆU TỪ SQL QUA API ====================
  useEffect(() => {
    if (!productId) return;

    async function fetchMaterialsData() {
      try {
        setLoading(true);
        const res = await fetch(`/api/material?productID=${productId}`);
        const result = await res.json();

        // Lấy object từ API, nếu chưa có thì dùng object mặc định
        const materialObj = result.material ||
          result.data || {
            materialID: 1,
            type: "",
            color: "",
            designWeight: 0,
            finishedWeight: 0,
          };

        startTransition(() => {
          setMaterials(materialObj);
          if (onDataChange) {
            onDataChange(materialObj);
          }
        });
      } catch (error) {
        console.error("Error fetching materials data:", error);
      } finally {
        setLoading(false);
      }
    }

    fetchMaterialsData();
  }, [productId]);

  // ==================== HÀM HANDLE ONCHANGE CHO TỪNG DÒNG ====================
  const handleMaterialChange = (field: keyof MaterialItem, value: any) => {
    const updatedMaterial = {
      ...materials,
      [field]: value,
    };

    setMaterials(updatedMaterial);

    if (onDataChange) {
      onDataChange(updatedMaterial);
    }
  };

  const editableClass = `${GLASS_FIELD_BASE} ${
    isLocked ? GLASS_FIELD_LOCKED : GLASS_FIELD_ACTIVE
  }`;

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
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/60 pb-4">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl border border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white shadow-[0_4px_14px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.7)]">
              <Layers className="h-4.5 w-4.5" strokeWidth={2.25} />
            </div>
            <div>
              <h2 className="text-base font-bold uppercase tracking-tight text-gray-900">
                Material Details
              </h2>
              <p className="text-[11px] font-semibold text-amber-700/90">
                Material Type &amp; Weight Specifications
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {loading && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/60 bg-white/55 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700 backdrop-blur-sm">
                <span className="h-2.5 w-2.5 animate-spin rounded-full border border-amber-500 border-t-transparent" />
                Loading...
              </span>
            )}
            {isLocked && (
              <span className="rounded-full border border-white/60 bg-white/50 px-3 py-1 text-[11px] font-bold text-gray-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
                Read-only
              </span>
            )}
          </div>
        </div>

        {/* TABLE MATERIAL */}
        <div className={`overflow-hidden ${GLASS_PANEL}`}>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/60 bg-amber-100/40 text-[11px] font-bold uppercase tracking-wider text-amber-900/90">
                  <th className="w-1/4 border-r border-white/50 px-3.5 py-3">
                    Type
                  </th>
                  <th className="w-1/4 border-r border-white/50 px-3.5 py-3">
                    Color
                  </th>
                  <th className="w-1/4 border-r border-white/50 px-3.5 py-3">
                    Design Weight
                  </th>
                  <th className="w-1/4 px-3.5 py-3">Finished Weight</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/50">
                <tr className="transition-colors duration-200 hover:bg-white/40">
                  {/* TYPE */}
                  <td className="border-r border-white/50 p-2.5 align-middle">
                    <input
                      type="text"
                      value={materials.type || ""}
                      readOnly
                      placeholder="Material type..."
                      className={`${GLASS_FIELD_BASE} ${GLASS_FIELD_LOCKED} text-left`}
                    />
                  </td>

                  {/* COLOR */}
                  <td className="border-r border-white/50 p-2.5 align-middle">
                    <select
                      disabled={isLocked}
                      value={materials.color || ""}
                      onChange={(e) =>
                        handleMaterialChange("color", e.target.value)
                      }
                      className={`${editableClass} text-left ${
                        isLocked ? "" : "cursor-pointer"
                      }`}
                    >
                      <option value="" disabled>
                        Select color...
                      </option>
                      {MATERIAL_COLOR_OPTIONS.map((colorItem, index) => {
                        const colorValue =
                          typeof colorItem === "string"
                            ? colorItem
                            : colorItem.value;
                        const colorLabel =
                          typeof colorItem === "string"
                            ? colorItem
                            : colorItem.label;
                        return (
                          <option key={index} value={colorValue}>
                            {colorLabel}
                          </option>
                        );
                      })}
                    </select>
                  </td>

                  {/* DESIGN WEIGHT */}
                  <td className="border-r border-white/50 p-2.5 align-middle">
                    <input
                      disabled={isLocked}
                      type="text"
                      inputMode="decimal"
                      onKeyDown={preventNonNumericKeys}
                      value={materials.designWeight ?? 0}
                      onChange={(e) => {
                        const sanitized = sanitizeNumericInput(e.target.value, {
                          allowDecimal: true,
                          allowEmpty: true,
                        });
                        handleMaterialChange(
                          "designWeight",
                          sanitized === "" ? 0 : Number(sanitized),
                        );
                      }}
                      placeholder="0.00"
                      className={`${editableClass} text-right font-mono`}
                    />
                  </td>

                  {/* FINISHED WEIGHT */}
                  <td className="p-2.5 align-middle">
                    <input
                      disabled={isLocked}
                      type="text"
                      inputMode="decimal"
                      onKeyDown={preventNonNumericKeys}
                      value={materials.finishedWeight ?? 0}
                      onChange={(e) => {
                        const sanitized = sanitizeNumericInput(e.target.value, {
                          allowDecimal: true,
                          allowEmpty: true,
                        });
                        handleMaterialChange(
                          "finishedWeight",
                          sanitized === "" ? 0 : Number(sanitized),
                        );
                      }}
                      placeholder="0.00"
                      className={`${editableClass} text-right font-mono`}
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
