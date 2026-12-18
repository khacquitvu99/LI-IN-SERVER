"use client";

import { useEffect, useState, useRef } from "react";
import DsProcessing from "@/DesignComponent/design3DProcess";
import Material from "@/DesignComponent/material";
import GemStone from "@/DesignComponent/gemstone";
import GemCenterform from "@/DesignComponent/gemcenter";
import PictureFrame from "@/DesignComponent/pictureFrame";
import {
  updateProcessing,
  updateMaterial,
  updateGemstone,
  updateGemCenter,
} from "@/service/handleFunction";
import { Package } from "lucide-react";

export type ParentCategory = "product" | "grillz";

interface ProductDetailsContentProps {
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

export default function ProductDetailsContent({
  productId,
  productData,
  parentCategory = "product",
}: ProductDetailsContentProps) {
  const [subTab, setSubTab] = useState<number>(0);
  const [isSaving, setIsSaving] = useState(false);

  const [Processing, setProcessing] = useState<any>({
    designer: "",
    completedAt: "",
    processImage: "",
    renderIMG: "",
    gemPosition: "",
    designIMG: "",
  });
  const [renderImages, setRenderImages] = useState<string[]>([]);
  const [gemPositionImages, setGemPositionImages] = useState<string[]>([]);
  const [designProcessImages, setDesignProcessImages] = useState<string[]>([]);

  const [Materials, setMaterials] = useState<any>({
    materiatype: "",
    color: "",
    designWeight: 0,
    finishedWeight: 0,
  });
  const [GemCenter, setGemCenter] = useState<any>({
    shape: "",
    type: "",
    size: "",
    cost: "",
  });
  const [Gemstones, setGemstones] = useState<any[]>([]);

  const isDirtyRef = useRef({
    processing: false,
    material: false,
    gemstone: false,
    gemCenter: false,
  });

  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [productImagePreviews, setProductImagePreviews] = useState<string[]>(
    [],
  );
  const [selectedPreviewImage, setSelectedPreviewImage] = useState<
    string | null
  >(null);

  const rawImageString = productData?.image;
  const productOriginalImages: string[] =
    typeof rawImageString === "string"
      ? splitImageList(rawImageString)
      : Array.isArray(rawImageString)
        ? rawImageString
        : [];

  const is3DExportTab = subTab === 1;
  const activeLeftImages = is3DExportTab ? gemPositionImages : renderImages;

  useEffect(() => {
    if (productId) {
      loadTabData(productId);
    }
  }, [productId]);

  const loadTabData = async (id: number) => {
    try {
      isDirtyRef.current = {
        processing: false,
        material: false,
        gemstone: false,
        gemCenter: false,
      };

      const res3DProcess = await fetch(`/api/DsProcess?productID=${id}`);
      const data3DProcess = await res3DProcess.json();
      const loadedProcess =
        data3DProcess.Processing ||
        data3DProcess.DsProcessing?.[0] ||
        data3DProcess;

      const loadedRender = splitImageList(
        loadedProcess?.renderIMG || loadedProcess?.RenderIMG,
      );
      const loadedGemPos = splitImageList(
        loadedProcess?.gemPosition ||
          loadedProcess?.GemPosition ||
          loadedProcess?.GemPositon,
      );
      const loadedDesignImg = splitImageList(
        loadedProcess?.designIMG ||
          loadedProcess?.DesignIMG ||
          loadedProcess?.processImage ||
          loadedProcess?.ProcessImage ||
          loadedProcess?.image,
      );

      setRenderImages(loadedRender);
      setGemPositionImages(loadedGemPos);
      setDesignProcessImages(loadedDesignImg);

      setProcessing({
        designer: loadedProcess?.designer || "",
        completedAt: loadedProcess?.completedAt || "",
        processImage: loadedDesignImg.join(","),
        renderIMG: loadedRender.join(","),
        gemPosition: loadedGemPos.join(","),
        designIMG: loadedDesignImg.join(","),
        image: loadedDesignImg.join(","),
      });

      const resMaterial = await fetch(`/api/material?productID=${id}`);
      const dataMaterial = await resMaterial.json();
      setMaterials(dataMaterial.materials || dataMaterial);

      const resGemstone = await fetch(`/api/gemstone?productID=${id}`);
      const dataGemstone = await resGemstone.json();
      setGemstones(dataGemstone.gemstones || dataGemstone);

      const resCenterGem = await fetch(`/api/gemcenter?productID=${id}`);
      const dataGemCenter = await resCenterGem.json();
      setGemCenter(dataGemCenter.gemcenter);
    } catch (error) {
      console.error("Error loading Product Details:", error);
    }
  };

  const handleUploadSuccess = (
    fileUrl: string,
    meta?: { isGemPositionTab?: boolean; dbField?: string },
    relativePath?: string,
  ) => {
    const mediaValue = relativePath || fileUrl;
    const isGemPos = Boolean(
      meta?.isGemPositionTab || meta?.dbField === "GemPosition" || subTab === 1,
    );

    isDirtyRef.current.processing = true;

    if (isGemPos) {
      setGemPositionImages((prev) => {
        const next = prev.includes(mediaValue) ? prev : [...prev, mediaValue];
        setProcessing((p: any) => ({ ...p, gemPosition: next.join(",") }));
        return next;
      });
    } else {
      setRenderImages((prev) => {
        const next = prev.includes(mediaValue) ? prev : [...prev, mediaValue];
        setProcessing((p: any) => ({ ...p, renderIMG: next.join(",") }));
        return next;
      });
    }
  };

  const handleDesignUploadSuccess = (
    fileUrl: string,
    _meta?: any,
    relativePath?: string,
  ) => {
    const mediaValue = relativePath || fileUrl;
    isDirtyRef.current.processing = true;

    setDesignProcessImages((prev) => {
      const next = prev.includes(mediaValue) ? prev : [...prev, mediaValue];
      const joined = next.join(",");
      setProcessing((p: any) => ({
        ...p,
        designIMG: joined,
        processImage: joined,
        image: joined,
      }));
      return next;
    });
  };

  const handleRemoveExistingImage = async (
    imageNameToRemove: string,
    meta?: { section?: string; isGemPositionTab?: boolean },
  ) => {
    if (!confirm(`Are you sure you want to delete ${imageNameToRemove}??`))
      return;

    const isDesignSection = meta?.section === "design";
    const isGemPosSection =
      meta?.section === "gem_position" || Boolean(meta?.isGemPositionTab);

    isDirtyRef.current.processing = true;

    let nextProcessing = { ...Processing };

    if (isDesignSection) {
      const nextList = designProcessImages.filter(
        (img) => img !== imageNameToRemove,
      );
      const joined = nextList.join(",");
      setDesignProcessImages(nextList);
      nextProcessing = {
        ...nextProcessing,
        designIMG: joined,
        processImage: joined,
        image: joined,
      };
    } else if (isGemPosSection) {
      const nextList = gemPositionImages.filter(
        (img) => img !== imageNameToRemove,
      );
      setGemPositionImages(nextList);
      nextProcessing = {
        ...nextProcessing,
        gemPosition: nextList.join(","),
      };
    } else {
      const nextList = renderImages.filter((img) => img !== imageNameToRemove);
      setRenderImages(nextList);
      nextProcessing = {
        ...nextProcessing,
        renderIMG: nextList.join(","),
      };
    }

    setProcessing(nextProcessing);
    if (productId) {
      await updateProcessing(productId, nextProcessing);
    }
  };

  const saveAllProductData = async (
    targetStatus: number,
    successMessage: string,
  ) => {
    const numericId = Number(productId);
    if (!productId || Number.isNaN(numericId) || numericId <= 0) {
      alert("Please select a product before saving!");
      return;
    }
    try {
      setIsSaving(true);
      const realTimeTimestamp = new Date().toISOString();

      const mergedProcessingPayload = {
        ...Processing,
        renderIMG: renderImages.join(","),
        gemPosition: gemPositionImages.join(","),
        designIMG: designProcessImages.join(","),
        processImage: designProcessImages.join(","),
      };

      if (isDirtyRef.current.processing) {
        await updateProcessing(numericId, mergedProcessingPayload);
      }

      if (isDirtyRef.current.material && typeof updateMaterial === "function") {
        await updateMaterial(numericId, Materials);
      }

      if (isDirtyRef.current.gemstone && typeof updateGemstone === "function") {
        await updateGemstone(numericId, Gemstones);
      }

      if (
        isDirtyRef.current.gemCenter &&
        typeof updateGemCenter === "function"
      ) {
        const hasGemCenterData =
          GemCenter &&
          (GemCenter.shape ||
            GemCenter.type ||
            GemCenter.size ||
            GemCenter.cost ||
            GemCenter.id);

        if (hasGemCenterData) {
          await updateGemCenter(numericId, GemCenter);
        }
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

      setProcessing(mergedProcessingPayload);
      isDirtyRef.current = {
        processing: false,
        material: false,
        gemstone: false,
        gemCenter: false,
      };

      alert(successMessage);
    } catch (error: any) {
      alert(`Save failed: ${error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveDesign = () => {
    saveAllProductData(2, "Save Design Successfully..!!");
  };

  const handleSave3DExport = () => {
    saveAllProductData(4, "Save 3D Export Successfully..!!");
  };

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
                Design 3D Process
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
              isDirtyRef.current.processing = true;
            }}
          />
          <Material
            onDataChange={(data) => {
              setMaterials(data);
              isDirtyRef.current.material = true;
            }}
          />
          <GemStone
            initialData={Gemstones}
            onDataChange={(updatedList) => {
              setGemstones(updatedList);
              isDirtyRef.current.gemstone = true;
            }}
          />
          <div className="text-gray-700">
            <GemCenterform
              data={GemCenter}
              readOnly={subTab === 1}
              onDataChange={(data) => {
                setGemCenter(data);
                isDirtyRef.current.gemCenter = true;
              }}
            />
          </div>
          <PictureFrame
            parentCategory={parentCategory}
            activeParentTab={parentCategory}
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
                onClick={handleSaveDesign}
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
                  <span className="relative">Save Design</span>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSave3DExport}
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
                  <span className="relative">Save 3D Export</span>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
