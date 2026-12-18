"use client";

import React, { useState } from "react";
import Nav from "@/components/navigation";
import MenuLeft from "@/components/menuleft";
import Polishing from "@/components/polishing";
import OrderList from "@/components/order-list";
import LabelContent from "@/components/labelProductName";
import Fillter from "@/components/fillter";
import Notification from "@/components/notification";

import { Image, Sparkles, Download, Upload, X } from "lucide-react";

/* ---- Các lớp dùng chung cho hiệu ứng Liquid Glass (đồng bộ Sidebar & PlatinggPage) ---- */
const GLASS_EDGE =
  "shadow-[0_8px_32px_rgba(120,80,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.25)]";

const GLASS_CARD = `relative overflow-hidden rounded-3xl border border-white/60 bg-white/80 backdrop-blur-2xl backdrop-saturate-150 supports-backdrop-filter:bg-white/40 ${GLASS_EDGE}`;

const GLASS_AMBER_BTN =
  "group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-2xl border border-white/50 bg-linear-to-b from-amber-300/90 to-amber-500/90 backdrop-blur-md backdrop-saturate-150 text-white select-none shadow-[0_6px_20px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.7),inset_0_-1px_0_rgba(180,83,9,0.25)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:from-amber-300 hover:to-amber-500 hover:shadow-[0_10px_28px_rgba(245,158,11,0.55),inset_0_1px_0_rgba(255,255,255,0.85)] active:translate-y-0 active:scale-[0.97] cursor-pointer";

function buildMediaImageUrl(rawPath?: string | null): string {
  if (!rawPath) return "";

  const value = rawPath.trim();
  if (!value) return "";

  if (/^https?:\/\//i.test(value) || value.startsWith("blob:")) {
    return value;
  }

  const queryIndex = value.indexOf("?path=");
  if (queryIndex !== -1) {
    const existingPath = value.slice(queryIndex + 6);
    if (!existingPath) return "";

    let decoded = existingPath;
    if (/%[0-9A-Fa-f]{2}/.test(existingPath)) {
      try {
        decoded = decodeURIComponent(existingPath);
      } catch {
        decoded = existingPath;
      }
    }
    return `/api/images?path=${encodeURIComponent(decoded)}`;
  }

  const trimmed = value.replace(/^\/+/, "");
  if (trimmed.startsWith("api/images/")) {
    const subPath = trimmed.slice("api/images/".length);
    let decoded = subPath;
    if (/%[0-9A-Fa-f]{2}/.test(subPath)) {
      try {
        decoded = decodeURIComponent(subPath);
      } catch {
        decoded = subPath;
      }
    }
    return `/api/images?path=${encodeURIComponent(decoded)}`;
  }

  let normalizedPath = trimmed;
  if (/%[0-9A-Fa-f]{2}/.test(trimmed)) {
    try {
      normalizedPath = decodeURIComponent(trimmed);
    } catch {
      normalizedPath = trimmed;
    }
  }

  return `/api/images?path=${encodeURIComponent(normalizedPath)}`;
}

function extractStoredMediaPath(uploadResult: any): string | null {
  if (uploadResult?.path && typeof uploadResult.path === "string") {
    return uploadResult.path.trim().replace(/^\/+/, "");
  }

  if (uploadResult?.url && typeof uploadResult.url === "string") {
    const urlStr = uploadResult.url.trim();
    const qIdx = urlStr.indexOf("?path=");
    if (qIdx !== -1) {
      const rawParam = urlStr.slice(qIdx + 6);
      try {
        return decodeURIComponent(rawParam).replace(/^\/+/, "");
      } catch {
        return rawParam.replace(/^\/+/, "");
      }
    }
    const parts = urlStr.split("/");
    return parts[parts.length - 1] || null;
  }

  return null;
}

