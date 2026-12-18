"use client";

import { useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Coins, DollarSign, Package } from "lucide-react";
import Nav from "@/components/navigation";
import Fillter from "@/components/fillter";
import Meterials from "@/DesignComponent/material";
import Footer from "@/components/order-list/footerButton";
import ListOrder from "@/components/order-list";
import Laboratory, {
  ProductionCostFormHandle,
} from "@/CountingComponent/labor";
import ExtendGemstone from "@/CountingComponent/extend-gemstone";
import MenuLeft from "@/components/menuleft";
import Label from "@/components/labelProductName";
import Notification from "@/components/notification";

/* ---- Các lớp dùng chung cho hiệu ứng Liquid Glass (đồng bộ Sidebar & DesignPage) ---- */
const GLASS_EDGE =
  "shadow-[0_8px_32px_rgba(120,80,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.25)]";

const GLASS_CARD = `relative overflow-hidden rounded-3xl border border-white/60 bg-white/80 backdrop-blur-2xl backdrop-saturate-150 supports-backdrop-filter:bg-white/40 ${GLASS_EDGE}`;

const GLASS_INPUT =
  "w-full rounded-xl border border-white/70 bg-white/65 px-3.5 py-2 text-sm font-medium text-gray-900 backdrop-blur-sm shadow-[inset_0_1px_2px_rgba(120,80,0,0.06),0_1px_0_rgba(255,255,255,0.85)] transition-all duration-200 placeholder:text-gray-400 focus:border-amber-400/70 focus:bg-white/90 focus:ring-2 focus:ring-amber-400/50 focus:outline-none";

