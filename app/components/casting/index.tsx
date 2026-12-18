"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  GlassPanel,
  GlassCell,
  GlassInput,
  GlassNumberInput,
  getMinDateTimeLocal,
} from "@/components/ui/glass";

interface CastingProps {
  data: any;
  onChange: React.Dispatch<React.SetStateAction<any>>;
}

// Tên key `losstWeight` (có chữ t) khớp với API /api/casting, không đổi
const emptyCasting = (productId: string) => ({
  productId,
  employName: "",
  time: "",
  receivedWeight: 0,
  finishWeight: 0,
  losstWeight: 0,
  castingIMG: "", // xóa ảnh của sản phẩm trước
});

export default function Casting({ data, onChange }: CastingProps) {
  const searchParams = useSearchParams();
  const productId =
    searchParams.get("productId") || searchParams.get("productID");

  const [loading, setLoading] = useState(false);

  // Tự động load dữ liệu hoặc reset khi đổi sản phẩm
  useEffect(() => {
    if (!productId) return;

    let cancelled = false; // bỏ qua kết quả của request cũ khi đổi sản phẩm

    async function fetchCastingData() {
      try {
        setLoading(true);
        const res = await fetch(`/api/casting?productId=${productId}`);
        const result = await res.json();
        if (cancelled) return;

        const listData = Array.isArray(result) ? result : result.casting || [];

        if (listData.length > 0) {
          const item = listData[0];
          onChange({
            productId,
            employName: item.employName || "",
            time: item.time
              ? new Date(item.time).toISOString().slice(0, 16)
              : "",
            receivedWeight:
              item.receivedWeight != null ? Number(item.receivedWeight) : 0,
            finishWeight:
              item.finishWeight != null ? Number(item.finishWeight) : 0,
            losstWeight:
              item.losstWeight != null ? Number(item.losstWeight) : 0,
            castingIMG: item.castingIMG || "",
          });
        } else {
          onChange(emptyCasting(productId as string));
        }
      } catch (error) {
        if (cancelled) return;
        console.error("Error fetching casting data:", error);
        onChange(emptyCasting(productId as string));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchCastingData();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  const handleInputChange = (field: string, value: any) => {
    onChange((prev: any) => {
      const next = {
        ...prev,
        productId: productId || prev.productId,
        [field]: value,
      };
      // Loss = Received - Finished. Trước đây ô này chỉ hiển thị mà không ghi
      // vào state nên losstWeight luôn được lưu là 0.
      if (field === "receivedWeight" || field === "finishWeight") {
        const loss =
          (Number(next.receivedWeight) || 0) - (Number(next.finishWeight) || 0);
        next.losstWeight = Number(loss.toFixed(3));
      }
      return next;
    });
  };

  const loss = Number(
    (
      (Number(data.receivedWeight) || 0) - (Number(data.finishWeight) || 0)
    ).toFixed(3),
  );

  return (
    <GlassPanel loading={loading} className="space-y-3">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <GlassCell label="Employee Name" htmlFor="casting-name" loading={loading}>
          <GlassInput
            id="casting-name"
            type="text"
            value={data.employName || ""}
            onChange={(e) => handleInputChange("employName", e.target.value)}
            placeholder="Enter name..."
            loading={loading}
          />
        </GlassCell>

        <GlassCell label="Time" htmlFor="casting-time">
          <GlassInput
            id="casting-time"
            type="datetime-local"
            mono
            min={getMinDateTimeLocal()}
            value={data.time || ""}
            onChange={(e) => handleInputChange("time", e.target.value)}
            loading={loading}
          />
        </GlassCell>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <GlassCell label="Received Weight (gr)" htmlFor="casting-received">
          <GlassNumberInput
            id="casting-received"
            value={data.receivedWeight}
            onValueChange={(n) => handleInputChange("receivedWeight", n)}
            loading={loading}
          />
        </GlassCell>

        <GlassCell label="Finished Weight (gr)" htmlFor="casting-finished">
          <GlassNumberInput
            id="casting-finished"
            value={data.finishWeight}
            onValueChange={(n) => handleInputChange("finishWeight", n)}
            loading={loading}
          />
        </GlassCell>

        <GlassCell label="Loss Weight (gr)" htmlFor="casting-loss" tone="danger">
          <GlassNumberInput
            id="casting-loss"
            tone="danger"
            readOnly
            value={loss}
            loading={loading}
          />
        </GlassCell>
      </div>
    </GlassPanel>
  );
}
