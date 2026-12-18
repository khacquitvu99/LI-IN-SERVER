"use client";

import { useEffect, useState, useRef } from "react";
import DsProcessing from "@/DesignComponent/design3DProcess";
import Material from "@/DesignComponent/material";
import GemStone from "@/DesignComponent/gemstone";
import GrillzStyle from "@/DesignComponent/grillz";
import PictureFrame from "@/DesignComponent/pictureFrame";
import { updateProcessing, updateGrillz } from "@/service/handleFunction";
import { Package } from "lucide-react";
import type { GrillzStyleItem } from "@/types";

export type ParentCategory = "product" | "grillz";

interface GrillzContentProps {
  productId: number;
  productData: any;
  parentCategory?: ParentCategory;
}

/* ---- Các lớp dùng chung cho hiệu ứng Liquid Glass (đồng bộ Sidebar) ---- */
const GLASS_EDGE =
  "shadow-[0_8px_32px_rgba(120,80,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.25)]";

const GLASS_AMBER_BTN =
  "group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-2xl border border-white/50 bg-linear-to-b from-amber-300/90 to-amber-500/90 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white backdrop-blur-md backdrop-saturate-150 select-none shadow-[0_6px_20px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.7),inset_0_-1px_0_rgba(180,83,9,0.25)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:from-amber-300 hover:to-amber-500 hover:shadow-[0_10px_28px_rgba(245,158,11,0.55),inset_0_1px_0_rgba(255,255,255,0.85)] active:translate-y-0 active:scale-[0.97] cursor-pointer disabled:opacity-50 disabled:pointer-events-none";

function splitImageList(raw?: any): string[] {
  if (!raw) return [];
  const arr = Array.isArray(raw) ? raw : String(raw).split(",");
  return arr
    .map((s) => String(s).trim())
    .filter((s) => s && s !== "null" && s !== "undefined");
}