export default function PolishingPage() {
  // 1. STATE QUẢN LÝ DỮ LIỆU CHUNG CHO BẢNG POLISHING
  const [polishingData, setPolishingData] = useState({
    productId: 0,
    employName: "",
    time: "",
    receiveWeight: 0,
    finishWeight: 0,
    lossWeight: 0,
    gemLoss: 0,
    polishingIMG: "",
  });

  // 2. STATE QUẢN LÝ NHIỀU FILE ẢNH VÀ PREVIEW CHO POLISHING
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [productImagePreviews, setProductImagePreviews] = useState<string[]>(
    [],
  );

  // Xử lý khi chọn file ảnh mới từ máy
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    if (files.length > 0) {
      setSelectedFiles((prev) => [...prev, ...files]);
      const newImageUrls = files.map((file) => URL.createObjectURL(file));
      setProductImagePreviews((prev) => [...prev, ...newImageUrls]);
    }
    e.target.value = "";
  };

  // 3. HÀM XÓA ẢNH (Xóa file vật lý, cập nhật DB và reset state ảnh)
  const handleRemoveImage = async (index: number) => {
    try {
      const existingImages = polishingData.polishingIMG
        ? polishingData.polishingIMG
            .split(",")
            .map((img) => img.trim())
            .filter(Boolean)
        : [];

      // Nếu bấm xóa ảnh cũ đã lưu trên DB / media storage
      if (index < existingImages.length) {
        const rawImgToDelete = existingImages[index];

        // 1. Gọi API xóa file vật lý
        const deleteRes = await fetch("/api/deleteImage", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            path: rawImgToDelete,
            filename: rawImgToDelete,
          }),
        });
        const deleteResult = await deleteRes.json();

        if (!deleteResult.success) {
          console.warn(
            "⚠️ Xóa file vật lý có thể chưa hoàn tất:",
            deleteResult.error,
          );
        }

        // 2. Cập nhật lại chuỗi ảnh trong DB của Polishing
        existingImages.splice(index, 1);
        const newPolishingIMG = existingImages.join(",");

        const updatePayload = {
          ...polishingData,
          polishingIMG: newPolishingIMG,
        };

        const dbRes = await fetch("/api/polishing", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatePayload),
        });

        if (!dbRes.ok) {
          const errText = await dbRes.text();
          throw new Error(`Server error (${dbRes.status}): ${errText}`);
        }

        const dbResult = await dbRes.json();

        if (dbResult.success) {
          setPolishingData((prev) => ({
            ...prev,
            polishingIMG: newPolishingIMG,
          }));
        } else {
          alert("Error updating DB after deleting image: " + dbResult.error);
        }
      } else {
        // Nếu xóa ảnh mới chọn tạm (chưa bấm Save)
        const fileIndex = index - existingImages.length;
        const previewToRevoke = productImagePreviews[fileIndex];
        if (previewToRevoke?.startsWith("blob:")) {
          URL.revokeObjectURL(previewToRevoke);
        }

        setSelectedFiles((prev) => prev.filter((_, i) => i !== fileIndex));
        setProductImagePreviews((prev) =>
          prev.filter((_, i) => i !== fileIndex),
        );
      }
    } catch (error: any) {
      console.error("Error removing image:", error);
      alert("An error occurred while deleting the image: " + error.message);
    }
  };

  // 4. HÀM CLICK NÚT SAVE: THỰC HIỆN UPLOAD ẢNH & UPSERT DB TRANG POLISHING
  const handleSaveProcess = async () => {
    try {
      if (!polishingData.productId) {
        alert("Please enter the Product ID before saving!!");
        return;
      }

      const realTimeTimestamp = new Date().toISOString();

      let uploadedImagePaths: string[] = polishingData.polishingIMG
        ? polishingData.polishingIMG
            .split(",")
            .map((img) => img.trim())
            .filter(Boolean)
        : [];

      // Upload các file ảnh mới chọn vào thư mục con "products"
      if (selectedFiles.length > 0) {
        for (const file of selectedFiles) {
          const uploadFormData = new FormData();
          uploadFormData.append("file", file);
          uploadFormData.append("folder", "products");

          const uploadRes = await fetch("/api/uploadImage", {
            method: "POST",
            body: uploadFormData,
          });

          const uploadResult = await uploadRes.json();
          const storedPath = uploadResult.success
            ? extractStoredMediaPath(uploadResult)
            : null;

          if (uploadResult.success && storedPath) {
            uploadedImagePaths.push(storedPath);
          } else {
            alert("Error uploading image: " + uploadResult.error);
            return;
          }
        }
      }

      const finalPolishingImg = Array.from(new Set(uploadedImagePaths)).join(
        ",",
      );

      const payload = {
        ...polishingData,
        polishingIMG: finalPolishingImg,
      };

      const response = await fetch("/api/polishing", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Server error (${response.status}): ${errorText}`);
      }

      const result = await response.json();

      if (result.success) {
        try {
          await fetch("/api/product", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              productID: polishingData.productId,
              productStatus: 9,
            }),
          });

          await fetch("/api/WorkflowLogs", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              productId: polishingData.productId,
              timestamp: realTimeTimestamp,
            }),
          });
        } catch (statusErr) {
          console.error("Error updating product status or logging:", statusErr);
        }

        alert("Save Polishing Successfully!");

        productImagePreviews.forEach((url) => {
          if (url.startsWith("blob:")) {
            URL.revokeObjectURL(url);
          }
        });
        setPolishingData((prev) => ({
          ...prev,
          polishingIMG: finalPolishingImg,
        }));
        setSelectedFiles([]);
        setProductImagePreviews([]);
      } else {
        alert("Error saving Polishing DB: " + result.error);
      }
    } catch (error: any) {
      console.error("Error Save Polishing Process:", error);
      alert("A system connection error has occurred: " + error.message);
    }
  };

  // Tổng hợp danh sách ảnh hiển thị qua /api/images?path=...
  const existingImages = polishingData.polishingIMG
    ? polishingData.polishingIMG
        .split(",")
        .map((img) => img.trim())
        .filter(Boolean)
    : [];

  const rawImagesToShow = [
    ...existingImages.map((img) => buildMediaImageUrl(img)),
    ...productImagePreviews,
  ].filter(Boolean);

  const allImagesToShow = Array.from(new Set(rawImagesToShow));

  return (
    <div className="relative min-h-screen overflow-x-clip bg-linear-to-br from-amber-50/75 via-stone-50 to-orange-50/65 font-sans text-gray-800">
      {/* Ambient blobs cho hiệu ứng kính mờ */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-28 -left-24 h-96 w-96 rounded-full bg-amber-300/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed right-0 bottom-0 h-96 w-96 rounded-full bg-orange-200/30 blur-3xl"
      />

      {/* 1. Thanh Navigation trên cùng */}
      <Nav />
      <div className="relative mx-auto max-w-350 space-y-6 px-4 pt-24 sm:px-6 lg:px-8">
        <Notification />
        <Fillter />

        {/* Menu Left */}
        <div className="ml-64">
          <MenuLeft />
        </div>

        {/* 2. Nội dung chính chia bố cục 2 cột */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* CỘT TRÁI: Order List */}
          <div className="flex flex-col gap-6 lg:col-span-4">
            <OrderList />
          </div>

          {/* CỘT PHẢI: Product Name Header + Các Process + Picture Frame */}
          <div className="space-y-6 lg:col-span-8">
            {/* Khung Header Product Name */}
            <LabelContent />

            {/* Các thành phần quy trình sản xuất */}
            <div className={`${GLASS_CARD} flex flex-col gap-6 p-6`}>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/65 via-white/10 to-amber-200/20"
              />

              <div className="relative flex flex-col gap-6">
                <div className="mb-1 flex items-center justify-between border-b border-white/60 pb-3.5">
                  <div className="flex items-center gap-3">
                    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white shadow-[0_4px_14px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.7)]">
                      <Sparkles className="h-5 w-5" strokeWidth={2.25} />
                    </div>
                    <h3 className="text-lg font-bold uppercase tracking-tight text-gray-900 sm:text-2xl">
                      Polishing Process
                    </h3>
                  </div>
                </div>

                {/* Truyền state polishingData và hàm cập nhật xuống component con */}
                <Polishing data={polishingData} onChange={setPolishingData} />

                {/* --- PICTURE FRAME & UPLOAD ẢNH --- */}
                <div className="mt-2 border-t border-white/60 pt-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h4 className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-900 sm:text-sm">
                      <span className="h-2 w-2 shrink-0 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.65)]" />
                      <span>Product Progress Images</span>
                    </h4>
                    <span className="rounded-full border border-white/65 bg-white/55 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
                      {allImagesToShow.length}
                    </span>
                  </div>

                  <div className="flex flex-col gap-4 rounded-2xl border border-dashed border-amber-300/80 bg-white/40 p-4 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] sm:flex-row sm:items-center sm:gap-6">
                    {/* Khung hiển thị ảnh Preview */}
                    <div className="flex shrink-0 flex-wrap gap-3">
                      {allImagesToShow.length > 0 ? (
                        allImagesToShow.map((imgSrc, index) => (
                          <div
                            key={index}
                            className="group relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/75 bg-white/70 shadow-[0_6px_18px_rgba(120,80,0,0.08),inset_0_1px_0_rgba(255,255,255,0.9)] transition-all duration-300 hover:-translate-y-0.5 hover:border-amber-300/90 sm:h-36 sm:w-36"
                          >
                            <img
                              src={imgSrc}
                              alt={`Polishing Preview ${index}`}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveImage(index)}
                              className="absolute top-1.5 right-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border border-white/50 bg-red-600/90 text-white opacity-0 backdrop-blur-sm shadow-sm transition-all hover:scale-105 hover:bg-red-600 group-hover:opacity-100"
                              title="Xóa ảnh"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))
                      ) : (
                        <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/70 bg-white/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] sm:h-36 sm:w-36">
                          <div className="p-2 text-center">
                            <Image className="mx-auto h-12 w-12 text-amber-700/35 sm:h-16 sm:w-16" />
                            <span className="mt-1 block text-[10px] font-semibold text-gray-500 sm:text-[11px]">
                              No Image
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Phần thao tác chọn file */}
                    <div className="flex min-w-0 flex-1 flex-col justify-center">
                      <p className="mb-0.5 text-xs font-semibold text-gray-800 sm:text-sm">
                        Upload design photo or jewelry blueprint
                      </p>
                      <p className="mb-3 text-[11px] text-gray-500 sm:text-xs">
                        Support PNG, JPG, WEBP up to 10MB.
                      </p>

                      <label
                        className={`${GLASS_AMBER_BTN} w-fit max-w-full px-4 py-2 text-xs sm:text-sm`}
                      >
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-3 top-0 h-1/2 rounded-b-full bg-linear-to-b from-white/50 to-transparent"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-linear-to-r from-transparent via-white/60 to-transparent opacity-0 transition-all duration-700 ease-out group-hover:left-[130%] group-hover:opacity-100"
                        />
                        <Upload className="relative h-4 w-4 shrink-0" />
                        <span className="relative truncate">
                          Choose Image File
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={handleImageChange}
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Button: Nút Save tích hợp sẵn ở component cha */}
            <div className="mt-6 flex justify-end border-t border-white/60 pt-5">
              <button
                type="button"
                onClick={handleSaveProcess}
                className={`${GLASS_AMBER_BTN} mb-20 px-6 py-2.5 text-sm`}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-3 top-0 h-1/2 rounded-b-full bg-linear-to-b from-white/50 to-transparent"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-linear-to-r from-transparent via-white/60 to-transparent opacity-0 transition-all duration-700 ease-out group-hover:left-[130%] group-hover:opacity-100"
                />
                <Download className="relative h-4 w-4 shrink-0" />
                <span className="relative">Save Process</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
