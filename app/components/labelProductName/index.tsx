"use client";

import { useState, useEffect, useId } from "react";
import { useSearchParams } from "next/navigation";
import { Package, CalendarFold, LoaderPinwheel } from "lucide-react";

interface LabelProps {
  isEditable?: boolean; // Mặc định là false (khóa)
}

// Hàm format ngày tháng từ chuỗi ISO (VD: 2026-10-29T00:00:00.000Z -> 29/10/2026)
const formatDate = (dateString: string) => {
  if (!dateString) return "";
  const dateObj = new Date(dateString);
  if (isNaN(dateObj.getTime())) return dateString;

  const year = dateObj.getFullYear();
  const month = String(dateObj.getMonth() + 1).padStart(2, "0");
  const day = String(dateObj.getDate()).padStart(2, "0");

  return `${day}/${month}/${year}`;
};

// Khi cho phép sửa: ô nhập kính, cùng ngôn ngữ với Fillter (lúc khóa thì để trong suốt)
const EDITABLE_FIELD =
  "rounded-xl border border-white/70 bg-white/60 px-2.5 py-1 " +
  "shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_rgba(120,80,0,0.06)] " +
  "transition-all duration-300 hover:bg-white/75 hover:border-amber-200 " +
  "focus:bg-white/85 focus:border-amber-300 focus:ring-4 focus:ring-amber-300/30";

export default function LabelContent({ isEditable = false }: LabelProps) {
  // 1. Lấy trực tiếp productId từ URL Search Params (?productId=...)
  const searchParams = useSearchParams();
  const pID = searchParams.get("productId");

  const nameId = useId();
  const dateId = useId();

  const [productName, setProductName] = useState<string>("");
  const [dateFinished, setDateFinished] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  // 2. Tự động fetch thông tin sản phẩm khi pID trên URL thay đổi
  useEffect(() => {
    if (!pID) {
      setProductName("");
      setDateFinished("");
      setLoading(false);
      return;
    }

    // Chọn sản phẩm khác khi request cũ chưa xong: bỏ qua kết quả của request cũ
    let cancelled = false;

    const fetchProductDetails = async () => {
      setLoading(true);
      try {
        const response = await fetch(
          `/api/product?productID=${encodeURIComponent(pID)}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
            },
          },
        );

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const textData = await response.text();
        if (cancelled) return;

        if (!textData || textData.trim() === "") {
          setProductName(`PRODUCT #${pID}`);
          setDateFinished("");
          return;
        }

        const result = JSON.parse(textData);
        const productData = result.product || result.data || result;

        if (productData) {
          setProductName(
            productData.ProductName ||
              productData.productName ||
              productData.name ||
              `PRODUCT #${pID}`,
          );

          const rawDate =
            productData.DateFinished ||
            productData.dateFinished ||
            productData.finishedDate ||
            "";

          setDateFinished(formatDate(rawDate));
        } else {
          setProductName(`PRODUCT #${pID}`);
          setDateFinished("");
        }
      } catch (error) {
        if (cancelled) return;
        console.error("❌ Error fetching product details:", error);
        setProductName(`PRODUCT #${pID}`);
        setDateFinished("");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchProductDetails();

    return () => {
      cancelled = true;
    };
  }, [pID]);

  const hasProduct = Boolean(pID);

  return (
    <div
      aria-busy={loading}
      className="relative flex items-center justify-between gap-2.5 rounded-3xl border border-white/60 bg-white/40 p-3 backdrop-blur-2xl backdrop-saturate-150
                 shadow-[0_8px_32px_rgba(120,80,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.25)]
                 sm:gap-4 sm:p-4"
    >
      {/* Lớp ánh sáng khuếch tán phủ lên mặt kính */}
      <span className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/60 via-white/5 to-amber-200/20" />

      {/* Đường viền sáng hổ phách dưới đáy (cùng kiểu với thanh nav) */}
      <span className="pointer-events-none absolute inset-x-8 bottom-0 h-px bg-linear-to-r from-transparent via-amber-400/70 to-transparent" />

      {/* Ô icon: hổ phách đặc khi đã chọn sản phẩm, kính nhạt khi chưa chọn */}
      <span
        className={`relative hidden h-11 w-11 shrink-0 place-items-center rounded-2xl border transition-all duration-300 sm:grid ${
          hasProduct
            ? "border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white shadow-[0_4px_14px_rgba(245,158,11,0.4),inset_0_1px_0_rgba(255,255,255,0.7)]"
            : "border-white/70 bg-white/55 text-amber-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
        }`}
      >
        <Package className="h-5 w-5" />
      </span>

      {/* Phần 1: Product Name (bên trái) */}
      <div className="relative flex min-w-0 flex-1 flex-col">
        <label
          htmlFor={nameId}
          className="mb-0.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-700 sm:mb-1 sm:text-xs"
        >
          <Package className="h-3.5 w-3.5 shrink-0 sm:hidden" />
          <span className="truncate">Product Name</span>
          {loading && (
            <LoaderPinwheel
              aria-hidden
              className="h-3 w-3 shrink-0 animate-spin text-amber-500 sm:h-3.5 sm:w-3.5"
            />
          )}
        </label>
        <input
          id={nameId}
          type="text"
          value={productName}
          title={productName}
          readOnly={!isEditable}
          onChange={(e) => {
            if (isEditable) {
              setProductName(e.target.value);
            }
          }}
          placeholder="NO PRODUCT SELECTED..."
          className={`w-full min-w-0 truncate text-sm font-extrabold uppercase tracking-wide text-amber-950 transition-opacity duration-300 placeholder:font-bold placeholder:text-amber-700/35 focus:outline-none sm:text-xl ${
            isEditable ? EDITABLE_FIELD : "bg-transparent"
          } ${loading ? "opacity-50" : ""}`}
        />
      </div>

      {/* Phần 2: Ngày giao (bên phải) trong một ô kính nhạt */}
      <div className="relative flex shrink-0 flex-col items-end rounded-2xl border border-white/70 bg-white/55 px-2.5 py-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_rgba(120,80,0,0.06)] sm:px-3.5 sm:py-2">
        <label
          htmlFor={dateId}
          className="mb-0.5 flex items-center gap-1 whitespace-nowrap text-[10px] font-bold uppercase tracking-wider text-amber-700 sm:text-xs"
        >
          <CalendarFold className="h-3.5 w-3.5 shrink-0 text-amber-500 sm:h-4 sm:w-4" />
          <span>Delivery Date</span>
        </label>
        {/* Hiện đúng chuỗi dd/mm/yyyy đã format. Trước đây ô này parse lại chuỗi bằng
            new Date(), nên ngày có "dd" <= 12 bị đảo thành mm/dd và gõ tay bị nhảy giá trị. */}
        <input
          id={dateId}
          type="text"
          value={dateFinished}
          readOnly={!isEditable}
          onChange={(e) => {
            if (isEditable) {
              setDateFinished(e.target.value);
            }
          }}
          placeholder="N/A"
          className={`w-24 text-right text-xs font-bold text-gray-800 placeholder:font-medium placeholder:text-gray-400 focus:outline-none sm:w-28 sm:text-sm ${
            isEditable ? EDITABLE_FIELD : "bg-transparent"
          } ${loading ? "opacity-50" : ""} transition-opacity duration-300`}
        />
      </div>
    </div>
  );
}
