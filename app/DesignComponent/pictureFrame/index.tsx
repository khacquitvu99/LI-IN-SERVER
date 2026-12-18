"use client";

import { useState, type ChangeEvent, type ReactNode } from "react";
import { Package, Upload, X, Palette, Download } from "lucide-react";

export type ParentCategory = "product" | "grillz";

interface MediaMeta {
  section: "gem_position" | "render" | "design";
  dbField: "renderIMG" | "GemPosition" | "DesignIMG";
  isGemPositionTab: boolean;
}

type UploadHandler = (
  url: string,
  meta: MediaMeta,
  relativePath: string,
) => void;

interface PictureFrameProps {
  activeTab?: string; // "DESIGN" | "3D EXPORT"
  productOriginalImages?: string[];
  productProcessImages?: string[];
  grillzProcessImages?: string[];
  designImages?: string[];
  designTitle?: string; // tên khung bên phải
  onUploadSuccess?: UploadHandler;
  onDesignUploadSuccess?: UploadHandler;
  onRemoveExistingImage?: (imgName: string, meta: MediaMeta) => void;

  // KHÔNG CÒN DÙNG: giữ lại để component cha không báo lỗi type.
  // Gỡ các prop này ở component cha rồi xóa khối này.
  isGrill?: boolean;
  parentCategory?: ParentCategory;
  activeParentTab?: string;
  productImagePreviews?: string[];
  setProductImagePreviews?: (imgs: string[]) => void;
  setSelectedFiles?: (files: File[]) => void;
  selectedPreviewImage?: string | null;
  setSelectedPreviewImage?: (img: string | null) => void;
}

const DESIGN_FOLDER = "db.DsProcessing/ProcessImage";

/* ---- Các lớp dùng chung cho hiệu ứng Liquid Glass (đồng bộ Sidebar) ---- */
const GLASS_EDGE =
  "shadow-[0_8px_32px_rgba(120,80,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.25)]";

const CARD = `relative overflow-hidden rounded-3xl border border-white/60 bg-white/80 p-5 sm:p-6 backdrop-blur-2xl backdrop-saturate-150 supports-backdrop-filter:bg-white/40 ${GLASS_EDGE}`;

const GLASS_AMBER_BTN =
  "group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-2xl border border-white/50 bg-linear-to-b from-amber-300/90 to-amber-500/90 px-5 py-2 text-xs font-bold uppercase tracking-wider text-white backdrop-blur-md backdrop-saturate-150 select-none shadow-[0_6px_20px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.7),inset_0_-1px_0_rgba(180,83,9,0.25)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:from-amber-300 hover:to-amber-500 hover:shadow-[0_10px_28px_rgba(245,158,11,0.55),inset_0_1px_0_rgba(255,255,255,0.85)] active:translate-y-0 active:scale-[0.97] cursor-pointer";

const isRemote = (value: string) => /^https?:\/\//i.test(value);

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

const fileNameOf = (value: string) =>
  toMediaPath(value).split(/[\\/]/).pop() || "image.jpg";

async function uploadFile(file: File, folder: string): Promise<string> {
  const body = new FormData();
  body.append("folder", folder);
  body.append("file", file);

  const res = await fetch("/api/uploadImage", { method: "POST", body });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Upload file thất bại!");

  const target = data.relativePath || data.path || data.url || data.fileName;
  return target ? toMediaPath(target, folder) : "";
}

async function deleteFile(path: string) {
  if (!path || isRemote(path)) return;

  const res = await fetch(`/api/uploadImage?path=${encodeURIComponent(path)}`, {
    method: "DELETE",
  });
  // 404: file đã mất sẵn, vẫn cho gỡ đường dẫn trong DB
  if (!res.ok && res.status !== 404) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Xóa file trên server thất bại!");
  }
}

function showError(title: string, error: unknown) {
  console.error(title, error);
  alert(`${title}: ${error instanceof Error ? error.message : error}`);
}

interface ThumbnailProps {
  src: string;
  alt: string;
  onPreview: (src: string) => void;
  onRemove?: () => void;
  disabled?: boolean;
}