export default function CoutingPage() {
  const searchParams = useSearchParams();
  const productId = Number(searchParams.get("productId")) || null;

  // 1. Tạo ref để liên kết từ cha xuống component Laboratory
  const labFormRef = useRef<ProductionCostFormHandle>(null);
  const [isSaving, setIsSaving] = useState(false);

  // 2. Hàm xử lý khi bấm nút Save ở Footer
  const handleSaveAll = async () => {
    if (!labFormRef.current) {
      alert("Form reference not found!");
      return;
    }

    try {
      setIsSaving(true);

      // 1. Lưu form Laboratory trước
      await labFormRef.current.saveData();

      if (!productId) {
        alert("⚠️ Laboratory saved, Product ID has not yet been identified");
        return;
      }

      const numericProductId = Number(productId);
      const timestamp = new Date().toISOString();

      // 2.1. Cập nhật Status = 3 trong bảng Products
      const updateRes = await fetch("/api/product", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: numericProductId,
          productStatus: 3,
        }),
      });
      const updateResult = await updateRes.json();
      if (!updateRes.ok || !updateResult.success) {
        throw new Error(
          updateResult.message || "Failed to update product status!",
        );
      }

      // 2.2. Gửi log real-time lên WorkflowLogs
      const logRes = await fetch("/api/WorkflowLogs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: numericProductId,
          timestamp,
        }),
      });
      const logResult = await logRes.json();
      if (!logRes.ok || !logResult.success) {
        throw new Error(logResult.message || "Failed to record workflow log!");
      }
    } catch (error: any) {
      console.error("❌ Error:", error);
      alert("Error saving: " + error.message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="relative min-h-screen overflow-x-clip bg-linear-to-br from-amber-50/75 via-stone-50 to-orange-50/65 pb-16 font-sans text-gray-800">
      {/* Ambient blobs cho hiệu ứng kính mờ */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-28 -left-24 h-96 w-96 rounded-full bg-amber-300/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed right-0 bottom-0 h-96 w-96 rounded-full bg-orange-200/30 blur-3xl"
      />

      {/* Thanh điều hướng */}
      <Nav />

      <main className="relative mx-auto max-w-350 space-y-6 px-4 pt-24 sm:px-6 lg:px-8">
        {/* THANH BỘ LỌC TÌM KIẾM THEO MÃ KHÁCH HÀNG */}
        <Notification notifications={[]} />
        <Fillter />

        {/* LAYOUT 2 CỘT */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          {/* CỘT TRÁI: DANH SÁCH ĐƠN HÀNG */}
          <div className="space-y-6 lg:col-span-4">
            <ListOrder />

            {/* CÁC NÚT BẤM THAO TÁC (LƯU - CẬP NHẬT - IN) */}
            <div className={`${GLASS_CARD} p-4`}>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/60 via-white/10 to-amber-200/15"
              />
              <div className="relative flex items-center justify-between gap-3">
                <div className="flex-1">
                  <Footer onSave={handleSaveAll} />
                </div>
                {isSaving && (
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/70 bg-white/65 px-3 py-1 text-[11px] font-bold text-amber-800 backdrop-blur-sm">
                    <span className="h-3 w-3 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
                    Saving...
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* CỘT PHẢI: CHI TIẾT SẢN PHẨM & SẢN XUẤT */}
          <div className="space-y-6 lg:col-span-8">
            {/* Label hiển thị ProductName */}
            <Label isEditable={false} />

            <div className="max-h-screen space-y-6 overflow-y-auto pr-1">
              {/* THÔNG TIN GIÁ THỊ TRƯỜNG */}
              <div className={`${GLASS_CARD} space-y-4 p-6`}>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/65 via-white/10 to-amber-200/20"
                />
                <div className="relative space-y-4">
                  <div className="flex items-center gap-3 border-b border-white/60 pb-3.5">
                    <div className="grid h-9 w-9 place-items-center rounded-xl border border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white shadow-[0_4px_14px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.7)]">
                      <Coins className="h-4.5 w-4.5" strokeWidth={2.25} />
                    </div>
                    <h2 className="text-base font-bold uppercase tracking-tight text-gray-900 sm:text-lg">
                      Current Gold &amp; Silver Market Prices
                    </h2>
                  </div>

                  <form className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-1.5">
                      <label className="px-1 text-[11px] font-bold uppercase tracking-wider text-amber-900">
                        Gold Price
                      </label>
                      <input
                        type="text"
                        placeholder="Updating price..."
                        className={`${GLASS_INPUT} font-mono`}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="px-1 text-[11px] font-bold uppercase tracking-wider text-amber-900">
                        Silver Price
                      </label>
                      <input
                        type="text"
                        placeholder="Updating price..."
                        className={`${GLASS_INPUT} font-mono`}
                      />
                    </div>
                  </form>
                </div>
              </div>

              {/* KHỐI 1: THÔNG TIN SẢN PHẨM */}
              <div className={`${GLASS_CARD} space-y-6 p-6`}>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/65 via-white/10 to-amber-200/20"
                />
                <div className="relative space-y-6">
                  <div className="flex items-center gap-3 border-b border-white/60 pb-3.5">
                    <div className="grid h-9 w-9 place-items-center rounded-xl border border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white shadow-[0_4px_14px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.7)]">
                      <Package className="h-4.5 w-4.5" strokeWidth={2.25} />
                    </div>
                    <h2 className="text-base font-bold uppercase tracking-tight text-gray-900 sm:text-lg">
                      DETAILS PRODUCTS
                    </h2>
                  </div>
                  <Meterials onDataChange={() => {}} disabled={true} />
                  <ExtendGemstone />
                </div>
              </div>

              {/* Labor Các khoản chi phí - Truyền ref và productId xuống */}
              <Laboratory ref={labFormRef} productId={productId} />

              {/* PRODUCT PRICE */}
              <div className={`${GLASS_CARD} space-y-4 p-6`}>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/65 via-white/10 to-amber-200/20"
                />
                <div className="relative space-y-4">
                  <div className="flex items-center gap-3 border-b border-white/60 pb-3.5">
                    <div className="grid h-9 w-9 place-items-center rounded-xl border border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white shadow-[0_4px_14px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.7)]">
                      <DollarSign className="h-4.5 w-4.5" strokeWidth={2.25} />
                    </div>
                    <h2 className="text-base font-bold uppercase tracking-tight text-gray-900 sm:text-lg">
                      Product Price
                    </h2>
                  </div>

                  <form className="flex flex-col gap-1.5">
                    <input
                      type="text"
                      placeholder="Product Price"
                      className={`${GLASS_INPUT} font-mono`}
                    />
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="ml-64">
          <MenuLeft />
        </div>
      </main>
    </div>
  );
}
