"use client";

import {
  useState,
  ChangeEvent,
  useEffect,
  useImperativeHandle,
  forwardRef,
  useRef,
} from "react";
import { DollarSign, Calculator } from "lucide-react";
import { useDesignStore } from "@/store/zustandStore";
import { CostData } from "@/types";

const LABOR_FIELDS: { key: keyof CostData; label: string }[] = [
  { key: "design3d", label: "Design 3D" },
  { key: "printing3d", label: "Printing 3D" },
  { key: "casting", label: "Casting" },
  { key: "sanding", label: "Sanding" },
  { key: "settinggem", label: "SettingGem" },
  { key: "polishing", label: "Polishing" },
  { key: "plating", label: "Plating" },
];

const PRODUCTION_COST_FIELDS: { key: keyof CostData; label: string }[] = [
  { key: "cpsxChung", label: "Manufacturing overhead" },
  { key: "cpsxSp", label: "Product manufacturing" },
];

// Chỉ cộng các trường chi phí, không cộng ngược lại trường `price`
const COST_SUM_KEYS: (keyof CostData)[] = [
  ...LABOR_FIELDS.map((f) => f.key),
  ...PRODUCTION_COST_FIELDS.map((f) => f.key),
];

const INITIAL_COSTS: CostData = {
  design3d: 0,
  printing3d: 0,
  casting: 0,
  sanding: 0,
  settinggem: 0,
  polishing: 0,
  plating: 0,
  cpsxChung: 0,
  cpsxSp: 0,
  price: 0,
};

/* ---- Các lớp dùng chung cho hiệu ứng Liquid Glass (đồng bộ Sidebar) ---- */
const GLASS_EDGE =
  "shadow-[0_8px_32px_rgba(120,80,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.25)]";

const GLASS_PANEL =
  "rounded-2xl border border-white/60 bg-white/45 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_16px_rgba(120,80,0,0.06)]";

const GLASS_INPUT =
  "w-full rounded-xl border border-white/70 bg-white/60 px-3 py-1.5 text-right font-mono text-xs sm:text-sm font-semibold text-gray-900 backdrop-blur-sm shadow-[inset_0_1px_2px_rgba(120,80,0,0.06),0_1px_0_rgba(255,255,255,0.85)] transition-all duration-200 focus:bg-white/90 focus:ring-2 focus:ring-amber-400/50 focus:border-amber-400/70 focus:outline-none placeholder:text-gray-400";

function sanitizeNumber(val: unknown, fallback = 0): number {
  if (typeof val === "number") {
    return Number.isFinite(val) && val >= 0 ? val : fallback;
  }
  if (typeof val === "string") {
    const cleaned = val.replace(/[^0-9.-]/g, "").trim();
    if (!cleaned) return fallback;
    const num = Number(cleaned);
    return Number.isFinite(num) && num >= 0 ? num : fallback;
  }
  return fallback;
}

function roundDecimal(val: number, decimals = 4): number {
  if (!Number.isFinite(val)) return 0;
  const factor = Math.pow(10, decimals);
  return Math.round(val * factor) / factor;
}

function blockExponentKeys(e: React.KeyboardEvent<HTMLInputElement>) {
  if (e.key === "-" || e.key === "+" || e.key === "e" || e.key === "E") {
    e.preventDefault();
  }
}

interface ProductionCostFormProps {
  productId: number | null;
}

export interface ProductionCostFormHandle {
  saveData: () => Promise<void>;
}

const ProductionCostForm = forwardRef<
  ProductionCostFormHandle,
  ProductionCostFormProps