function Thumbnail({
  src,
  alt,
  onPreview,
  onRemove,
  disabled,
}: ThumbnailProps) {
  return (
    <div className="group relative h-22 w-22 overflow-hidden rounded-2xl border border-white/70 bg-white/60 shadow-[0_6px_18px_rgba(120,80,0,0.08),inset_0_1px_0_rgba(255,255,255,0.9)] transition-all duration-300 hover:-translate-y-0.5 hover:border-amber-300/90 hover:shadow-[0_10px_24px_rgba(245,158,11,0.18)]">
      <img
        src={src}
        alt={alt}
        title="Click để xem ảnh lớn"
        onClick={() => onPreview(src)}
        className="h-full w-full cursor-pointer object-cover transition-transform duration-300 group-hover:scale-105"
      />
      {onRemove && (
        <button
          type="button"
          title="Delete image"
          disabled={disabled}
          onClick={onRemove}
          className="absolute top-1.5 right-1.5 cursor-pointer rounded-full border border-white/40 bg-red-600/85 p-1 text-white opacity-85 backdrop-blur-md shadow-sm transition-all hover:scale-105 hover:bg-red-600 hover:opacity-100 disabled:opacity-40"
        >
          <X className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}

interface ImageBoxProps {
  title: string;
  icon: ReactNode;
  images: string[];
  folder: string;
  emptyMessage: string;
  uploadLabel: string;
  deletingImage: string | null;
  onPreview: (src: string) => void;
  onUpload: (e: ChangeEvent<HTMLInputElement>) => void;
  onRemove: (imgName: string) => void;
}

// Khung ảnh có nút xóa và upload
function ImageBox({
  title,
  icon,
  images,
  folder,
  emptyMessage,
  uploadLabel,
  deletingImage,
  onPreview,
  onUpload,
  onRemove,
}: ImageBoxProps) {
  return (
    <div className={`${CARD} flex flex-col justify-between space-y-5`}>
      {/* Lớp ánh sáng khuếch tán phủ mặt kính */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/65 via-white/10 to-amber-200/20"
      />

      <div className="relative space-y-4">
        <div className="flex items-center justify-between border-b border-white/60 pb-3">
          <h3 className="flex items-center gap-2.5 text-sm font-bold uppercase tracking-wider text-gray-900">
            <span className="grid h-7 w-7 place-items-center rounded-lg border border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white shadow-[0_3px_10px_rgba(245,158,11,0.35),inset_0_1px_0_rgba(255,255,255,0.7)]">
              {icon}
            </span>
            <span>{title}</span>
          </h3>
          <span className="rounded-full border border-white/60 bg-white/50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
            {images.length}
          </span>
        </div>

        <div className="flex min-h-16 flex-wrap items-center justify-center gap-3 rounded-2xl border border-white/55 bg-white/35 p-3 backdrop-blur-sm shadow-[inset_0_1px_2px_rgba(120,80,0,0.04)]">
          {images.length > 0 ? (
            images.map((imgName, index) => (
              <Thumbnail
                key={`${imgName}-${index}`}
                src={toImageSrc(toMediaPath(imgName, folder))}
                alt={`${title} ${index}`}
                onPreview={onPreview}
                onRemove={() => onRemove(imgName)}
                disabled={deletingImage === imgName}
              />
            ))
          ) : (
            <p className="text-xs italic text-gray-500">{emptyMessage}</p>
          )}
        </div>
      </div>

      <div className="relative border-t border-white/60 pt-4">
        <label className="group inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-white/70 bg-white/55 px-3.5 py-2 text-xs font-bold text-amber-800 backdrop-blur-md shadow-[0_4px_14px_rgba(120,80,0,0.08),inset_0_1px_0_rgba(255,255,255,0.9)] transition-all duration-300 select-none hover:-translate-y-0.5 hover:bg-white/80 hover:text-amber-700 active:scale-[0.97]">
          <Upload className="h-4 w-4 shrink-0 text-amber-600 transition-transform duration-300 group-hover:-translate-y-0.5" />
          <span>{uploadLabel}</span>
          <input
            type="file"
            multiple
            accept="image/*"
            className="hidden"
            onChange={onUpload}
          />
        </label>
      </div>
    </div>
  );
}

export default function PictureFrame({
  activeTab = "DESIGN",
  productOriginalImages = [],
  productProcessImages,
  grillzProcessImages,
  designImages = [],
  designTitle = "Design Images",
  onUploadSuccess,
  onDesignUploadSuccess,
  onRemoveExistingImage,
}: PictureFrameProps) {
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [deletingImage, setDeletingImage] = useState<string | null>(null);

  const is3D = activeTab === "3D EXPORT";
  const processImages = productProcessImages ?? grillzProcessImages ?? [];
  const processTitle = is3D ? "Gem Position" : "Render Images";
  const processFolder = is3D
    ? "db.DsProcessing/GemPosition"
    : "db.DsProcessing/RenderIMG";

  const processMeta: MediaMeta = {
    section: is3D ? "gem_position" : "render",
    dbField: is3D ? "GemPosition" : "renderIMG",
    isGemPositionTab: is3D,
  };
  const designMeta: MediaMeta = {
    section: "design",
    dbField: "DesignIMG",
    isGemPositionTab: is3D,
  };

  const handleUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    folder: string,
    meta: MediaMeta,
    onDone?: UploadHandler,
  ) => {
    const input = e.target;
    try {
      // Mỗi request 1 file để nhận đủ đường dẫn của từng ảnh
      for (const file of Array.from(input.files ?? [])) {
        const path = await uploadFile(file, folder);
        if (path) onDone?.(toImageSrc(path), meta, path);
      }
    } catch (error) {
      showError("Upload thất bại", error);
    } finally {
      input.value = "";
    }
  };

  const handleRemove = async (
    imgName: string,
    folder: string,
    meta: MediaMeta,
  ) => {
    // Hỏi trước khi xóa file thật trên server
    if (!confirm(`Delete ${fileNameOf(imgName)}?`)) return;
    try {
      setDeletingImage(imgName);
      await deleteFile(toMediaPath(imgName, folder));
      onRemoveExistingImage?.(imgName, meta);
    } catch (error) {
      showError("Xóa thất bại", error);
    } finally {
      setDeletingImage(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* SKETCH IMAGES */}
      <div className={CARD}>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/65 via-white/10 to-amber-200/20"
        />

        <div className="relative space-y-4">
          <div className="flex items-center justify-between border-b border-white/60 pb-3">
            <h3 className="flex items-center gap-2.5 text-sm font-bold uppercase tracking-wider text-gray-900">
              <span className="grid h-7 w-7 place-items-center rounded-lg border border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white shadow-[0_3px_10px_rgba(245,158,11,0.35),inset_0_1px_0_rgba(255,255,255,0.7)]">
                <Package className="h-4 w-4" strokeWidth={2.25} />
              </span>
              <span>Sketch Images</span>
            </h3>
            <span className="rounded-full border border-white/60 bg-white/50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
              {productOriginalImages.length}
            </span>
          </div>

          <div className="flex min-h-16 flex-wrap items-center justify-center gap-3 rounded-2xl border border-white/55 bg-white/35 p-3 backdrop-blur-sm shadow-[inset_0_1px_2px_rgba(120,80,0,0.04)]">
            {productOriginalImages.length > 0 ? (
              productOriginalImages.map((imgName, index) => (
                <Thumbnail
                  key={`${imgName}-${index}`}
                  src={toImageSrc(toMediaPath(imgName))}
                  alt={`Sketch Image ${index}`}
                  onPreview={setPreviewImage}
                />
              ))
            ) : (
              <p className="text-xs italic text-gray-500">
                No original images available for this product...
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Tab 3D Export chỉ có Gem Position */}
      <div
        className={`grid grid-cols-1 items-stretch gap-6 ${is3D ? "" : "lg:grid-cols-2"}`}
      >
        <ImageBox
          title={processTitle}
          icon={<Package className="h-4 w-4" strokeWidth={2.25} />}
          images={processImages}
          folder={processFolder}
          emptyMessage={`No ${is3D ? "gem position" : "render"} images available for this product...`}
          uploadLabel={`Upload ${processTitle}`}
          deletingImage={deletingImage}
          onPreview={setPreviewImage}
          onUpload={(e) =>
            handleUpload(e, processFolder, processMeta, onUploadSuccess)
          }
          onRemove={(name) => handleRemove(name, processFolder, processMeta)}
        />

        {!is3D && (
          <ImageBox
            title={designTitle}
            icon={<Palette className="h-4 w-4" strokeWidth={2.25} />}
            images={designImages}
            folder={DESIGN_FOLDER}
            emptyMessage={`No ${designTitle.toLowerCase()} available for this product...`}
            uploadLabel={`Upload ${designTitle}`}
            deletingImage={deletingImage}
            onPreview={setPreviewImage}
            onUpload={(e) =>
              handleUpload(e, DESIGN_FOLDER, designMeta, onDesignUploadSuccess)
            }
            onRemove={(name) => handleRemove(name, DESIGN_FOLDER, designMeta)}
          />
        )}
      </div>

      {/* Xem ảnh lớn & tải về */}
      {previewImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-md">
          <div
            className={`relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-white/60 bg-white/85 backdrop-blur-2xl backdrop-saturate-150 supports-backdrop-filter:bg-white/60 ${GLASS_EDGE}`}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/60 bg-white/40 px-6 py-3.5 backdrop-blur-md">
              <span className="text-sm font-bold uppercase tracking-wider text-gray-900">
                Image Preview
              </span>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="cursor-pointer rounded-xl p-1.5 text-gray-600 transition-all duration-200 hover:rotate-90 hover:bg-white/70 hover:text-gray-900 active:scale-90"
                title="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Body */}
            <div className="flex flex-1 items-center justify-center overflow-auto bg-gray-950/90 p-4">
              <img
                src={previewImage}
                alt="Large Preview"
                className="max-h-[70vh] rounded-2xl border border-white/15 object-contain shadow-2xl"
              />
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-3 border-t border-white/60 bg-white/40 px-6 py-3.5 backdrop-blur-md">
              <a
                href={previewImage}
                download={fileNameOf(previewImage)}
                target="_blank"
                rel="noopener noreferrer"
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
                <Download className="relative h-4 w-4" />
                <span className="relative">Download Image</span>
              </a>

              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="cursor-pointer rounded-2xl border border-white/70 bg-white/60 px-5 py-2 text-xs font-bold uppercase tracking-wider text-gray-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-all duration-200 hover:bg-white/85 hover:text-amber-700 active:scale-[0.97]"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
