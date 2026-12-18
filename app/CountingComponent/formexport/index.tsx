"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, Printer, Download } from "lucide-react";
import { ExportModalProps, GemItem } from "@/types";
import { useReactToPrint } from "react-to-print";
import { downloadProductPdf } from "@/lib/exportPdf";

const EMPTY_FORM = {
  productName: "",
  materialType: "",
  materialWeight: "",
  labor: "",
  sale: "",
  amount: "",
};

type RenderStatus = "loading" | "done" | "error";

// CSS riêng cho bản in: giữ nguyên màu nền, màu chữ và màu ảnh
const PRINT_STYLE = `
  @page { size: auto; margin: 0; }
  html, body, body * {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
    filter: none !important;
  }
`;

/* ---- Các lớp dùng chung cho hiệu ứng Liquid Glass (đồng bộ Sidebar) ---- */
const GLASS_EDGE =
  "shadow-[0_16px_48px_rgba(120,80,0,0.18),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.25)]";

const GLASS_PANEL =
  "rounded-2xl border border-white/60 bg-white/45 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_16px_rgba(120,80,0,0.06)]";

const GLASS_READONLY_INPUT =
  "min-w-0 rounded-xl border border-white/65 bg-white/55 px-2.5 py-1.5 text-xs text-amber-950 backdrop-blur-sm shadow-[inset_0_1px_2px_rgba(120,80,0,0.05),0_1px_0_rgba(255,255,255,0.85)] outline-none cursor-default";

const GLASS_AMBER_BTN =
  "group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-2xl border border-white/50 bg-linear-to-b from-amber-300/90 to-amber-500/90 px-5 py-2 text-xs font-bold uppercase tracking-wider text-white backdrop-blur-md backdrop-saturate-150 select-none shadow-[0_6px_20px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.7),inset_0_-1px_0_rgba(180,83,9,0.25)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:from-amber-300 hover:to-amber-500 hover:shadow-[0_10px_28px_rgba(245,158,11,0.55),inset_0_1px_0_rgba(255,255,255,0.85)] active:translate-y-0 active:scale-[0.97] cursor-pointer disabled:opacity-50 disabled:pointer-events-none";

// Giá trị trong DB (có thể là "a.jpg,b.jpg") → src của ảnh đầu tiên
const toSrc = (value?: string) => {
  const first = value?.split(",")[0].trim();
  return first ? `/api/images?path=${encodeURIComponent(first)}` : null;
};