>(({ productId }, ref) => {
  const [costs, setCosts] = useState<CostData>(INITIAL_COSTS);
  const [loading, setLoading] = useState<boolean>(false);
  const savingRef = useRef<boolean>(false);

  const { selectedProduct } = useDesignStore();
  const sideStones = selectedProduct?.sideStones || [];
  const centerStones = selectedProduct?.centerStones || [];

  // 1. Tự động fetch dữ liệu từ API GET khi productId thay đổi
  useEffect(() => {
    if (!productId) {
      setCosts(INITIAL_COSTS);
      return;
    }

    let cancelled = false;

    async function fetchCostData() {
      try {
        setLoading(true);
        const res = await fetch(
          `/api/productCost?productID=${encodeURIComponent(String(productId))}`,
          { cache: "no-store" },
        );
        const result = await res.json();

        if (cancelled) return;

        if (result.success && result.data) {
          setCosts({
            design3d: sanitizeNumber(
              result.data.design3D ?? result.data.design3d,
              0,
            ),
            printing3d: sanitizeNumber(
              result.data.printing3D ?? result.data.printing3d,
              0,
            ),
            casting: sanitizeNumber(result.data.casting, 0),
            sanding: sanitizeNumber(result.data.sanding, 0),
            settinggem: sanitizeNumber(
              result.data.settingGem ?? result.data.settinggem,
              0,
            ),
            polishing: sanitizeNumber(result.data.polishing, 0),
            plating: sanitizeNumber(result.data.plating, 0),
            cpsxChung: sanitizeNumber(result.data.cpsxChung, 0),
            cpsxSp: sanitizeNumber(result.data.cpsxSp, 0),
            price: sanitizeNumber(result.data.price, 0),
          });
        } else {
          setCosts(INITIAL_COSTS);
        }
      } catch (error) {
        console.error("Error fetching product cost:", error);
        if (!cancelled) {
          setCosts(INITIAL_COSTS);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchCostData();

    return () => {
      cancelled = true;
    };
  }, [productId]);

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setCosts((prev) => ({
      ...prev,
      [name]: sanitizeNumber(value, 0),
    }));
  };

  // Tính toán tổng chi phí
  const totalProcessCost = roundDecimal(
    COST_SUM_KEYS.reduce((acc, key) => acc + sanitizeNumber(costs[key], 0), 0),
  );
  const totalSideCost = roundDecimal(
    sideStones.reduce(
      (acc: number, item: any) => acc + sanitizeNumber(item?.cost, 0),
      0,
    ),
  );
  const totalCenterCost = roundDecimal(
    centerStones.reduce(
      (acc: number, item: any) => acc + sanitizeNumber(item?.cost, 0),
      0,
    ),
  );
  const grandTotalCost = roundDecimal(
    totalSideCost + totalCenterCost + totalProcessCost,
  );

  // 2. Expose hàm saveData ra ngoài qua ref cho nút Save ở Footer
  useImperativeHandle(ref, () => ({
    async saveData() {
      if (!productId) {
        alert("Please select a product first!");
        return;
      }
      if (savingRef.current) return;

      savingRef.current = true;
      try {
        const payload = {
          productId: Number(productId),
          productID: Number(productId),
          design3D: sanitizeNumber(costs.design3d, 0),
          printing3D: sanitizeNumber(costs.printing3d, 0),
          casting: sanitizeNumber(costs.casting, 0),
          sanding: sanitizeNumber(costs.sanding, 0),
          settingGem: sanitizeNumber(costs.settinggem, 0),
          polishing: sanitizeNumber(costs.polishing, 0),
          plating: sanitizeNumber(costs.plating, 0),
          cpsxChung: sanitizeNumber(costs.cpsxChung, 0),
          cpsxSp: sanitizeNumber(costs.cpsxSp, 0),
          price: grandTotalCost,
        };

        const res = await fetch("/api/productCost", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        const result = await res.json();
        if (res.ok && result.success) {
          setCosts((prev) => ({ ...prev, price: grandTotalCost }));
          alert("Product cost saved successfully!");
        } else {
          alert(
            `Failed to save: ${result.message || result.error || "Unknown error"}`,
          );
        }
      } finally {
        savingRef.current = false;
      }
    },
  }));

  if (loading) {
    return (
      <div
        className={`flex items-center justify-center gap-2.5 rounded-3xl border border-white/60 bg-white/80 p-6 text-xs font-bold uppercase tracking-wider text-amber-800 backdrop-blur-2xl supports-backdrop-filter:bg-white/45 ${GLASS_EDGE}`}
      >
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
        <span>Loading cost data...</span>
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-white/60 bg-white/85 p-4 backdrop-blur-2xl backdrop-saturate-150 supports-backdrop-filter:bg-white/40 sm:p-6 ${GLASS_EDGE} space-y-6`}
    >
      {/* Lớp ánh sáng khuếch tán phủ mặt kính */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/65 via-white/10 to-amber-200/20"
      />

      <div className="relative space-y-6">
        {/* HEADER */}
        <div className="flex items-center gap-3 border-b border-white/60 pb-4">
          <div className="grid h-9 w-9 place-items-center rounded-xl border border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white shadow-[0_4px_14px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.7)]">
            <Calculator className="h-4.5 w-4.5" strokeWidth={2.25} />
          </div>
          <div>
            <h2 className="text-base font-bold uppercase tracking-tight text-gray-900">
              Manufacturing costs
            </h2>
            <p className="text-[11px] font-semibold text-amber-700/90">
              Process &amp; Overhead Breakdown
            </p>
          </div>
        </div>

        <div className="space-y-6">
          {/* 1. BẢNG PROCESS COST */}
          <div className={`overflow-hidden ${GLASS_PANEL}`}>
            <div className="border-b border-white/60 bg-amber-100/50 py-2.5 text-center text-xs font-bold uppercase tracking-wider text-amber-950 sm:text-sm">
              Process Cost
            </div>
            <table className="w-full border-collapse text-xs">
              <tbody className="divide-y divide-white/50">
                {LABOR_FIELDS.map(({ key, label }) => (
                  <tr
                    key={key}
                    className="transition-colors duration-200 hover:bg-white/35"
                  >
                    <td className="w-1/3 border-r border-white/50 bg-white/25 px-3.5 py-2.5 text-xs font-semibold text-gray-700 sm:text-sm">
                      {label}
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        name={key}
                        onKeyDown={blockExponentKeys}
                        value={costs[key] || ""}
                        onChange={handleChange}
                        placeholder="0"
                        className={GLASS_INPUT}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 2. BẢNG MANUFACTURING COSTS */}
          <div className={`overflow-hidden ${GLASS_PANEL}`}>
            <div className="border-b border-white/60 bg-amber-100/50 py-2.5 text-center text-xs font-bold uppercase tracking-wider text-amber-950 sm:text-sm">
              Manufacturing costs
            </div>
            <table className="w-full border-collapse text-xs">
              <tbody className="divide-y divide-white/50">
                {PRODUCTION_COST_FIELDS.map(({ key, label }) => (
                  <tr
                    key={key}
                    className="transition-colors duration-200 hover:bg-white/35"
                  >
                    <td className="w-1/3 border-r border-white/50 bg-white/25 px-3.5 py-2.5 text-xs font-semibold text-gray-700 sm:text-sm">
                      {label}
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        name={key}
                        onKeyDown={blockExponentKeys}
                        value={costs[key] || ""}
                        onChange={handleChange}
                        placeholder="0"
                        className={GLASS_INPUT}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 3. BẢNG TOTAL */}
          <div className="relative overflow-hidden rounded-2xl border border-amber-300/80 bg-linear-to-r from-amber-200/55 via-amber-100/55 to-white/65 backdrop-blur-md shadow-[0_8px_24px_rgba(245,158,11,0.16),inset_0_1px_0_rgba(255,255,255,0.9)]">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-4 top-0 h-1/2 rounded-b-full bg-linear-to-b from-white/45 to-transparent"
            />
            <table className="relative w-full border-collapse text-xs">
              <tbody>
                <tr>
                  <td className="w-1/3 border-r border-amber-300/60 bg-amber-300/35 px-4 py-3.5 align-middle font-extrabold uppercase tracking-wider text-amber-950">
                    <div className="flex items-center gap-2">
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg border border-white/60 bg-linear-to-b from-amber-300 to-amber-500 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]">
                        <DollarSign className="h-3.5 w-3.5" strokeWidth={2.5} />
                      </span>
                      <div className="leading-tight">
                        <span>Total</span>
                        <span className="block text-[10px] font-semibold normal-case tracking-normal text-amber-900/75">
                          Stones + Process
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-right align-middle font-mono text-base font-extrabold text-amber-800 sm:text-lg">
                    {grandTotalCost.toLocaleString("vi-VN")}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
});

ProductionCostForm.displayName = "ProductionCostForm";
export default ProductionCostForm;
