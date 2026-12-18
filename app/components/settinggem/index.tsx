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

interface SettingProps {
  data: any;
  onChange: React.Dispatch<React.SetStateAction<any>>;
}

export default function SetingStone({ data, onChange }: SettingProps) {
  const searchParams = useSearchParams();
  const productId =
    searchParams.get("productId") || searchParams.get("productID");

  const [loading, setLoading] = useState(false);

  // Tự động load dữ liệu từ SQL qua API
  useEffect(() => {
    if (!productId) return;

    let cancelled = false; // bỏ qua kết quả của request cũ khi đổi sản phẩm

    async function fetchSettingData() {
      try {
        setLoading(true);
        const res = await fetch(`/api/settingGem?productId=${productId}`);
        const resData = await res.json();
        if (cancelled) return;

        const listData = Array.isArray(resData)
          ? resData
          : resData.settingGem || resData.setting || [];

        if (listData.length > 0) {
          // Đã có dữ liệu trong DB: đổ lên form
          const item = listData[0];
          onChange((prev: any) => ({
            ...prev,
            productId: String(item.productID || productId),
            employName: item.employName || "",
            time: item.time
              ? new Date(item.time).toISOString().slice(0, 16)
              : "",
            gemWeight: item.gemWeight != null ? Number(item.gemWeight) : 0,
            receivedWeight:
              item.receivedWeight != null ? Number(item.receivedWeight) : 0,
            finishWeight:
              item.finishWeight != null ? Number(item.finishWeight) : 0,
            filingDustWeight:
              item.filingDustWeight != null ? Number(item.filingDustWeight) : 0,
            gemLossWeight: item.gemLoss != null ? Number(item.gemLoss) : 0,
            settingIMG: item.settingIMG || "",
          }));
        } else {
          // Chưa có dữ liệu: reset form nhưng BẮT BUỘC gán productId để cho phép thêm mới
          onChange((prev: any) => ({
            ...prev,
            productId: String(productId),
            employName: "",
            time: "",
            gemWeight: 0,
            receivedWeight: 0,
            finishWeight: 0,
            lossWeight: 0,
            filingDustWeight: 0,
            gemLossWeight: 0,
            settingIMG: "",
          }));
        }
      } catch (error) {
        if (cancelled) return;
        console.error("Error fetching settinggem data:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchSettingData();
    return () => {
      cancelled = true;
    };
  }, [productId, onChange]);

  const handleChange = (field: string, value: any) => {
    onChange((prev: any) => ({ ...prev, [field]: value }));
  };

  return (
    <GlassPanel id="setting" loading={loading} className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <GlassCell label="Employee Name" htmlFor="setting-name" loading={loading}>
          <GlassInput
            id="setting-name"
            type="text"
            value={data?.employName || ""}
            onChange={(e) => handleChange("employName", e.target.value)}
            placeholder="Enter employee name..."
            loading={loading}
          />
        </GlassCell>

        <GlassCell label="Time" htmlFor="setting-time">
          <GlassInput
            id="setting-time"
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
        <GlassCell label="Gem Weight (ct)" htmlFor="setting-gem">
          <GlassNumberInput
            id="setting-gem"
            value={data?.gemWeight}
            onValueChange={(n) => handleChange("gemWeight", n)}
            loading={loading}
          />
        </GlassCell>

        <GlassCell label="Received Weight (gr)" htmlFor="setting-received">
          <GlassNumberInput
            id="setting-received"
            value={data?.receivedWeight}
            onValueChange={(n) => handleChange("receivedWeight", n)}
            loading={loading}
          />
        </GlassCell>

        <GlassCell label="Finished Weight (gr)" htmlFor="setting-finished">
          <GlassNumberInput
            id="setting-finished"
            value={data?.finishWeight}
            onValueChange={(n) => handleChange("finishWeight", n)}
            loading={loading}
          />
        </GlassCell>

        <GlassCell label="Filing Dust Weight (gr)" htmlFor="setting-dust">
          <GlassNumberInput
            id="setting-dust"
            value={data?.filingDustWeight}
            onValueChange={(n) => handleChange("filingDustWeight", n)}
            loading={loading}
          />
        </GlassCell>

        <GlassCell label="Gem Loss (pcs)" htmlFor="setting-gemloss" tone="danger">
          <GlassNumberInput
            id="setting-gemloss"
            tone="danger"
            value={data?.gemLossWeight}
            onValueChange={(n) => handleChange("gemLossWeight", n)}
            loading={loading}
          />
        </GlassCell>
      </div>
    </GlassPanel>
  );
}
