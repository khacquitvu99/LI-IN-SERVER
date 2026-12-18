"use client";

import React, { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import {
  GlassPanel,
  GlassCell,
  GlassInput,
  getMinDateTimeLocal,
} from "@/components/ui/glass";

interface PlatingProps {
  data: any;
  onChange: React.Dispatch<React.SetStateAction<any>>;
}

export default function Plating({ data, onChange }: PlatingProps) {
  const searchParams = useSearchParams();
  const productId =
    searchParams.get("productId") || searchParams.get("productID");

  const [loading, setLoading] = useState(false);

  // Fetch dữ liệu từ SQL qua API
  useEffect(() => {
    if (!productId) return;

    let cancelled = false; // bỏ qua kết quả của request cũ khi đổi sản phẩm

    async function fetchPlatingData() {
      try {
        setLoading(true);
        const res = await fetch(`/api/plating?productId=${productId}`);
        const resData = await res.json();
        if (cancelled) return;

        const listData = Array.isArray(resData)
          ? resData
          : resData.plating || [];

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
            platingIMG: item.platingIMG || "",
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
            platingIMG: "",
          }));
        }
      } catch (error) {
        if (cancelled) return;
        console.error("Error fetching plating data:", error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchPlatingData();
    return () => {
      cancelled = true;
    };
  }, [productId, onChange]);

  const handleChangeField = (field: string, value: any) => {
    onChange((prev: any) => ({ ...prev, [field]: value }));
  };

  return (
    <GlassPanel
      id="plating"
      loading={loading}
      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
    >
      <GlassCell label="Employee Name" htmlFor="plating-name" loading={loading}>
        <GlassInput
          id="plating-name"
          type="text"
          value={data.employName || ""}
          onChange={(e) => handleChangeField("employName", e.target.value)}
          placeholder="Enter employee name..."
          loading={loading}
        />
      </GlassCell>

      <GlassCell label="Time" htmlFor="plating-time">
        <GlassInput
          id="plating-time"
          type="datetime-local"
          mono
          value={data.time || ""}
          min={getMinDateTimeLocal()}
          onChange={(e) => handleChangeField("time", e.target.value)}
          loading={loading}
        />
      </GlassCell>
    </GlassPanel>
  );
}
