"use client";

import React, { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import type { PrintingProgress } from "@/types";
import {
  GlassPanel,
  GlassSectionTitle,
  GlassInput,
  GLASS_TABLE_WRAP,
  GLASS_TH,
} from "@/components/ui/glass";

export default function PrintingCNC() {
  const searchParams = useSearchParams();
  const productId =
    searchParams.get("productId") || searchParams.get("productID");

  // State quản lý danh sách In 3D / CNC
  const [technicians, setTechnicians] = useState<PrintingProgress[]>([
    { printingid: 1, technician: "", completedAt: "" },
  ]);
  const [loading, setLoading] = useState(false);

  // Tự động load dữ liệu từ SQL qua API
  useEffect(() => {
    if (!productId) return;

    let cancelled = false; // bỏ qua kết quả của request cũ khi đổi sản phẩm

    async function fetchPrintingData() {
      try {
        setLoading(true);
        const res = await fetch(`/api/printing?productId=${productId}`);
        const data = await res.json();
        if (cancelled) return;

        const listData = Array.isArray(data) ? data : data.printing || [];

        if (listData.length > 0) {
          const mappedRows = listData.map((item: any, index: number) => ({
            printingid: Number(item.printingID || index + 1),
            technician: item.technician || "",
            // "YYYY-MM-DDTHH:mm" để hiển thị chuẩn trong datetime-local
            completedAt: item.completedAt
              ? new Date(item.completedAt).toISOString().slice(0, 16)
              : "",
          }));
          setTechnicians(mappedRows);
        }
      } catch (error) {
        if (cancelled) return;
        console.error("Error fetching printing data:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchPrintingData();
    return () => {
      cancelled = true;
    };
  }, [productId]);

  const handleTechnicianChange = (
    id: number,
    field: keyof PrintingProgress,
    value: string,
  ) => {
    setTechnicians((rows) =>
      rows.map((item) =>
        item.printingid === id ? { ...item, [field]: value } : item,
      ),
    );
  };

  return (
    <GlassPanel loading={loading}>
      <GlassSectionTitle loading={loading}>
        3D Printing / CNC Progress
      </GlassSectionTitle>

      <div className={GLASS_TABLE_WRAP}>
        <table className="w-full text-left text-sm text-amber-950">
          <thead>
            <tr>
              <th className={GLASS_TH}>Technician</th>
              <th className={GLASS_TH}>Completed At</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/60">
            {technicians.map((item) => (
              <tr
                key={item.printingid}
                className="transition-colors duration-300 hover:bg-amber-100/30"
              >
                <td className="px-2 py-2">
                  <GlassInput
                    type="text"
                    aria-label="Technician"
                    value={item.technician}
                    onChange={(e) =>
                      handleTechnicianChange(
                        item.printingid,
                        "technician",
                        e.target.value,
                      )
                    }
                    placeholder="Enter technician name"
                    loading={loading}
                  />
                </td>
                <td className="px-2 py-2">
                  <GlassInput
                    type="datetime-local"
                    aria-label="Completed at"
                    mono
                    value={item.completedAt}
                    onChange={(e) =>
                      handleTechnicianChange(
                        item.printingid,
                        "completedAt",
                        e.target.value,
                      )
                    }
                    loading={loading}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </GlassPanel>
  );
}
