"use client";

import { useState } from "react";
import { Plus, X, Package, Image as ImageIcon, ArrowLeft } from "lucide-react";
import Link from "next/link";
import { OrderProductTab } from "@/types";
import {
  MATERIAL_OPTIONS,
  GEM_TYPE_OPTIONS,
  CUSTOMER_CODE,
} from "@/components/attribute";

/* ---- Các lớp dùng chung cho hiệu ứng Liquid Glass (đồng bộ Sidebar) ---- */
const GLASS_EDGE =
  "shadow-[0_8px_32px_rgba(120,80,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.25)]";

const GLASS_PANEL =
  "rounded-2xl border border-white/60 bg-white/45 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_4px_16px_rgba(120,80,0,0.06)]";

const GLASS_INPUT =
  "w-full px-3 py-2 text-sm bg-white/60 text-gray-900 border border-white/70 rounded-xl backdrop-blur-sm shadow-[inset_0_1px_2px_rgba(120,80,0,0.06),0_1px_0_rgba(255,255,255,0.8)] transition-all duration-200 focus:bg-white/85 focus:ring-2 focus:ring-amber-400/50 focus:border-amber-400/70 focus:outline-none placeholder:text-gray-400";

const GLASS_AMBER_BTN =
  "group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-2xl border border-white/50 bg-linear-to-b from-amber-300/90 to-amber-500/90 text-white font-bold backdrop-blur-md backdrop-saturate-150 select-none shadow-[0_6px_20px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.7),inset_0_-1px_0_rgba(180,83,9,0.25)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:from-amber-300 hover:to-amber-500 hover:shadow-[0_10px_28px_rgba(245,158,11,0.55),inset_0_1px_0_rgba(255,255,255,0.85)] active:translate-y-0 active:scale-[0.97] cursor-pointer disabled:opacity-60 disabled:pointer-events-none";