export default function ExportModal({
  isOpen,
  onClose,
  itemCode = "",
  productId = null,
}: ExportModalProps) {
  // State form chỉ lưu dữ liệu load lên từ API
  const [formData, setFormData] = useState(EMPTY_FORM);
  // State danh sách Gemstone chỉ đọc
  const [gemstoneList, setGemstoneList] = useState<GemItem[]>([]);

  const [cadImage, setCadImage] = useState<string | null>(null);
  const [renderImage, setRenderImage] = useState<string | null>(null);
  const [renderStatus, setRenderStatus] = useState<RenderStatus>("loading");

  const [isDownloading, setIsDownloading] = useState(false);

  const componentRef = useRef<HTMLDivElement>(null);

  // 🌟 GỌI 4 API RIÊNG BIỆT (chạy song song, 1 API lỗi không chặn API khác)
  useEffect(() => {
    if (!isOpen || !productId) return;

    const controller = new AbortController();
    const { signal } = controller;
    const query = `productID=${encodeURIComponent(String(productId))}`;

    const getJson = async (url: string) => {
      const res = await fetch(url, { signal });
      if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
      return res.json();
    };

    const logError = (label: string, error: unknown) => {
      if (!signal.aborted) console.error(`❌ Lỗi khi fetch ${label}:`, error);
    };

    // 1. Thông tin Product
    const loadProduct = async () => {
      try {
        const data = await getJson(`/api/product?${query}`);
        if (data.success && data.product) {
          setFormData((prev) => ({
            ...prev,
            productName: data.product.productName || "",
          }));
        }
      } catch (error) {
        logError("product", error);
      }
    };

    // 2. Thông tin Material
    const loadMaterial = async () => {
      try {
        const data = await getJson(`/api/material?${query}`);
        const matItem = Array.isArray(data) ? data[0] : data.material;
        if (matItem) {
          setFormData((prev) => ({
            ...prev,
            materialType: matItem.type || "",
            materialWeight: matItem.finishedWeight || "",
          }));
        }
      } catch (error) {
        logError("material", error);
      }
    };

    // 3. Danh sách Gemstone (nhiều dòng)
    const loadGemstones = async () => {
      try {
        const data = await getJson(`/api/gemstone?${query}`);
        const rawGems = Array.isArray(data) ? data : data.gemstone || [];
        setGemstoneList(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          rawGems.map((g: any) => ({
            gemType: g.gemType || g.type || g.GemType || "",
            weight: g.weight || "",
          })),
        );
      } catch (error) {
        logError("gemstone", error);
      }
    };

    // 4. Ảnh CAD & Render (db.DsProcessing)
    const loadImages = async () => {
      try {
        const data = await getJson(`/api/DsProcess?${query}`);
        const row = data.DsProcessing?.[0];
        setCadImage(toSrc(row?.processImage));
        setRenderImage(toSrc(row?.renderIMG));
        setRenderStatus("done");
      } catch (error) {
        logError("ảnh CAD/render", error);
        if (!signal.aborted) setRenderStatus("error");
      }
    };

    loadProduct();
    loadMaterial();
    loadGemstones();
    loadImages();

    // Khi đóng modal hoặc đổi sản phẩm: huỷ request cũ và reset dữ liệu
    return () => {
      controller.abort();
      setFormData(EMPTY_FORM);
      setGemstoneList([]);
      setCadImage(null);
      setRenderImage(null);
      setRenderStatus("loading");
    };
  }, [isOpen, productId]);

  const handlePrint = useReactToPrint({
    contentRef: componentRef,
    documentTitle: itemCode || "Product-Details",
    pageStyle: PRINT_STYLE,
  });

  // Tải thẳng file PDF màu, không qua hộp thoại in
  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      await downloadProductPdf({
        ...formData,
        fileName: itemCode || "Product-Details",
        gems: gemstoneList,
        cadImage,
        renderImage,
      });
    } catch (error) {
      console.error("❌ Lỗi tạo PDF:", error);
      alert("Không tạo được file PDF, xem Console (F12).");
    } finally {
      setIsDownloading(false);
    }
  };

  if (!isOpen) return null;

  const isRenderLoading = Boolean(productId) && renderStatus === "loading";

  let renderMessage = "Render Image";
  if (productId) {
    if (renderStatus === "loading") renderMessage = "Loading...";
    else if (renderStatus === "error") renderMessage = "Failed to load image";
    else renderMessage = "No render image";
  }

  // Portal ra body: tránh bị nhốt trong cha có backdrop-filter/transform
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-2 sm:p-4 print:hidden">
      {/* MAIN GLASS MODAL */}
      <div
        className={`relative flex max-h-[92dvh] min-h-0 w-full max-w-3xl flex-col rounded-3xl border border-white/60 bg-white/85 backdrop-blur-2xl backdrop-saturate-150 supports-backdrop-filter:bg-white/55 ${GLASS_EDGE}`}
      >
        {/* Lớp ánh sáng khuếch tán phủ mặt kính */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/65 via-white/10 to-amber-200/20"
        />

        {/* MODAL HEADER */}
        <div className="relative flex shrink-0 items-center justify-between rounded-t-3xl border-b border-white/60 bg-white/35 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="grid h-8 w-8 place-items-center rounded-xl border border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white shadow-[0_4px_14px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.7)]">
              <Printer className="h-4 w-4" strokeWidth={2.25} />
            </div>
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-gray-900 sm:text-base">
                Export Product Details
              </h3>
              {itemCode && (
                <p className="text-[11px] font-semibold text-amber-700">
                  Code: {itemCode}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl p-1.5 text-gray-500 transition-all duration-200 hover:rotate-90 hover:bg-white/70 hover:text-gray-800 active:scale-90"
            title="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* MODAL BODY */}
        <div
          ref={componentRef}
          className="relative min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 sm:p-6"
        >
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 print:grid-cols-1">
            {/* CỘT BÊN TRÁI */}
            <div className="space-y-4">
              {/* Product Name */}
              <div className="flex items-center gap-3">
                <label className="w-24 text-[11px] font-bold uppercase tracking-wider text-amber-900">
                  Prod. Name
                </label>
                <input
                  type="text"
                  value={formData.productName}
                  readOnly
                  className={`${GLASS_READONLY_INPUT} flex-1 py-2 text-sm font-bold`}
                />
              </div>

              {/* Material */}
              <div className={`overflow-hidden ${GLASS_PANEL}`}>
                <div className="border-b border-white/60 bg-amber-100/50 px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-amber-900 print:bg-amber-200">
                  Material
                </div>
                <div className="grid grid-cols-12 items-center gap-1 border-b border-white/50 bg-white/30 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                  <span className="col-span-6">Type</span>
                  <span className="col-span-6 text-right">Weight (gr)</span>
                </div>
                <div className="grid grid-cols-12 gap-2 p-2.5">
                  <input
                    type="text"
                    value={formData.materialType}
                    readOnly
                    className={`${GLASS_READONLY_INPUT} col-span-6`}
                  />
                  <input
                    type="text"
                    value={formData.materialWeight}
                    readOnly
                    className={`${GLASS_READONLY_INPUT} col-span-6 text-right font-mono font-semibold`}
                  />
                </div>
              </div>

              {/* Gemstone (Nhiều dòng động - Chỉ đọc) */}
              <div className={`overflow-hidden ${GLASS_PANEL}`}>
                <div className="border-b border-white/60 bg-amber-100/50 px-3.5 py-2 text-[11px] font-bold uppercase tracking-wider text-amber-900 print:bg-amber-200">
                  Gemstone
                </div>

                <div className="grid grid-cols-12 items-center gap-1 border-b border-white/50 bg-white/30 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                  <span className="col-span-6">Type</span>
                  <span className="col-span-6 text-right">Weight (ct)</span>
                </div>

                <div className="divide-y divide-white/50">
                  {gemstoneList.length > 0 ? (
                    gemstoneList.map((gem, index) => (
                      <div
                        key={index}
                        className="grid grid-cols-12 items-center gap-2 p-2.5 transition-colors hover:bg-white/30"
                      >
                        <input
                          type="text"
                          value={gem.gemType}
                          readOnly
                          className={`${GLASS_READONLY_INPUT} col-span-6`}
                        />
                        <input
                          type="text"
                          value={gem.weight}
                          readOnly
                          className={`${GLASS_READONLY_INPUT} col-span-6 text-right font-mono font-semibold`}
                        />
                      </div>
                    ))
                  ) : (
                    <div className="p-3.5 text-center text-xs italic text-gray-500">
                      No gemstone data
                    </div>
                  )}
                </div>
              </div>

              {/* Labor / Sale / Amount */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-2 rounded-2xl border border-white/60 bg-white/45 px-3.5 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
                  <label className="w-20 text-[11px] font-bold uppercase tracking-wider text-amber-900">
                    Labor
                  </label>
                  <input
                    type="text"
                    value={formData.labor}
                    readOnly
                    className={`${GLASS_READONLY_INPUT} flex-1 text-right font-mono font-semibold`}
                  />
                </div>

                <div className="flex items-center gap-2 rounded-2xl border border-white/60 bg-white/45 px-3.5 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
                  <label className="w-20 text-[11px] font-bold uppercase tracking-wider text-amber-900">
                    Sale
                  </label>
                  <input
                    type="text"
                    value={formData.sale}
                    readOnly
                    className={`${GLASS_READONLY_INPUT} flex-1 text-right font-mono font-semibold`}
                  />
                </div>

                <div className="flex items-center gap-2 rounded-2xl border border-amber-300/70 bg-amber-100/55 px-3.5 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_14px_rgba(245,158,11,0.12)] print:bg-amber-200">
                  <label className="w-20 text-xs font-extrabold uppercase tracking-wider text-amber-950">
                    Amount
                  </label>
                  <input
                    type="text"
                    value={formData.amount}
                    readOnly
                    className="min-w-0 flex-1 cursor-default rounded-xl border border-amber-200/80 bg-white/75 px-2.5 py-1.5 text-right font-mono text-xs font-bold text-amber-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] outline-none"
                  />
                </div>
              </div>
            </div>

            {/* CỘT BÊN PHẢI (Ảnh CAD & Render - Chỉ hiển thị) */}
            <div className="flex min-h-80 flex-col gap-3.5 print:grid print:min-h-0 print:grid-cols-2 print:break-inside-avoid">
              {/* CAD Image */}
              <div className="group relative flex min-h-36 flex-1 flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-amber-300/70 bg-white/40 text-amber-900 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] print:min-h-100">
                {cadImage ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={cadImage}
                    alt="CAD"
                    onError={() => setCadImage(null)}
                    className="absolute inset-0 h-full w-full object-contain p-1.5"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center p-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-900/70">
                      CAD Image
                    </span>
                  </div>
                )}
              </div>

              {/* Render Image (load từ db.DsProcessing) */}
              <div className="group relative flex min-h-36 flex-1 flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-amber-300/70 bg-white/40 text-amber-900 backdrop-blur-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] print:min-h-100">
                {renderImage ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={renderImage}
                    alt="Render"
                    onError={() => {
                      setRenderImage(null);
                      setRenderStatus("error");
                    }}
                    className="absolute inset-0 h-full w-full object-contain p-1.5"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center p-4">
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-900/70">
                      {renderMessage}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* MODAL FOOTER */}
        <div className="relative flex shrink-0 flex-wrap items-center justify-end gap-2.5 rounded-b-3xl border-t border-white/60 bg-white/35 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-2xl border border-white/70 bg-white/55 px-4 py-2 text-xs font-bold uppercase tracking-wider text-gray-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-all duration-200 hover:bg-white/80 hover:text-amber-700 active:scale-[0.97]"
          >
            Close
          </button>

          <button
            type="button"
            onClick={handleDownload}
            disabled={isRenderLoading || isDownloading}
            className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-amber-300/70 bg-amber-100/60 px-5 py-2 text-xs font-bold uppercase tracking-wider text-amber-900 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_12px_rgba(245,158,11,0.12)] transition-all duration-200 hover:-translate-y-0.5 hover:bg-amber-200/70 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            <span>{isDownloading ? "Saving..." : "Download PDF"}</span>
          </button>

          <button
            type="button"
            onClick={() => handlePrint()}
            disabled={isRenderLoading}
            className={GLASS_AMBER_BTN}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-3 top-0 h-1/2 rounded-b-full bg-linear-to-b from-white/50 to-transparent"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-linear-to-r from-transparent via-white/60 to-transparent opacity-0 transition-all duration-700 ease-out group-hover:left-[130%] group-hover:opacity-100"
            />
            <Printer className="relative h-4 w-4" />
            <span className="relative">Print / Export</span>
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
