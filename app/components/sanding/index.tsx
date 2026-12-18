"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  GlassPanel,
  GlassCell,
  GlassInput,
  GlassNumberInput,
  getMinDateTimeLocal,
} from "@/components/ui/glass";

interface SandingProps {
  data: any;
  onChange: React.Dispatch<React.SetStateAction<any>>;
}

const WEIGHT_FIELDS = [
  "receivedWeight",
  "solderWeight",
  "filingDustWeight",
  "finishWeight",
];

export default function Sanding({ data, onChange }: SandingProps) {
  const searchParams = useSearchParams();
  const productId =
    searchParams.get("productId") || searchParams.get("productID");
  const [loading, setLoading] = useState(false);

  // Tự động load dữ liệu hoặc reset khi đổi sản phẩm
  useEffect(() => {
    if (!productId) return;

    let cancelled = false; // bỏ qua kết quả của request cũ khi đổi sản phẩm

    const emptyForm = {
      productId,
      employName: "",
      time: "",
      receivedWeight: 0,
      solderWeight: 0,
      filingDustWeight: 0,
      finishWeight: 0,
      lossWeight: 0,
      sandingIMG: "", // xóa ảnh của sản phẩm trước
    };

    async function fetchSandingData() {
      try {
        setLoading(true);
        const res = await fetch(`/api/sanding?productId=${productId}`);
        const resData = await res.json();
        if (cancelled) return;

        const listData = Array.isArray(resData)
          ? resData
          : resData.sanding || [];

        if (listData.length > 0) {
          const item = listData[0];
          onChange((prev: any) => ({
            ...prev,
            productId: String(item.productID || productId),
            employName: item.employName || "",
            time: item.time
              ? new Date(item.time).toISOString().slice(0, 16)
              : "",
            receivedWeight:
              item.receivedWeight != null ? Number(item.receivedWeight) : 0,
            solderWeight:
              item.solderWeight != null ? Number(item.solderWeight) : 0,
            filingDustWeight:
              item.filingDustWeight != null ? Number(item.filingDustWeight) : 0,
            finishWeight:
              item.finishWeight != null ? Number(item.finishWeight) : 0,
            lossWeight: item.lossWeight != null ? Number(item.lossWeight) : 0,
            sandingIMG: item.sandingIMG || "",
          }));
        } else {
          onChange((prev: any) => ({ ...prev, ...emptyForm }));
        }
      } catch (error) {
        if (cancelled) return;
        console.error("Error fetching sanding data:", error);
        // Lỗi kết nối: cũng reset form về trắng
        onChange((prev: any) => ({ ...prev, ...emptyForm }));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchSandingData();
    return () => {
      cancelled = true;
    };
  }, [productId, onChange]);

  const handleChange = (field: string, value: any) => {
    onChange((prev: any) => {
      const updated = { ...prev, [field]: value };

      // Loss = (Received + Solder) - (FilingDust + Finished)
      if (WEIGHT_FIELDS.includes(field)) {
        const rec = Number(updated.receivedWeight) || 0;
        const sol = Number(updated.solderWeight) || 0;
        const dust = Number(updated.filingDustWeight) || 0;
        const fin = Number(updated.finishWeight) || 0;
        updated.lossWeight = Number((rec + sol - (dust + fin)).toFixed(3));
      }

      return updated;
    });
  };

  return (
    <GlassPanel loading={loading} className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <GlassCell label="Employee Name" htmlFor="sanding-name" loading={loading}>
          <GlassInput
            id="sanding-name"
            type="text"
            value={data?.employName || ""}
            onChange={(e) => handleChange("employName", e.target.value)}
            placeholder="Enter employee name..."
            loading={loading}
          />
        </GlassCell>

        <GlassCell label="Time" htmlFor="sanding-time">
          <GlassInput
            id="sanding-time"
            type="datetime-local"
            mono
            value={data?.time || ""}
            min={getMinDateTimeLocal()}
            onChange={(e) => handleChange("time", e.target.value)}
            loading={loading}
          />
        </GlassCell>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <GlassCell label="Received Weight (gr)" htmlFor="sanding-received">
          <GlassNumberInput
            id="sanding-received"
            value={data?.receivedWeight}
            onValueChange={(n) => handleChange("receivedWeight", n)}
            loading={loading}
          />
        </GlassCell>

        <GlassCell label="Solder Weight (gr)" htmlFor="sanding-solder">
          <GlassNumberInput
            id="sanding-solder"
            value={data?.solderWeight}
            onValueChange={(n) => handleChange("solderWeight", n)}
            loading={loading}
          />
        </GlassCell>

        <GlassCell label="Filing Dust Weight (gr)" htmlFor="sanding-dust">
          <GlassNumberInput
            id="sanding-dust"
            value={data?.filingDustWeight}
            onValueChange={(n) => handleChange("filingDustWeight", n)}
            loading={loading}
          />
        </GlassCell>

        <GlassCell label="Finished Weight (gr)" htmlFor="sanding-finished">
          <GlassNumberInput
            id="sanding-finished"
            value={data?.finishWeight}
            onValueChange={(n) => handleChange("finishWeight", n)}
            loading={loading}
          />
        </GlassCell>

        <GlassCell label="Loss Weight (gr)" htmlFor="sanding-loss" tone="danger">
          <GlassNumberInput
            id="sanding-loss"
            tone="danger"
            readOnly
            value={data?.lossWeight}
            loading={loading}
          />
        </GlassCell>
      </div>
    </GlassPanel>
  );
}