export default function GrillzContent({
  productId,
  productData,
}: GrillzContentProps) {
  // 0 = Design, 1 = 3D Export
  const [subTab, setSubTab] = useState<number>(0);
  const [isSaving, setIsSaving] = useState(false);

  const [Processing, setProcessing] = useState<any>({
    designer: "",
    completedAt: "",
  });
  const [renderImages, setRenderImages] = useState<string[]>([]);
  const [gemPositionImages, setGemPositionImages] = useState<string[]>([]);
  const [designProcessImages, setDesignProcessImages] = useState<string[]>([]);
  // ID đã tải xong, chặn việc ghi đè ảnh cũ bằng danh sách rỗng
  const [loadedId, setLoadedId] = useState<number | null>(null);
  const isDirtyRef = useRef(false);

  const [Materials, setMaterials] = useState<any>({
    materiatype: "",
    color: "",
    designWeight: 0,
    finishedWeight: 0,
  });
  const [grillzStyleList, setGrillzStyleList] = useState<GrillzStyleItem[]>([]);
  const [Gemstones, setGemstones] = useState<any[]>([]);

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [productImagePreviews, setProductImagePreviews] = useState<string[]>(
    [],
  );
  const [selectedPreviewImage, setSelectedPreviewImage] = useState<
    string | null
  >(null);

  const productOriginalImages = splitImageList(productData?.image);
  const activeLeftImages = subTab === 1 ? gemPositionImages : renderImages;

  // Load ảnh từ DsProcessing (giống tab Product)
  useEffect(() => {
    if (!productId) return;
    let cancelled = false;

    const loadTabData = async () => {
      isDirtyRef.current = false;
      setLoadedId(null);
      setProcessing({ designer: "", completedAt: "" });
      setRenderImages([]);
      setGemPositionImages([]);
      setDesignProcessImages([]);

      try {
        const res = await fetch(`/api/DsProcess?productID=${productId}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        if (cancelled) return;

        const row = data.DsProcessing?.[0];
        setRenderImages(splitImageList(row?.renderIMG));
        setGemPositionImages(splitImageList(row?.gemPosition));
        setDesignProcessImages(splitImageList(row?.processImage));
        setProcessing({
          designer: row?.designer || "",
          completedAt: row?.completedAt || "",
        });
        setLoadedId(Number(productId));
      } catch (error) {
        console.error("Error loading Grillz Details:", error);
      }
    };

    loadTabData();
    return () => {
      cancelled = true;
    };
  }, [productId]);

  // Gộp thông tin xử lý + 3 danh sách ảnh để lưu
  const buildProcessing = (
    render = renderImages,
    gemPos = gemPositionImages,
    design = designProcessImages,
  ) => ({
    ...Processing,
    renderIMG: render.join(","),
    gemPosition: gemPos.join(","),
    designIMG: design.join(","),
    processImage: design.join(","),
    image: design.join(","),
  });

  const addUnique = (value: string) => (prev: string[]) =>
    prev.includes(value) ? prev : [...prev, value];

  const handleUploadSuccess = (
    fileUrl: string,
    meta?: { isGemPositionTab?: boolean; dbField?: string },
    relativePath?: string,
  ) => {
    const mediaValue = relativePath || fileUrl;
    const isGemPos = Boolean(
      meta?.isGemPositionTab || meta?.dbField === "GemPosition" || subTab === 1,
    );

    isDirtyRef.current = true;
    if (isGemPos) setGemPositionImages(addUnique(mediaValue));
    else setRenderImages(addUnique(mediaValue));
  };

  const handleDesignUploadSuccess = (
    fileUrl: string,
    _meta?: any,
    relativePath?: string,
  ) => {
    isDirtyRef.current = true;
    setDesignProcessImages(addUnique(relativePath || fileUrl));
  };

  const handleRemoveExistingImage = async (
    imageNameToRemove: string,
    meta?: { section?: string; isGemPositionTab?: boolean },
  ) => {
    // PictureFrame đã hỏi xác nhận trước khi xóa file
    if (loadedId !== Number(productId)) return;

    const isDesign = meta?.section === "design";
    const isGemPos =
      !isDesign &&
      (meta?.section === "gem_position" || Boolean(meta?.isGemPositionTab));
    const without = (list: string[]) =>
      list.filter((img) => img !== imageNameToRemove);

    const nextRender =
      !isDesign && !isGemPos ? without(renderImages) : renderImages;
    const nextGemPos = isGemPos
      ? without(gemPositionImages)
      : gemPositionImages;
    const nextDesign = isDesign
      ? without(designProcessImages)
      : designProcessImages;

    setRenderImages(nextRender);
    setGemPositionImages(nextGemPos);
    setDesignProcessImages(nextDesign);

    // clearEmpty: cho phép route lưu cả khi vừa xóa ảnh cuối cùng
    const payload = {
      ...buildProcessing(nextRender, nextGemPos, nextDesign),
      clearEmpty: true,
    };
    try {
      await updateProcessing(Number(productId), payload);
    } catch (error: any) {
      alert(`Delete failed: ${error.message}`);
    }
  };

  const saveGrillTab = async (targetStatus: number, successMessage: string) => {
    const numericId = Number(productId);
    if (!productId || Number.isNaN(numericId) || numericId <= 0) {
      alert("Please select a product before saving!");
      return;
    }
    if (loadedId !== numericId) {
      alert("Chưa tải được ảnh đã lưu. Chờ một chút hoặc F5 rồi Save lại.");
      return;
    }
    try {
      setIsSaving(true);
      const realTimeTimestamp = new Date().toISOString();

      if (isDirtyRef.current) {
        await updateProcessing(numericId, buildProcessing());
      }

      // Chỉ lưu thông tin Grillz khi có dữ liệu, ảnh đã nằm trong DsProcessing
      const firstStyle = grillzStyleList[0];
      if (firstStyle) {
        await updateGrillz(numericId, {
          quality: firstStyle.quantity,
          styleName: firstStyle.styleName,
        });
      }

      await fetch("/api/product", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productID: numericId,
          productStatus: targetStatus,
        }),
      });

      await fetch("/api/WorkflowLogs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: numericId,
          timestamp: realTimeTimestamp,
        }),
      });

      isDirtyRef.current = false;
      alert(successMessage);
    } catch (error: any) {
      alert(`Save failed: ${error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveGrillDesign = () =>
    saveGrillTab(2, "Save Grill Design Successfully..!!");

  const handleSaveGrill3DExport = () =>
    saveGrillTab(3, "Save Grill 3D Export Successfully..!!");

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-white/60 bg-white/85 p-5 backdrop-blur-2xl backdrop-saturate-150 supports-backdrop-filter:bg-white/40 sm:p-6 ${GLASS_EDGE} space-y-6`}
    >
      {/* Lớp ánh sáng khuếch tán phủ mặt kính */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/65 via-white/10 to-amber-200/20"
      />

      <div className="relative space-y-6">
        {/* HEADER */}
        <div className="flex items-center justify-between border-b border-white/60 pb-4">
          <div className="flex items-center gap-3">
            <div className="grid h-9 w-9 place-items-center rounded-xl border border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white shadow-[0_4px_14px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.7)]">
              <Package className="h-5 w-5" strokeWidth={2.25} />
            </div>
            <div>
              <h2 className="text-base font-bold uppercase tracking-wider text-gray-900">
                Grillz Process
              </h2>
              <p className="text-[11px] font-semibold text-amber-700/90">
                {subTab === 0 ? "Design Workflow" : "3D Export Workflow"}
              </p>
            </div>
          </div>
        </div>

        {/* TABS */}
        <div className="flex items-center gap-2 rounded-2xl border border-white/60 bg-white/45 p-1.5 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_16px_rgba(120,80,0,0.06)]">
          <button
            type="button"
            onClick={() => setSubTab(0)}
            className={`group relative flex-1 cursor-pointer overflow-hidden rounded-xl py-2 px-4 text-xs font-bold uppercase tracking-wider transition-all duration-300 select-none active:scale-[0.98] ${
              subTab === 0
                ? "border border-white/50 bg-linear-to-b from-amber-300/90 to-amber-500/90 text-white shadow-[0_6px_16px_rgba(245,158,11,0.4),inset_0_1px_0_rgba(255,255,255,0.7)]"
                : "border border-transparent text-gray-600 hover:bg-white/60 hover:text-amber-700"
            }`}
          >
            {subTab === 0 && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 top-0 h-1/2 rounded-b-full bg-linear-to-b from-white/45 to-transparent"
              />
            )}
            <span className="relative">Design</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab(1)}
            className={`group relative flex-1 cursor-pointer overflow-hidden rounded-xl py-2 px-4 text-xs font-bold uppercase tracking-wider transition-all duration-300 select-none active:scale-[0.98] ${
              subTab === 1
                ? "border border-white/50 bg-linear-to-b from-amber-300/90 to-amber-500/90 text-white shadow-[0_6px_16px_rgba(245,158,11,0.4),inset_0_1px_0_rgba(255,255,255,0.7)]"
                : "border border-transparent text-gray-600 hover:bg-white/60 hover:text-amber-700"
            }`}
          >
            {subTab === 1 && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 top-0 h-1/2 rounded-b-full bg-linear-to-b from-white/45 to-transparent"
              />
            )}
            <span className="relative">3D Export</span>
          </button>
        </div>

        {/* CONTENT */}
        <div className="space-y-6 pt-1">
          <DsProcessing
            onDataChange={(data) => {
              setProcessing((prev: any) => ({ ...prev, ...data }));
              isDirtyRef.current = true;
            }}
          />
          <Material onDataChange={(data) => setMaterials(data)} />
          <GemStone onDataChange={(data) => setGemstones(data)} />
          <GrillzStyle
            productId={productId}
            onDataChange={(data) => setGrillzStyleList(data)}
          />
          {/* Gọi giống tab Product */}
          <PictureFrame
            parentCategory="product"
            activeParentTab="product"
            activeTab={subTab === 0 ? "DESIGN" : "3D EXPORT"}
            productOriginalImages={productOriginalImages}
            productProcessImages={activeLeftImages}
            designImages={designProcessImages}
            productImagePreviews={productImagePreviews}
            selectedPreviewImage={selectedPreviewImage}
            setSelectedPreviewImage={setSelectedPreviewImage}
            setSelectedFiles={setSelectedFiles}
            setProductImagePreviews={setProductImagePreviews}
            onRemoveExistingImage={handleRemoveExistingImage}
            onUploadSuccess={handleUploadSuccess}
            onDesignUploadSuccess={handleDesignUploadSuccess}
          />

          {/* FOOTER ACTION */}
          <div className="flex items-center justify-end gap-3 border-t border-white/60 pt-5">
            {subTab === 0 ? (
              <button
                type="button"
                onClick={handleSaveGrillDesign}
                disabled={isSaving}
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
                {isSaving ? (
                  <>
                    <span className="relative h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span className="relative">Saving...</span>
                  </>
                ) : (
                  <span className="relative">Save Grill Design</span>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSaveGrill3DExport}
                disabled={isSaving}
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
                {isSaving ? (
                  <>
                    <span className="relative h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span className="relative">Saving...</span>
                  </>
                ) : (
                  <span className="relative">Save Grill 3D Export</span>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
