"use client";

import React, { useState } from "react";
import Nav from "@/components/navigation";
import MenuLeft from "@/components/menuleft";
import Casting from "@/components/casting";
import OrderList from "@/components/order-list";
import LabelContent from "@/components/labelProductName";
import Fillter from "@/components/fillter";
import Notification from "@/components/notification";

import { Cpu, Image, Upload, Download, X } from "lucide-react";
import { NotificationItem } from "@/types";

/* ---- Các lớp dùng chung cho hiệu ứng Liquid Glass (đồng bộ Sidebar & DesignPage) ---- */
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

export default function CastingPage() {
  // 1. STATE QUẢN LÝ DỮ LIỆU CHUNG CHO BẢNG CASTING
  const [castingData, setCastingData] = useState({
    productId: "", // Khóa chính để Upsert
    employName: "",
    time: "",
    receivedWeight: 0,
    finishWeight: 0,
    losstWeight: 0,
    castingIMG: "",
  });

  // 2. STATE QUẢN LÝ NHIỀU FILE ẢNH VÀ PREVIEW
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [productImagePreviews, setProductImagePreviews] = useState<string[]>(
    [],
  );

  // Khởi tạo state chứa danh sách thông báo
  const [notifications] = useState<NotificationItem[]>([]);

  // Xử lý khi chọn NHIỀU file ảnh mới từ máy
  const handleMultipleImageChange = (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    if (e.target.files && e.target.files.length > 0) {
      const filesArray = Array.from(e.target.files);

      setSelectedFiles((prev) => [...prev, ...filesArray]);

      const newPreviewUrls = filesArray.map((file) =>
        URL.createObjectURL(file),
      );
      setProductImagePreviews((prev) => [...prev, ...newPreviewUrls]);
    }
  };

  // 3. HÀM XÓA 1 ẢNH (Xóa file vật lý, cập nhật lại DB và giao diện)
  const handleRemoveImage = async (index: number) => {
    try {
      const existingImages = castingData.castingIMG
        ? castingData.castingIMG
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean)
        : [];

      // TRƯỜNG HỢP 1: Ảnh đang chọn là ảnh cũ (đã lưu sẵn trong DB / media storage)
      if (index < existingImages.length) {
        const imgToDelete = existingImages[index];

        // A. Gọi API xóa file vật lý
        const deleteRes = await fetch("/api/deleteImage", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            path: imgToDelete,
            filename: imgToDelete,
          }),
        });
        const deleteResult = await deleteRes.json();

        if (!deleteResult.success) {
          console.warn(
            "⚠️ Xóa file vật lý có thể chưa thành công:",
            deleteResult.error,
          );
        }

        // B. Cập nhật lại mảng ảnh trong state castingData
        existingImages.splice(index, 1);
        const newCastingIMG = existingImages.join(",");

        // C. Gửi ngay request PUT xuống API Upsert để cập nhật DB
        const updatePayload = {
          ...castingData,
          castingIMG: newCastingIMG,
        };

        const dbRes = await fetch("/api/casting", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatePayload),
        });
        const dbResult = await dbRes.json();

        if (dbResult.success) {
          setCastingData((prev) => ({ ...prev, castingIMG: newCastingIMG }));
          alert("Image deleted from server & DB successfully!");
        } else {
          alert("Error updating DB after deleting image: " + dbResult.error);
          return;
        }
      } else {
        // TRƯỜNG HỢP 2: Ảnh mới chọn nhưng CHƯA bấm nút Save (preview blob tạm)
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
    } catch (error) {
      console.error("Error deleting image process:", error);
      alert("An error occurred while deleting the image!");
    }
  };

  // 4. HÀM CLICK NÚT SAVE: THỰC HIỆN UPLOAD TỪNG ẢNH & UPSERT DB
  const handleSaveProcess = async () => {
    try {
      if (!castingData.productId) {
        alert("Please enter the Product ID before saving!!");
        return;
      }

      const realTimeTimestamp = new Date().toISOString();

      let uploadedImagePaths: string[] = castingData.castingIMG
        ? castingData.castingIMG
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean)
        : [];

      // BƯỚC 1: Upload các file ảnh mới vào thư mục con "products"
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

      const finalCastingImg = Array.from(new Set(uploadedImagePaths)).join(",");

      // BƯỚC 2: Gửi dữ liệu xuống API lưu Casting (Upsert)
      const payload = {
        ...castingData,
        castingIMG: finalCastingImg,
      };

      const response = await fetch("/api/casting", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      if (result.success) {
        try {
          await fetch("/api/product", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              productID: castingData.productId,
              productStatus: 6,
            }),
          });
        } catch (statusErr) {
          console.error("Error updating product status:", statusErr);
        }
      } else {
        alert("Error saving DB: " + result.error);
        return;
      }

      // BƯỚC 3: Gửi productId kèm thời gian thực lên API WorkflowLogs
      await fetch("/api/WorkflowLogs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: castingData.productId,
          timestamp: realTimeTimestamp,
        }),
      });

      alert("Save Successfully");

      // BƯỚC 4: Giải phóng blob URL & reset state sạch sẽ
      productImagePreviews.forEach((url) => {
        if (url.startsWith("blob:")) {
          URL.revokeObjectURL(url);
        }
      });
      setCastingData((prev) => ({ ...prev, castingIMG: finalCastingImg }));
      setSelectedFiles([]);
      setProductImagePreviews([]);
    } catch (error) {
      console.error("Error Save Process:", error);
      alert("A system connection error has occurred!");
    }
  };

  // Tổng hợp danh sách ảnh hiển thị (Ảnh cũ từ DB qua /api/images?path=... + Ảnh preview mới chọn)
  const existingImages = castingData.castingIMG
    ? castingData.castingIMG
        .split(",")
        .map((item) => item.trim())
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
        <Notification notifications={notifications} />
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
                      <Cpu className="h-5 w-5" strokeWidth={2.25} />
                    </div>
                    <h3 className="text-lg font-bold uppercase tracking-tight text-gray-900 sm:text-2xl">
                      Casting Process
                    </h3>
                  </div>
                </div>

                {/* Component form con */}
                <Casting data={castingData} onChange={setCastingData} />

                {/* --- PICTURE FRAME & UPLOAD NHIỀU ẢNH --- */}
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

                  <div className="flex flex-col gap-4 rounded-2xl border border-dashed border-amber-300/80 bg-white/40 p-4 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
                    {/* Khung hiển thị danh sách ảnh Preview */}
                    <div className="flex flex-wrap gap-3 sm:gap-4">
                      {allImagesToShow.length > 0 ? (
                        allImagesToShow.map((imgSrc, index) => (
                          <div
                            key={index}
                            className="group relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-white/75 bg-white/70 shadow-[0_6px_18px_rgba(120,80,0,0.08),inset_0_1px_0_rgba(255,255,255,0.9)] transition-all duration-300 hover:-translate-y-0.5 hover:border-amber-300/90 sm:h-28 sm:w-28"
                          >
                            <img
                              src={imgSrc}
                              alt={`Product Preview ${index}`}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                            {/* Nút xóa ảnh nhanh trên từng khung preview */}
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
                        <div className="flex h-24 w-24 flex-col items-center justify-center rounded-2xl border border-white/70 bg-white/55 p-2 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] sm:h-36 sm:w-36">
                          <Image className="mx-auto h-12 w-12 text-amber-700/35 sm:h-16 sm:w-16" />
                          <span className="mt-1 text-[10px] font-semibold text-gray-500 sm:text-[11px]">
                            No Image
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Phần thao tác chọn file */}
                    <div className="flex min-w-0 flex-col justify-center">
                      <p className="mb-0.5 text-xs font-semibold text-gray-800 sm:text-sm">
                        Upload design photos or jewelry blueprints (Multiple
                        support)
                      </p>
                      <p className="mb-3 text-[11px] text-gray-500 sm:text-xs">
                        Support PNG, JPG, WEBP ...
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
                          Choose Image Files
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={handleMultipleImageChange}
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
                <Download className="relative h-4 w-4" />
                <span className="relative">Save Process</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
