"use client";

import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { Trash2, Upload, X } from "lucide-react";
import GlassSelect from "@/components/glass-select";
import {
  GlassModal,
  GlassCell,
  GlassInput,
  GlassTextarea,
  GlassButton,
  GlassSpinner,
  GLASS_INSET,
  cx,
} from "@/components/ui/glass";
import { CUSTOMER_CODE, DropdownOption } from "@/components/attribute";
import {
  ProductEditForm,
  PendingFileItem,
  EditProductModalProps,
} from "@/types";

const EMPTY_FORM: ProductEditForm = {
  orderID: "",
  productCode: "",
  customerCode: "",
  productName: "",
  dateCreate: "",
  dateFinished: "",
  feedback: "",
  images: [],
};

function toDateInput(val: unknown): string {
  if (!val) return "";
  return String(val).slice(0, 10);
}

function normalizeImagePath(raw?: string | null): string {
  if (!raw) return "";
  let value = String(raw)
    .trim()
    .replace(/^["']+|["']+$/g, "");
  if (!value) return "";

  if (/^https?:\/\//i.test(value) || value.startsWith("blob:")) {
    return value;
  }

  const queryIdx = value.indexOf("?path=");
  if (queryIdx !== -1) {
    value = value
      .slice(queryIdx + 6)
      .split("&")[0]
      .split("?")[0];
  }

  if (/%[0-9A-Fa-f]{2}/.test(value)) {
    try {
      value = decodeURIComponent(value);
    } catch {
      // Giữ nguyên nếu decode lỗi
    }
  }

  return value
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .replace(/^api\/images\//i, "")
    .trim();
}

function parseImageList(raw?: unknown): string[] {
  if (!raw) return [];
  const parts = Array.isArray(raw)
    ? raw.flatMap((entry) => String(entry).split(","))
    : String(raw).split(",");

  const cleaned = parts.map((item) => normalizeImagePath(item)).filter(Boolean);

  return Array.from(new Set(cleaned));
}

function extractRawImages(raw: Record<string, unknown>): unknown {
  return (
    raw.Image ??
    raw.image ??
    raw.ProductImage ??
    raw.productImage ??
    raw.DesignImg ??
    raw.designImg ??
    ""
  );
}

// Khớp 100% với buildMediaImageUrl bên PictureFrame
function buildPreviewUrl(raw?: string | null): string {
  if (!raw) return "";
  const trimmed = String(raw).trim();
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("blob:")) {
    return trimmed;
  }

  const normalized = normalizeImagePath(trimmed);
  if (!normalized) return "";

  return `/api/images?path=${encodeURIComponent(normalized)}`;
}

function mapRawToForm(raw: Record<string, unknown>): ProductEditForm {
  return {
    orderID: String(raw.OrderID ?? raw.orderID ?? raw.orderId ?? "").trim(),
    productCode: String(raw.ProductCode ?? raw.productCode ?? "").trim(),
    customerCode: String(raw.CustomerCode ?? raw.customerCode ?? "").trim(),
    productName: String(raw.ProductName ?? raw.productName ?? "").trim(),
    dateCreate: toDateInput(raw.DateCreate ?? raw.dateCreate),
    dateFinished: toDateInput(raw.DateFinished ?? raw.dateFinished),
    feedback: String(raw.Feedback ?? raw.feedback ?? "").trim(),
    images: parseImageList(extractRawImages(raw)),
  };
}

export default function EditProductModal({
  isOpen,
  productId,
  initialData,
  onClose,
  onUpdated,
}: EditProductModalProps) {
  const [form, setForm] = useState<ProductEditForm>(EMPTY_FORM);
  const [pendingFiles, setPendingFiles] = useState<PendingFileItem[]>([]);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const uid = useId();

  useEffect(() => {
    if (!isOpen || !productId) return;

    let cancelled = false;
    setErrorMsg("");
    setBrokenImages({});
    setPendingFiles((prev) => {
      prev.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      return [];
    });

    if (initialData) {
      setForm(mapRawToForm(initialData));
    } else {
      setForm(EMPTY_FORM);
    }

    const loadProductDetail = async () => {
      setLoadingDetail(true);
      try {
        const res = await fetch(
          `/api/product?productID=${encodeURIComponent(String(productId))}`,
          { cache: "no-store" },
        );
        const data = await res.json();
        const productRecord = data?.product || data?.data || null;

        if (!cancelled && res.ok && data?.success !== false && productRecord) {
          setForm(mapRawToForm(productRecord));
        }
      } catch (err) {
        console.error("Không tải được chi tiết sản phẩm:", err);
      } finally {
        if (!cancelled) {
          setLoadingDetail(false);
        }
      }
    };

    loadProductDetail();

    return () => {
      cancelled = true;
    };
  }, [isOpen, productId, initialData]);

  // Chỉ thu hồi blob URL khi modal bị huỷ. Bản cũ để [pendingFiles] làm dependency
  // nên mỗi lần thêm ảnh, cleanup lại thu hồi URL của các ảnh đã chọn trước đó
  // và preview của chúng bị vỡ.
  const pendingRef = useRef<PendingFileItem[]>([]);
  useEffect(() => {
    pendingRef.current = pendingFiles;
  }, [pendingFiles]);
  useEffect(() => {
    return () => {
      pendingRef.current.forEach((item) =>
        URL.revokeObjectURL(item.previewUrl),
      );
    };
  }, []);

  const customerOptions = useMemo<DropdownOption[]>(() => {
    const activeList = CUSTOMER_CODE.filter((opt) => opt.isActive !== false);
    const currentCode = form.customerCode.trim();

    if (
      currentCode &&
      !activeList.some(
        (opt) => opt.value.toLowerCase() === currentCode.toLowerCase(),
      )
    ) {
      return [
        {
          id: `current-${currentCode}`,
          value: currentCode,
          label: currentCode,
          isActive: true,
        },
        ...activeList,
      ];
    }

    return activeList;
  }, [form.customerCode]);

  const selectOptions = useMemo<DropdownOption[]>(
    () => [
      {
        id: "none",
        value: "",
        label: "-- Select CustomerCode --",
        isActive: true,
      },
      ...customerOptions,
    ],
    [customerOptions],
  );

  if (!isOpen || !productId) return null;

  const handleFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const validFiles = files.filter((file) => file.type.startsWith("image/"));
    if (validFiles.length !== files.length) {
      setErrorMsg("Một số file không phải hình ảnh hợp lệ đã được bỏ qua.");
    } else {
      setErrorMsg("");
    }

    const mapped: PendingFileItem[] = validFiles.map((file, idx) => ({
      id: `${Date.now()}-${idx}-${file.name}`,
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    setPendingFiles((prev) => [...prev, ...mapped]);
    e.target.value = "";
  };

  const handleRemoveExistingImage = (indexToRemove: number) => {
    setForm((prev) => ({
      ...prev,
      images: prev.images.filter((_, idx) => idx !== indexToRemove),
    }));
  };

  const handleRemovePendingFile = (idToRemove: string) => {
    setPendingFiles((prev) => {
      const target = prev.find((item) => item.id === idToRemove);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== idToRemove);
    });
  };

  const handleClearAllImages = () => {
    setPendingFiles((prev) => {
      prev.forEach((item) => URL.revokeObjectURL(item.previewUrl));
      return [];
    });
    setForm((prev) => ({ ...prev, images: [] }));
  };

  const uploadPendingFiles = async (): Promise<string[]> => {
    if (pendingFiles.length === 0) return [];

    const uploadedPaths: string[] = [];

    for (const item of pendingFiles) {
      const formData = new FormData();
      formData.append("file", item.file);

      const uploadRes = await fetch("/api/uploadImage", {
        method: "POST",
        body: formData,
      });

      const uploadData = await uploadRes.json().catch(() => ({}));
      if (!uploadRes.ok) {
        throw new Error(
          uploadData?.error ||
            uploadData?.message ||
            `Upload ảnh thất bại (HTTP ${uploadRes.status})`,
        );
      }

      const rawServerTarget =
        uploadData.path ||
        uploadData.relativePath ||
        uploadData.url ||
        (uploadData.filename ? `raw/${uploadData.filename}` : "");

      const normalized = normalizeImagePath(rawServerTarget);
      if (!normalized) {
        throw new Error("Server không trả về đường dẫn ảnh sau khi upload.");
      }

      uploadedPaths.push(normalized);
    }

    return uploadedPaths;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.productName.trim()) {
      setErrorMsg("Vui lòng nhập tên sản phẩm.");
      return;
    }

    setSaving(true);
    setErrorMsg("");

    try {
      const newlyUploadedPaths = await uploadPendingFiles();
      const finalImages = Array.from(
        new Set([...form.images, ...newlyUploadedPaths]),
      );

      const payload = {
        productID: Number(
          isNaN(Number(productId)) ? productId : Number(productId),
        ),
        OrderID: form.orderID.trim(),
        ProductCode: form.productCode.trim(),
        CustomerCode: form.customerCode.trim(),
        ProductName: form.productName.trim(),
        DateCreate: form.dateCreate || null,
        DateFinished: form.dateFinished || null,
        Feedback: form.feedback.trim(),
        Image: finalImages.join(","),
      };

      const res = await fetch("/api/product", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok || data.success === false) {
        throw new Error(
          data.message || `Cập nhật thất bại (HTTP ${res.status})`,
        );
      }

      onUpdated?.(payload);
      onClose();
    } catch (err: any) {
      console.error("Lỗi cập nhật sản phẩm:", err);
      setErrorMsg(err?.message || "Có lỗi xảy ra khi cập nhật sản phẩm.");
    } finally {
      setSaving(false);
    }
  };

  const totalImageCount = form.images.length + pendingFiles.length;

  return (
    <GlassModal
      open={isOpen}
      onClose={onClose}
      busy={saving}
      title={
        <>
          Update Product{" "}
          <span className="text-amber-600">
            {form.productName || `#${productId}`}
          </span>
        </>
      }
      footer={
        <>
          <GlassButton onClick={onClose} disabled={saving}>
            Cancel
          </GlassButton>
          <GlassButton
            variant="primary"
            type="submit"
            form={`${uid}-form`}
            disabled={saving || loadingDetail}
          >
            {saving && <GlassSpinner className="text-white" />}
            {saving ? "Updating..." : "Update"}
          </GlassButton>
        </>
      }
    >
      {loadingDetail && (
        <div
          role="status"
          className={cx(
            GLASS_INSET,
            "mb-3 flex items-center gap-2 px-3 py-2 text-xs font-semibold text-amber-800",
          )}
        >
          <GlassSpinner />
          Loading data information #{productId}...
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="mb-3 rounded-2xl border border-red-200/80 bg-red-50/70 px-3 py-2 text-xs font-semibold text-red-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] sm:text-sm"
        >
          {errorMsg}
        </div>
      )}

      <form
        id={`${uid}-form`}
        onSubmit={handleSubmit}
        className="space-y-3 sm:space-y-4"
      >
        {/* ProductCode & CustomerCode */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <GlassCell label="ProductCode" htmlFor={`${uid}-code`}>
            <GlassInput
              id={`${uid}-code`}
              type="text"
              value={form.productCode}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, productCode: e.target.value }))
              }
            />
          </GlassCell>

          <GlassCell label="CustomerCode">
            <GlassSelect
              options={selectOptions}
              value={form.customerCode}
              ariaLabel="CustomerCode"
              onChange={(next) =>
                setForm((prev) => ({ ...prev, customerCode: next }))
              }
            />
          </GlassCell>
        </div>

        {/* ProductName */}
        <GlassCell label="ProductName *" htmlFor={`${uid}-name`}>
          <GlassInput
            id={`${uid}-name`}
            type="text"
            required
            value={form.productName}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, productName: e.target.value }))
            }
          />
        </GlassCell>

        {/* Dates */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <GlassCell label="DateCreate" htmlFor={`${uid}-created`}>
            <GlassInput
              id={`${uid}-created`}
              type="date"
              value={form.dateCreate}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, dateCreate: e.target.value }))
              }
            />
          </GlassCell>

          <GlassCell label="DateFinished" htmlFor={`${uid}-finished`}>
            <GlassInput
              id={`${uid}-finished`}
              type="date"
              value={form.dateFinished}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, dateFinished: e.target.value }))
              }
            />
          </GlassCell>
        </div>

        {/* Feedback */}
        <GlassCell label="Feedback" htmlFor={`${uid}-feedback`}>
          <GlassTextarea
            id={`${uid}-feedback`}
            rows={2}
            value={form.feedback}
            onChange={(e) =>
              setForm((prev) => ({ ...prev, feedback: e.target.value }))
            }
          />
        </GlassCell>

        {/* Chọn nhiều ảnh + Preview */}
        <div className={cx(GLASS_INSET, "space-y-2.5 p-3")}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 sm:text-xs">
              Product Images ({totalImageCount})
            </span>
            <div className="flex items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/70 bg-white/60 px-2.5 py-1 text-xs font-bold text-amber-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-all duration-300 focus-within:ring-4 focus-within:ring-amber-300/40 hover:border-amber-200 hover:bg-white/80">
                <Upload className="h-3.5 w-3.5" />
                <span>Choose Images</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={handleFilesChange}
                  className="sr-only"
                />
              </label>

              {totalImageCount > 0 && (
                <button
                  type="button"
                  onClick={handleClearAllImages}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-red-200/70 bg-red-50/60 px-2.5 py-1 text-xs font-bold text-red-700 transition-all duration-300 hover:bg-red-100/70 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-300/40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear All</span>
                </button>
              )}
            </div>
          </div>

          {totalImageCount > 0 ? (
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
              {form.images.map((imgPath, idx) => {
                const previewSrc = buildPreviewUrl(imgPath);
                const isBroken = Boolean(brokenImages[imgPath]);

                return (
                  <div
                    key={`existing-${imgPath}-${idx}`}
                    className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl border border-white/70 bg-white/55 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
                  >
                    {isBroken ? (
                      <span className="break-all px-1 text-center text-[10px] font-semibold text-red-500">
                        Lỗi ảnh: {imgPath}
                      </span>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={previewSrc}
                        alt={`Image ${idx + 1}`}
                        onError={() =>
                          setBrokenImages((prev) => ({
                            ...prev,
                            [imgPath]: true,
                          }))
                        }
                        className="h-full w-full rounded-xl object-contain"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveExistingImage(idx)}
                      title="Remove image"
                      aria-label={`Remove image ${idx + 1}`}
                      className="absolute right-1 top-1 grid h-6 w-6 cursor-pointer place-items-center rounded-full bg-amber-950/60 text-white backdrop-blur-sm transition-colors hover:bg-red-600 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-300/40"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}

              {pendingFiles.map((item) => (
                <div
                  key={item.id}
                  className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl border border-amber-300/80 bg-white/55 p-1 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="h-full w-full rounded-xl object-contain"
                  />
                  <span className="absolute bottom-1 left-1 rounded-lg border border-white/50 bg-linear-to-b from-amber-300 to-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-[0_2px_8px_rgba(245,158,11,0.4)]">
                    New
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemovePendingFile(item.id)}
                    title="Remove selected image"
                    aria-label={`Remove ${item.file.name}`}
                    className="absolute right-1 top-1 grid h-6 w-6 cursor-pointer place-items-center rounded-full bg-amber-950/60 text-white backdrop-blur-sm transition-colors hover:bg-red-600 focus:outline-none focus-visible:ring-4 focus-visible:ring-red-300/40"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-4 text-center text-xs font-semibold italic text-amber-700/45">
              No images selected
            </div>
          )}
        </div>
      </form>
    </GlassModal>
  );
}
