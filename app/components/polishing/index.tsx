"use client";

import React, { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  GlassPanel,
  GlassCell,
  GlassInput,
  GlassNumberInput,
  getMinDateTimeLocal,
} from "@/components/ui/glass";

interface PolishingProps {
  data: any;
  onChange: React.Dispatch<React.SetStateAction<any>>;
}

export default function Polishing({ data, onChange }: PolishingProps) {
  const searchParams = useSearchParams();
  const productId =
    searchParams.get("productId") || searchParams.get("productID");

  const [loading, setLoading] = useState(false);

  // Tự động load dữ liệu từ SQL qua API
  useEffect(() => {
    if (!productId) return;

    let cancelled = false; // bỏ qua kết quả của request cũ khi đổi sản phẩm

    async function fetchPolishingData() {
      try {
        setLoading(true);
        const res = await fetch(`/api/polishing?productId=${productId}`);
        const resData = await res.json();
        if (cancelled) return;

        const listData = Array.isArray(resData)
          ? resData
          : resData.polishing || [];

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
            finishWeight:
              item.finishWeight != null ? Number(item.finishWeight) : 0,
            lossWeight: item.lossWeight != null ? Number(item.lossWeight) : 0,
            filingDustWeight:
              item.filingDustWeight != null ? Number(item.filingDustWeight) : 0,
            // Trước đây gemLoss không được nạp lại từ DB dù API vẫn lưu GemLoss
            gemLoss: item.gemLoss != null ? Number(item.gemLoss) : 0,
            polishingIMG: item.polishingIMG || "",
          }));
        } else {
          // Chưa có dữ liệu: reset form nhưng giữ productId để cho phép Insert mới
          onChange((prev: any) => ({
            ...prev,
            productId: String(productId),
            employName: "",
            time: "",
            receivedWeight: 0,
            finishWeight: 0,
            lossWeight: 0,
            filingDustWeight: 0,
            gemLoss: 0, // trước đây không reset nên dính giá trị của sản phẩm trước
            polishingIMG: "",
          }));
        }
      } catch (error) {
        if (cancelled) return;
        console.error("Error fetching polishing data:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchPolishingData();
    return () => {
      cancelled = true;
    };
  }, [productId, onChange]);

  const handleChangeField = (field: string, value: any) => {
    onChange((prev: any) => {
      const updated = { ...prev, [field]: value };

      // Luôn tính lại lossWeight từ received và finish
      const rec = Number(updated.receivedWeight) || 0;
      const fin = Number(updated.finishWeight) || 0;
      const loss = rec - fin;
      updated.lossWeight = loss > 0 ? Number(loss.toFixed(3)) : 0;

      return updated;
    });
  };

  const rawLoss =
    (Number(data.receivedWeight) || 0) - (Number(data.finishWeight) || 0);
  const weightLoss = rawLoss > 0 ? Number(rawLoss.toFixed(3)) : 0;

  return (
    <GlassPanel loading={loading} className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <GlassCell label="Employee Name" htmlFor="polishing-name" loading={loading}>
          <GlassInput
            id="polishing-name"
            type="text"
            value={data.employName || ""}
            onChange={(e) => handleChangeField("employName", e.target.value)}
            placeholder="Enter employee name..."
            loading={loading}
          />
        </GlassCell>

        <GlassCell label="Time" htmlFor="polishing-time">
          <GlassInput
            id="polishing-time"
            type="datetime-local"
            mono
            value={data.time || ""}
            min={getMinDateTimeLocal()}
            onChange={(e) => handleChangeField("time", e.target.value)}
            loading={loading}
          />
        </GlassCell>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <GlassCell label="Received Weight (gr)" htmlFor="polishing-received">
          <GlassNumberInput
            id="polishing-received"
            value={data.receivedWeight}
            onValueChange={(n) => handleChangeField("receivedWeight", n)}
            loading={loading}
          />
        </GlassCell>

        <GlassCell label="Finished Weight (gr)" htmlFor="polishing-finished">
          <GlassNumberInput
            id="polishing-finished"
            value={data.finishWeight}
            onValueChange={(n) => handleChangeField("finishWeight", n)}
            loading={loading}
          />
        </GlassCell>

        <GlassCell label="Weight Loss (gr)" htmlFor="polishing-loss" tone="danger">
          <GlassNumberInput
            id="polishing-loss"
            tone="danger"
            readOnly
            value={weightLoss}
            loading={loading}
          />
        </GlassCell>

        <GlassCell label="Gem Loss (pcs)" htmlFor="polishing-gemloss" tone="danger">
          <GlassNumberInput
            id="polishing-gemloss"
            tone="danger"
            value={data.gemLoss}
            onValueChange={(n) => handleChangeField("gemLoss", n)}
            loading={loading}
          />
        </GlassCell>
      </div>
    </GlassPanel>
  );
}
