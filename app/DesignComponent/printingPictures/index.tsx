"use client";

// Đặt tại: DesignComponent/printingPictures.tsx
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, Image as ImageIcon } from "lucide-react";
import PictureFrame from "@/DesignComponent/pictureFrame";

interface PrintingPicturesProps {
  productId?: number | string;
  productData?: any;
}

type Field = "renderIMG" | "processImage" | "gemPosition";

interface Row {
  productID: number;
  designer: string;
  completedAt: string;
  renderIMG: string[];
  processImage: string[];
  gemPosition: string[];
}

/* ---- Các lớp dùng chung cho hiệu ứng Liquid Glass (đồng bộ Sidebar) ---- */
const GLASS_EDGE =
  "shadow-[0_8px_32px_rgba(120,80,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.25)]";

const GLASS_NOTICE = `relative overflow-hidden rounded-3xl border border-white/60 bg-white/80 p-5 backdrop-blur-2xl backdrop-saturate-150 supports-backdrop-filter:bg-white/40 ${GLASS_EDGE}`;

const splitList = (raw: unknown) =>
  String(raw ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s && s !== "null" && s !== "undefined");

async function saveRow(row: Row) {
  const res = await fetch("/api/DsProcess", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...row,
      renderIMG: row.renderIMG.join(","),
      processImage: row.processImage.join(","),
      gemPosition: row.gemPosition.join(","),
      clearEmpty: true,
    }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || `HTTP ${res.status}`);
  }
}

export default function PrintingPictures({
  productId,
  productData,
}: PrintingPicturesProps) {
  const searchParams = useSearchParams();
  const id = Number(
    productId || searchParams.get("productId") || searchParams.get("productID"),
  );

  const [row, setRow] = useState<Row | null>(null);
  const [error, setError] = useState("");
  const rowRef = useRef<Row | null>(null);
  const queueRef = useRef<Promise<void>>(Promise.resolve());

  // Tải ảnh đã lưu trong DsProcessing
  useEffect(() => {
    rowRef.current = null;
    setRow(null);
    setError("");
    if (!id) return;
    let cancelled = false;

    const load = async () => {
      try {
        await queueRef.current; // chờ lưu xong rồi mới đọc
        const res = await fetch(`/api/DsProcess?productID=${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        if (cancelled) return;

        const saved = data.DsProcessing?.[0];
        rowRef.current = {
          productID: id,
          designer: saved?.designer || "",
          completedAt: saved?.completedAt || "",
          renderIMG: splitList(saved?.renderIMG),
          processImage: splitList(saved?.processImage),
          gemPosition: splitList(saved?.gemPosition),
        };
        setRow(rowRef.current);
      } catch (e: any) {
        if (!cancelled) setError(e.message);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // Cập nhật màn hình rồi lưu lần lượt vào DsProcessing
  const change = (field: Field, update: (list: string[]) => string[]) => {
    const current = rowRef.current;
    if (!current || current.productID !== id) return;

    const next = { ...current, [field]: update(current[field]) };
    rowRef.current = next;
    setRow(next);
    queueRef.current = queueRef.current
      .then(() => saveRow(next))
      .catch((e: Error) => alert(`Lưu ảnh thất bại: ${e.message}`));
  };

  const add = (field: Field, path: string) =>
    change(field, (list) => (list.includes(path) ? list : [...list, path]));

  if (!id) {
    return (
      <div className={GLASS_NOTICE}>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/65 via-white/10 to-amber-200/20"
        />
        <div className="relative flex items-center justify-center gap-2.5 text-xs font-semibold italic text-gray-600">
          <ImageIcon className="h-4 w-4 text-amber-600" />
          <span>Chọn một sản phẩm trong danh sách để xem ảnh.</span>
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="relative overflow-hidden rounded-3xl border border-red-200/80 bg-red-50/75 p-5 text-xs font-semibold text-red-700 backdrop-blur-2xl shadow-[0_8px_24px_rgba(220,38,38,0.12),inset_0_1px_0_rgba(255,255,255,0.85)]">
        <div className="flex items-center justify-center gap-2">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>Không tải được ảnh: {error}</span>
        </div>
      </div>
    );
  }
  if (!row || row.productID !== id) {
    return (
      <div className={GLASS_NOTICE}>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/65 via-white/10 to-amber-200/20"
        />
        <div className="relative flex items-center justify-center gap-2.5 text-xs font-semibold italic text-amber-800">
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
          <span>Đang tải ảnh...</span>
        </div>
      </div>
    );
  }

  return (
    <PictureFrame
      key={id}
      designTitle="Process Image"
      productOriginalImages={splitList(productData?.image)}
      productProcessImages={row.renderIMG}
      designImages={row.processImage}
      onUploadSuccess={(_url, _meta, path) => add("renderIMG", path)}
      onDesignUploadSuccess={(_url, _meta, path) => add("processImage", path)}
      onRemoveExistingImage={(name, meta) =>
        change(
          meta.section === "design" ? "processImage" : "renderIMG",
          (list) => list.filter((item) => item !== name),
        )
      }
    />
  );
}
