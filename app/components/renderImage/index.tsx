"use client";

import React, { useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { RenderFrameProps } from "@/types";
import {
  Image as ImageIcon,
  ZoomIn,
  ZoomOut,
  Download,
  X,
  RotateCcw,
} from "lucide-react";
import { cx } from "@/components/ui/glass";

/**
 * RenderFrame – khung ảnh kính, hiển thị ảnh render từ DB.DsProcessing.
 * Có: xem phóng to (lightbox + zoom), tải ảnh về.
 *
 *   <RenderFrame productId={productId} />
 *   <RenderFrame src="/api/images?path=..." />
 *   <RenderFrame productId={productId} size={200} fileName="SP001-render" />
 */
const DS_ROUTE = "/api/DsProcess";
const IMAGE_FIELD = "renderIMG"; // tên cột ảnh render trong DsProcessing
const RENDER_FOLDER = "db.DsProcessing/RenderIMG"; // cùng thư mục PictureFrame dùng

const isRemote = (v: string) => /^https?:\/\//i.test(v);

// Giá trị trong DB (tên file, đường dẫn hoặc URL /api/images) → đường dẫn file
function toMediaPath(value: string, folder = ""): string {
  const text = value.trim();
  const query = text.indexOf("?path=");
  if (query === -1 && isRemote(text)) return text;

  let path =
    query !== -1
      ? text.slice(query + 6)
      : text.replace(/^\/+/, "").replace(/^api\/images\//, "");
  try {
    path = decodeURIComponent(path);
  } catch {
    // tên file có ký tự % thì giữ nguyên
  }
  // DB chỉ lưu tên file → ghép thư mục vào
  return folder && path && !/[\\/]/.test(path) ? `${folder}/${path}` : path;
}

const toImageSrc = (path: string) =>
  !path || isRemote(path)
    ? path
    : `/api/images?path=${encodeURIComponent(path)}`;

// URL remote / data / blob giữ nguyên; còn lại đi qua /api/images?path=
const normalizeSrc = (v: string) => {
  const value = v.trim();
  if (!value) return "";
  if (/^(data:|blob:)/i.test(value)) return value;
  return toImageSrc(toMediaPath(value, RENDER_FOLDER));
};

// Kính cho nút nhỏ nằm trên ảnh
const OVERLAY_BTN =
  "pointer-events-auto grid h-7 w-7 cursor-pointer place-items-center rounded-xl border border-white/60 bg-white/70 text-amber-700 backdrop-blur-md transition-all duration-300 hover:bg-white/90 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/40";
// Nút trong thanh công cụ lightbox
const TOOL_BTN =
  "grid h-9 w-9 cursor-pointer place-items-center rounded-xl text-amber-900 transition-all duration-300 hover:bg-white/70 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/40";

export default function RenderFrame({
  productId,
  src,
  alt = "Render image",
  size = 144,
  fileName = "render",
  className = "",
}: RenderFrameProps) {
  const [fetched, setFetched] = useState("");
  const [error, setError] = useState(false);
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(1);

  // Lấy ảnh render từ DsProcessing theo productId
  useEffect(() => {
    if (src || !productId) {
      setFetched("");
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${DS_ROUTE}?productId=${productId}`);
        const json = await res.json();
        const list: any[] = Array.isArray(json)
          ? json
          : (Object.values(json).find(Array.isArray) as any[]) || [];
        const img = list[0]?.[IMAGE_FIELD];
        // cột chứa nhiều ảnh cách nhau dấu phẩy -> lấy ảnh đầu
        if (!cancelled)
          setFetched(img ? normalizeSrc(String(img).split(",")[0]) : "");
      } catch {
        if (!cancelled) setFetched("");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [productId, src]);

  const url = src ? normalizeSrc(src) : fetched;

  useEffect(() => setError(false), [url]);

  const close = useCallback(() => {
    setOpen(false);
    setZoom(1);
  }, []);

  // Esc để đóng, +/- để zoom
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "+" || e.key === "=") setZoom((z) => Math.min(z + 0.25, 5));
      if (e.key === "-") setZoom((z) => Math.max(z - 0.25, 0.5));
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, close]);

  const download = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!url) return;
    try {
      const res = await fetch(url);
      const blob = await res.blob();
      const ext = (blob.type.split("/")[1] || "png").replace("jpeg", "jpg");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${fileName}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(a.href);
    } catch {
      window.open(url, "_blank"); // fallback
    }
  };

  const hasImage = !!url && !error;

  return (
    <>
      {/* ===== Khung ảnh ===== */}
      <div
        style={{ width: size, height: size }}
        className={cx(
          "group relative shrink-0 overflow-hidden rounded-2xl border border-white/70 bg-white/55 p-1.5",
          "shadow-[0_4px_16px_rgba(120,80,0,0.10),inset_0_1px_0_rgba(255,255,255,0.9)]",
          className,
        )}
      >
        {hasImage ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={url}
              alt={alt}
              loading="lazy"
              onError={() => setError(true)}
              onClick={() => setOpen(true)}
              className="h-full w-full cursor-zoom-in rounded-xl object-contain"
            />
            <div className="pointer-events-none absolute inset-x-1.5 bottom-1.5 flex justify-end gap-1 rounded-b-xl bg-linear-to-t from-amber-950/35 to-transparent p-1.5 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-within:opacity-100">
              <button
                type="button"
                title="Phóng to"
                aria-label="Phóng to"
                onClick={() => setOpen(true)}
                className={OVERLAY_BTN}
              >
                <ZoomIn size={14} />
              </button>
              <button
                type="button"
                title="Tải xuống"
                aria-label="Tải xuống"
                onClick={download}
                className={cx(
                  OVERLAY_BTN,
                  "border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white hover:from-amber-300 hover:to-amber-600",
                )}
              >
                <Download size={14} />
              </button>
            </div>
          </>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-1 rounded-xl bg-white/30 text-amber-700/45">
            <ImageIcon size={Math.max(24, size / 3)} strokeWidth={1.5} />
            <span className="text-[11px] font-semibold">No Image</span>
          </div>
        )}
      </div>

      {/* ===== Lightbox ===== */}
      {open &&
        hasImage &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={fileName}
            className="fixed inset-0 z-9999 flex flex-col bg-amber-950/70 backdrop-blur-md"
            onClick={close}
          >
            {/* Thanh công cụ kính */}
            <div
              className="relative mx-3 mt-3 flex items-center justify-between gap-3 overflow-hidden rounded-3xl border border-white/60 bg-white/70 px-4 py-2 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_8px_32px_rgba(0,0,0,0.25),inset_0_1px_0_rgba(255,255,255,0.9)]"
              onClick={(e) => e.stopPropagation()}
            >
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 bg-linear-to-br from-white/60 via-white/5 to-amber-200/20"
              />
              <span
                aria-hidden
                className="pointer-events-none absolute inset-x-8 bottom-0 h-px bg-linear-to-r from-transparent via-amber-400/70 to-transparent"
              />
              <span className="relative truncate text-sm font-extrabold uppercase tracking-wide text-amber-950">
                {fileName}
              </span>
              <div className="relative flex items-center gap-1">
                <button
                  type="button"
                  title="Thu nhỏ (-)"
                  aria-label="Thu nhỏ"
                  onClick={() => setZoom((z) => Math.max(z - 0.25, 0.5))}
                  className={TOOL_BTN}
                >
                  <ZoomOut size={18} />
                </button>
                <span className="w-12 text-center text-xs font-bold tabular-nums text-amber-800">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  title="Phóng to (+)"
                  aria-label="Phóng to"
                  onClick={() => setZoom((z) => Math.min(z + 0.25, 5))}
                  className={TOOL_BTN}
                >
                  <ZoomIn size={18} />
                </button>
                <button
                  type="button"
                  title="Đặt lại"
                  aria-label="Đặt lại"
                  onClick={() => setZoom(1)}
                  className={TOOL_BTN}
                >
                  <RotateCcw size={18} />
                </button>
                <button
                  type="button"
                  title="Tải xuống"
                  aria-label="Tải xuống"
                  onClick={download}
                  className={TOOL_BTN}
                >
                  <Download size={18} />
                </button>
                <button
                  type="button"
                  title="Đóng (Esc)"
                  aria-label="Đóng"
                  onClick={close}
                  className={cx(TOOL_BTN, "ml-2")}
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Vùng ảnh */}
            <div
              className="flex flex-1 items-center justify-center overflow-auto p-6"
              onWheel={(e) =>
                setZoom((z) =>
                  Math.min(5, Math.max(0.5, z + (e.deltaY < 0 ? 0.15 : -0.15))),
                )
              }
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={alt}
                onClick={(e) => e.stopPropagation()}
                style={{
                  transform: `scale(${zoom})`,
                  transition: "transform .15s",
                }}
                className="max-h-full max-w-full select-none rounded-2xl border border-white/70 bg-white object-contain shadow-2xl"
                draggable={false}
              />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