export default function BusinessPage() {
  // Quản lý danh sách các tab sản phẩm
  const [products, setProducts] = useState<OrderProductTab[]>([
    {
      id: "prod-1",
      productName: "Product 1",
      noOrder: "0000",
      category: CUSTOMER_CODE[0]?.value,
      customCategory: "",
      dateCreated: new Date().toISOString().split("T")[0],
      dateFinished: "",
      material: MATERIAL_OPTIONS[1]?.value,
      customMaterial: "",
      gemType: GEM_TYPE_OPTIONS[1]?.value,
      customGemType: "",
      imageUrls: [],
      feedback: "",
    },
  ]);

  // Tab đang được chọn
  const [activeTabId, setActiveTabId] = useState<string>("prod-1");
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);

  // Thêm sản phẩm mới (tạo tab mới)
  const handleAddProduct = () => {
    const newId = `prod-${Date.now()}`;
    const nextIdx = products.length + 1;
    const newProduct: OrderProductTab = {
      id: newId,
      productName: `Product ${nextIdx}`,
      noOrder: "0000",
      category: CUSTOMER_CODE[0]?.value,
      customCategory: "",
      dateCreated: new Date().toISOString().split("T")[0],
      dateFinished: "",
      material: MATERIAL_OPTIONS[1]?.value,
      customMaterial: "",
      gemType: GEM_TYPE_OPTIONS[1]?.value,
      customGemType: "",
      imageUrls: [],
      feedback: "",
    };

    setProducts((prev) => [...prev, newProduct]);
    setActiveTabId(newId);
  };

  // Xóa tab sản phẩm
  const handleRemoveProduct = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (products.length === 1) return;

    const updated = products.filter((p) => p.id !== id);
    setProducts(updated);

    if (activeTabId === id) {
      setActiveTabId(updated[updated.length - 1].id);
    }
  };

  // Cập nhật giá trị field cho tab đang active
  const handleFieldChange = <K extends keyof OrderProductTab>(
    field: K,
    value: OrderProductTab[K],
  ) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === activeTabId ? { ...p, [field]: value } : p)),
    );
  };

  // Upload nhiều ảnh cho sản phẩm đang active
  const handleMultipleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files);
    const promises = fileArray.map((file) => {
      return new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });
    });

    Promise.all(promises).then((newImageUrls) => {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === activeTabId
            ? { ...p, imageUrls: [...p.imageUrls, ...newImageUrls] }
            : p,
        ),
      );
    });
    e.target.value = "";
  };

  // Xóa ảnh đơn lẻ
  const handleRemoveImage = (imageIndex: number) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === activeTabId
          ? {
              ...p,
              imageUrls: p.imageUrls.filter((_, idx) => idx !== imageIndex),
            }
          : p,
      ),
    );
  };

  // Lưu toàn bộ danh sách sản phẩm/đơn hàng lên cơ sở dữ liệu Orders
  const handleSaveToDatabase = async () => {
    setIsSaving(true);
    setMessage(null);

    try {
      const processedProducts = [];

      // 1. Duyệt qua từng tab sản phẩm để upload ảnh trước nếu có
      for (const p of products) {
        const finalImageUrls: string[] = [];

        for (const img of p.imageUrls) {
          if (img.startsWith("data:image")) {
            const res = await fetch(img);
            const blob = await res.blob();
            const file = new File([blob], `order_img_${Date.now()}.jpg`, {
              type: blob.type,
            });
            const formData = new FormData();
            formData.append("file", file);
            const uploadRes = await fetch("/api/uploadImage", {
              method: "POST",
              body: formData,
            });
            const uploadResult = await uploadRes.json();
            if (uploadResult.success) {
              finalImageUrls.push(uploadResult.url);
            }
          } else {
            finalImageUrls.push(img);
          }
        }
        // Chuẩn bị dữ liệu chi tiết cho từng sản phẩm
        const custCode =
          p.category === "Other..." ? p.customCategory : p.category;
        const prodCode = p.noOrder;

        const productItem = {
          productName: p.productName,
          productCode: prodCode,
          customerCode: custCode,
          dateCreate: p.dateCreated,
          dateFinished: p.dateFinished,
          feedback: p.feedback,
          image: finalImageUrls.join(","),
          materialType:
            p.material === "Other..." ? p.customMaterial : p.material,
          gemType: p.gemType === "Other..." ? p.customGemType : p.gemType,
          ProductStatus: 1,
        };

        processedProducts.push(productItem);
      }

      // 2. Lấy thông tin từ sản phẩm đầu tiên để tạo OrderID chung
      const firstProduct = products.length > 0 ? products[0] : null;

      const mergCustomerCode = firstProduct
        ? firstProduct.category === "Other..."
          ? firstProduct.customCategory
          : firstProduct.category
        : "LUX";

      const orderNum = firstProduct ? firstProduct.noOrder : "001";

      // 3. Ghép mã OrderID hoàn chỉnh
      const finalOrderID = `${mergCustomerCode}-${orderNum}`;

      // 4. Đóng gói dữ liệu gửi lên API Backend tạo order
      const requestPayload = {
        orderID: finalOrderID,
        customerCode: mergCustomerCode,
        products: processedProducts,
        ProductStatus: 1,
      };

      const response = await fetch("/api/product", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestPayload),
      });

      const responseText = await response.text();
      let result;
      try {
        result = responseText ? JSON.parse(responseText) : {};
      } catch (e) {
        throw new Error(
          `Error Server not type JSON: ${responseText || response.statusText}`,
        );
      }

      if (result.success) {
        try {
          // Lấy trực tiếp mảng productIds từ response POST trả về
          const productIds: number[] =
            result.productIds || (result.productId ? [result.productId] : []);

          if (productIds.length > 0) {
            // Gửi workflow log cho từng sản phẩm vừa tạo
            for (const id of productIds) {
              await fetch("/api/WorkflowLogs", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  productId: Number(id),
                  statusText: "1",
                  timestamp: new Date().toISOString(),
                }),
              });
            }
          } else {
            console.warn("⚠️ Không tìm thấy productIds trong response.");
          }
        } catch (logErr) {
          console.error("Error recording workflow log:", logErr);
        }

        setMessage({
          text: `Order ${finalOrderID} Create Successfully!!`,
          type: "success",
        });
      } else {
        throw new Error(result.message || "Failed to save!");
      }
    } catch (error: any) {
      console.error("Database save error:", error);
      setMessage({
        text: "Error Save DB: " + error.message,
        type: "error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-linear-to-br from-amber-50/70 via-stone-50 to-orange-50/60 pb-16 font-sans text-gray-800">
      {/* Các mảng ánh sáng nền (Ambient blobs) để hiệu ứng kính mờ nổi bật */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-24 -left-24 h-96 w-96 rounded-full bg-amber-300/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed right-0 bottom-0 h-96 w-96 rounded-full bg-orange-200/30 blur-3xl"
      />

      <main className="relative mx-auto max-w-5xl space-y-6 px-4 pt-8 sm:px-6 lg:px-8">
        {/* ================= MAIN GLASS CARD ================= */}
        <div
          className={`relative overflow-hidden rounded-3xl border border-white/60 bg-white/85 p-6 backdrop-blur-2xl backdrop-saturate-150 supports-backdrop-filter:bg-white/40 sm:p-7 ${GLASS_EDGE} space-y-6`}
        >
          {/* Lớp ánh sáng khuếch tán phủ mặt kính */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/65 via-white/10 to-amber-200/20"
          />

          <div className="relative space-y-6">
            {/* ================= HEADER & TAB NAVIGATION ================= */}
            <div className="space-y-4 border-b border-white/60 pb-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="grid h-9 w-9 place-items-center rounded-xl border border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white shadow-[0_4px_14px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.7)]">
                    <Package className="h-4.5 w-4.5" strokeWidth={2.25} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold uppercase tracking-tight text-gray-900 sm:text-lg">
                      Order Initialization &amp; Crafting Details
                    </h2>
                    <p className="text-[11px] font-semibold text-amber-700/90">
                      {products.length} product tab(s) in this order
                    </p>
                  </div>
                </div>

                {/* ADD PRODUCT BUTTON */}
                <button
                  type="button"
                  onClick={handleAddProduct}
                  className={`${GLASS_AMBER_BTN} py-1.5 pl-1.5 pr-3.5 text-xs`}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-2 top-0 h-1/2 rounded-b-full bg-linear-to-b from-white/50 to-transparent"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-linear-to-r from-transparent via-white/60 to-transparent opacity-0 transition-all duration-700 ease-out group-hover:left-[130%] group-hover:opacity-100"
                  />
                  <span className="relative grid h-6 w-6 place-items-center rounded-lg border border-white/50 bg-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]">
                    <Plus
                      className="h-3.5 w-3.5 transition-transform duration-300 group-hover:rotate-90"
                      strokeWidth={2.5}
                    />
                  </span>
                  <span className="relative">Add Product</span>
                </button>
              </div>

              {/* PRODUCT TABS BAR */}
              <div className="flex items-center gap-2 overflow-x-auto pt-1 pb-1">
                {products.map((prod) => {
                  const isActive = prod.id === activeTabId;
                  return (
                    <div
                      key={prod.id}
                      onClick={() => setActiveTabId(prod.id)}
                      className={`group relative flex shrink-0 cursor-pointer items-center gap-2 overflow-hidden rounded-2xl border px-3 py-1.5 text-xs font-bold transition-all duration-300 select-none active:scale-[0.97] ${
                        isActive
                          ? "border-white/50 bg-linear-to-b from-amber-300/90 to-amber-500/90 text-white shadow-[0_6px_16px_rgba(245,158,11,0.4),inset_0_1px_0_rgba(255,255,255,0.7)]"
                          : "border-white/60 bg-white/45 text-gray-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] hover:bg-white/70 hover:text-amber-700"
                      }`}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-2 top-0 h-1/2 rounded-b-full bg-linear-to-b from-white/45 to-transparent"
                        />
                      )}
                      <Package className="relative h-3.5 w-3.5" />
                      <span className="relative">{prod.productName}</span>
                      {products.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => handleRemoveProduct(prod.id, e)}
                          className={`relative rounded-full p-0.5 transition-colors cursor-pointer ${
                            isActive
                              ? "text-white hover:bg-white/25"
                              : "text-gray-500 hover:bg-amber-200/70 hover:text-amber-900"
                          }`}
                          title="Remove product"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ================= RENDER ACTIVE TAB CONTENT ================= */}
            {products.map((prod) => {
              const isActive = prod.id === activeTabId;
              if (!isActive) return null;

              return (
                <div key={prod.id} className="space-y-6">
                  {/* Tên sản phẩm chỉnh sửa trực tiếp */}
                  <div>
                    <label className="mb-1 block px-1 text-[10px] font-bold uppercase tracking-wider text-gray-500">
                      Product Name
                    </label>
                    <input
                      type="text"
                      value={prod.productName}
                      onChange={(e) =>
                        handleFieldChange("productName", e.target.value)
                      }
                      placeholder="Enter product name..."
                      className="w-full rounded-xl border border-white/60 bg-white/40 px-3.5 py-2 text-base font-bold uppercase tracking-tight text-amber-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] transition-all focus:border-amber-400/70 focus:bg-white/75 focus:ring-2 focus:ring-amber-400/40 focus:outline-none"
                    />
                  </div>

                  {/* TABLE 1: GENERAL INFORMATION */}
                  <div className="space-y-2">
                    <span className="inline-block px-1 text-xs font-bold uppercase tracking-wider text-amber-800">
                      1. General Information
                    </span>
                    <div className={`overflow-x-auto ${GLASS_PANEL}`}>
                      <table className="w-full text-left text-sm text-gray-700">
                        <thead className="border-b border-white/60 bg-amber-100/40 text-[11px] font-bold uppercase tracking-wider text-amber-900/90">
                          <tr>
                            <th className="w-40 px-3.5 py-3">No. Order</th>
                            <th className="min-w-52 px-3.5 py-3">
                              Customer Code
                            </th>
                            <th className="w-44 px-3.5 py-3">Date Created</th>
                            <th className="w-44 px-3.5 py-3">Date Finished</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            {/* No.Order */}
                            <td className="p-2.5 align-top">
                              <input
                                type="text"
                                value={prod.noOrder}
                                onChange={(e) =>
                                  handleFieldChange("noOrder", e.target.value)
                                }
                                className={`${GLASS_INPUT} font-bold`}
                              />
                            </td>
                            {/* CustomerCode */}
                            <td className="space-y-1.5 p-2.5 align-top">
                              <select
                                value={prod.category}
                                onChange={(e) =>
                                  handleFieldChange("category", e.target.value)
                                }
                                className={`${GLASS_INPUT} cursor-pointer`}
                              >
                                <option value="">
                                  -- Select Custom Code --
                                </option>
                                {CUSTOMER_CODE.map((opt, idx) => {
                                  const val =
                                    typeof opt === "object" && opt !== null
                                      ? opt.value
                                      : opt;
                                  const lbl =
                                    typeof opt === "object" && opt !== null
                                      ? opt.label
                                      : opt;

                                  return (
                                    <option key={idx} value={val}>
                                      {lbl}
                                    </option>
                                  );
                                })}
                              </select>
                              {prod.category === "Other..." && (
                                <input
                                  type="text"
                                  value={prod.customCategory}
                                  onChange={(e) =>
                                    handleFieldChange(
                                      "customCategory",
                                      e.target.value,
                                    )
                                  }
                                  placeholder="Enter custom name..."
                                  className={`${GLASS_INPUT} py-1.5 text-xs`}
                                />
                              )}
                            </td>
                            {/* DateCreate */}
                            <td className="p-2.5 align-top">
                              <input
                                type="date"
                                value={prod.dateCreated}
                                onChange={(e) =>
                                  handleFieldChange(
                                    "dateCreated",
                                    e.target.value,
                                  )
                                }
                                className={`${GLASS_INPUT} text-xs`}
                              />
                            </td>
                            {/* DateFinish */}
                            <td className="p-2.5 align-top">
                              <input
                                type="date"
                                value={prod.dateFinished}
                                onChange={(e) =>
                                  handleFieldChange(
                                    "dateFinished",
                                    e.target.value,
                                  )
                                }
                                className={`${GLASS_INPUT} text-xs`}
                              />
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* TABLE 2: TECHNICAL DETAILS */}
                  <div className="space-y-2">
                    <span className="inline-block px-1 text-xs font-bold uppercase tracking-wider text-amber-800">
                      2. Technical Details
                    </span>
                    <div className={`overflow-x-auto ${GLASS_PANEL}`}>
                      <table className="w-full text-left text-sm text-gray-700">
                        <thead className="border-b border-white/60 bg-amber-100/40 text-[11px] font-bold uppercase tracking-wider text-amber-900/90">
                          <tr>
                            <th className="w-1/2 px-3.5 py-3">MATERIAL</th>
                            <th className="w-1/2 px-3.5 py-3">GEM TYPE</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr>
                            {/* Chất liệu */}
                            <td className="space-y-1.5 p-2.5 align-top">
                              <select
                                value={prod.material}
                                onChange={(e) =>
                                  handleFieldChange("material", e.target.value)
                                }
                                className={`${GLASS_INPUT} cursor-pointer`}
                              >
                                {MATERIAL_OPTIONS.map((opt, idx) => {
                                  const val =
                                    typeof opt === "object" && opt !== null
                                      ? opt.value
                                      : opt;
                                  const lbl =
                                    typeof opt === "object" && opt !== null
                                      ? opt.label
                                      : opt;

                                  return (
                                    <option key={idx} value={val}>
                                      {lbl}
                                    </option>
                                  );
                                })}
                              </select>
                              {prod.material === "Other..." && (
                                <input
                                  type="text"
                                  value={prod.customMaterial}
                                  onChange={(e) =>
                                    handleFieldChange(
                                      "customMaterial",
                                      e.target.value,
                                    )
                                  }
                                  placeholder="Enter custom material..."
                                  className={`${GLASS_INPUT} py-1.5 text-xs`}
                                />
                              )}
                            </td>
                            {/* Gem Type */}
                            <td className="space-y-1.5 p-2.5 align-top">
                              <select
                                value={prod.gemType}
                                onChange={(e) =>
                                  handleFieldChange("gemType", e.target.value)
                                }
                                className={`${GLASS_INPUT} cursor-pointer`}
                              >
                                {GEM_TYPE_OPTIONS.map((opt, idx) => {
                                  const val =
                                    typeof opt === "object" && opt !== null
                                      ? opt.value
                                      : opt;
                                  const lbl =
                                    typeof opt === "object" && opt !== null
                                      ? opt.label
                                      : opt;

                                  return (
                                    <option key={idx} value={val}>
                                      {lbl}
                                    </option>
                                  );
                                })}
                              </select>
                              {prod.gemType === "Other..." && (
                                <input
                                  type="text"
                                  value={prod.customGemType}
                                  onChange={(e) =>
                                    handleFieldChange(
                                      "customGemType",
                                      e.target.value,
                                    )
                                  }
                                  placeholder="Enter custom gem type..."
                                  className={`${GLASS_INPUT} py-1.5 text-xs`}
                                />
                              )}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* 3: IMAGES */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between px-1">
                      <span className="text-xs font-bold uppercase tracking-wider text-amber-800">
                        3. Images
                      </span>
                      <span className="rounded-full border border-white/60 bg-white/50 px-2.5 py-0.5 text-[11px] font-semibold text-gray-600">
                        {prod.imageUrls.length} image(s)
                      </span>
                    </div>

                    <div
                      className={`grid grid-cols-2 gap-4 p-4 sm:grid-cols-3 lg:grid-cols-4 ${GLASS_PANEL}`}
                    >
                      {prod.imageUrls.map((url, imgIdx) => (
                        <div
                          key={imgIdx}
                          className="group relative aspect-square overflow-hidden rounded-2xl border border-white/70 bg-white/60 shadow-[0_6px_18px_rgba(120,80,0,0.08)]"
                        >
                          <img
                            src={url}
                            alt={`Preview ${imgIdx + 1}`}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />

                          {/* Số thứ tự */}
                          <span className="absolute top-2 left-2 rounded-lg border border-white/30 bg-black/45 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-md">
                            {imgIdx + 1}
                          </span>

                          {/* Nút xóa */}
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(imgIdx)}
                            className="absolute top-2 right-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-white/30 bg-black/55 text-white opacity-0 backdrop-blur-md transition-all hover:bg-red-500/90 group-hover:opacity-100"
                            title="Delete image"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ))}

                      {/* Ô upload cùng kích thước với ảnh */}
                      <label
                        className="group flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-amber-300/70 bg-white/40 text-amber-700/70 backdrop-blur-sm transition-all duration-300 hover:border-amber-400 hover:bg-white/70 hover:text-amber-700"
                        title="Upload images"
                      >
                        <span className="grid h-11 w-11 place-items-center rounded-xl border border-white/60 bg-white/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-transform duration-300 group-hover:scale-110">
                          <ImageIcon className="h-6 w-6" />
                        </span>
                        <span className="text-xs font-bold">Add images</span>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={handleMultipleImageUpload}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  {/* 4: FEEDBACK */}
                  <div className="space-y-2">
                    <span className="inline-block px-1 text-xs font-bold uppercase tracking-wider text-amber-800">
                      4. Feedback
                    </span>
                    <textarea
                      value={prod.feedback}
                      onChange={(e) =>
                        handleFieldChange("feedback", e.target.value)
                      }
                      placeholder="Enter feedback..."
                      className={`${GLASS_INPUT} resize-none rounded-2xl`}
                      rows={3}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Notification */}
        {message && (
          <div
            className={`rounded-2xl border px-4 py-3 text-sm font-semibold backdrop-blur-xl shadow-[0_6px_20px_rgba(0,0,0,0.06),inset_0_1px_0_rgba(255,255,255,0.75)] ${
              message.type === "success"
                ? "border-emerald-200/80 bg-emerald-50/75 text-emerald-800"
                : "border-red-200/80 bg-red-50/75 text-red-700"
            }`}
          >
            {message.text}
          </div>
        )}

        {/* Action Button Footer */}
        <div className="flex items-center justify-between gap-3 pt-1">
          {/* Go back Counting */}
          <Link
            href="/counting"
            className="group inline-flex items-center gap-2 rounded-2xl border border-white/70 bg-white/55 px-4 py-2.5 text-sm font-bold text-gray-700 backdrop-blur-xl shadow-[0_6px_18px_rgba(120,80,0,0.08),inset_0_1px_0_rgba(255,255,255,0.9)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/80 hover:text-amber-700 active:scale-[0.97]"
          >
            <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
            <span>Go back</span>
          </Link>

          {/* Create Order */}
          <button
            type="button"
            disabled={isSaving}
            onClick={handleSaveToDatabase}
            className={`${GLASS_AMBER_BTN} px-6 py-2.5 text-sm uppercase tracking-wide`}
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
                <span className="relative h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                <span className="relative">Saving to database...</span>
              </>
            ) : (
              <span className="relative">Create Order</span>
            )}
          </button>
        </div>
      </main>
    </div>
  );
}
