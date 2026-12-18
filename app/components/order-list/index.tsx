"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  ImageOff,
  PackageOpen,
  RefreshCw,
} from "lucide-react";
import ButtonNewOder from "@/CountingComponent/buttonNewOder";
import GlassSelect from "@/components/glass-select";
import {
  STATUS_OPTIONS,
  getStatusLabel,
  type DropdownOption,
} from "@/components/attribute";

const ITEMS_PER_PAGE = 12;
const COMPLETED_PRODUCT_STATUS = "10";

// "All Statuses" (value rỗng = không lọc) + các trạng thái đang bật
const STATUS_FILTER_OPTIONS: DropdownOption[] = [
  { id: "all-statuses", value: "", label: "All Statuses", isActive: true },
  ...STATUS_OPTIONS.filter((item) => item.isActive),
];

// ----- Mảnh style kính dùng lặp lại (cùng ngôn ngữ với Fillter) -----
const GLASS_TILE_SHADOW =
  "shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_rgba(120,80,0,0.06)]";

const ICON_BUTTON =
  "grid h-7.5 w-7.5 shrink-0 cursor-pointer place-items-center rounded-2xl border border-white/70 bg-white/55 text-amber-700 " +
  GLASS_TILE_SHADOW +
  " transition-all duration-300 hover:-translate-y-0.5 hover:border-amber-300 hover:bg-amber-100/70 hover:text-amber-800 hover:shadow-[0_6px_18px_rgba(245,158,11,0.22),inset_0_1px_0_rgba(255,255,255,0.9)] " +
  "active:translate-y-0 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80 " +
  "disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0 sm:h-9.5 sm:w-9.5";

const PAGER_BUTTON =
  "inline-flex cursor-pointer items-center gap-1 rounded-xl border border-white/70 bg-white/55 px-2.5 py-1 text-xs font-semibold text-gray-700 " +
  GLASS_TILE_SHADOW +
  " transition-all duration-300 hover:border-amber-300 hover:bg-amber-100/70 hover:text-amber-800 active:scale-95 " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80 " +
  "disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:border-white/70 disabled:hover:bg-white/55 disabled:hover:text-gray-700 disabled:active:scale-100 sm:px-3";

function resolveProductImageUrl(rawPath?: string | null): string {
  if (!rawPath) return "";

  const value = rawPath.trim();
  if (!value) return "";

  // Đã là URL đầy đủ http/https thì giữ nguyên
  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  const trimmed = value.replace(/^\/+/, "");

  // Nếu đã là đường dẫn /api/images/... hoặc /api/images?path=... thì giữ nguyên
  if (trimmed.startsWith("api/images")) {
    return `/${trimmed}`;
  }

  // Trường hợp path thô như "raw/2026/11/..." -> gọi qua query ?path=
  return `/api/images?path=${encodeURIComponent(trimmed)}`;
}

// Viên thuốc trạng thái: hoàn thành = lục, còn lại = hổ phách
function StatusPill({
  done,
  pulse = false,
  label,
}: {
  done: boolean;
  pulse?: boolean;
  label: string;
}) {
  return (
    <span
      title={label}
      className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-semibold backdrop-saturate-150 sm:px-2.5 sm:py-1 sm:text-xs ${
        done
          ? "border-emerald-300/70 bg-emerald-100/70 text-emerald-800"
          : "border-amber-300/70 bg-amber-100/70 text-amber-800"
      } shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]`}
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
          done ? "bg-emerald-500" : "bg-amber-500"
        } ${pulse && !done ? "animate-pulse" : ""}`}
      />
      <span className="truncate">{label}</span>
    </span>
  );
}

export default function OrderList() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const currentProductId = searchParams.get("productId");

  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [expandedOrders, setExpandedOrders] = useState<Record<string, boolean>>(
    {},
  );
  const [selectedStatus, setSelectedStatus] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const masterDataRef = useRef<any[]>([]);
  const currentCustomerRef = useRef("ALL");
  const currentKeywordRef = useRef("");
  const currentStatusRef = useRef("");

  const applyCombinedFilter = useCallback(() => {
    const keyword = currentKeywordRef.current.toLowerCase().trim();
    const statusFilter = currentStatusRef.current;

    const filtered = masterDataRef.current
      .map((order) => {
        const orderProducts = order.products || order.items || [];

        const matchedProducts = orderProducts.filter((prod: any) => {
          const pCode = String(prod.ProductCode || "").toLowerCase();
          const pName = String(prod.productName || "").toLowerCase();
          const pStatus = String(
            prod.productStatus ?? prod.ProductStatus ?? "",
          );

          const matchKeyword =
            !keyword || pCode.includes(keyword) || pName.includes(keyword);
          const matchStatus = !statusFilter || pStatus === statusFilter;

          return matchKeyword && matchStatus;
        });

        if (matchedProducts.length === 0) return null;

        return {
          ...order,
          products: matchedProducts,
          items: matchedProducts,
        };
      })
      .filter(Boolean);

    setOrders(filtered);
  }, []);

  const fetchOrders = useCallback(
    async (orderID?: string, silent = false) => {
      if (silent) {
        setIsRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const targetOrderID = orderID || currentCustomerRef.current || "ALL";
        const response = await fetch(
          `/api/orderlist?orderID=${targetOrderID}`,
          {
            cache: "no-store",
          },
        );
        const result = await response.json();

        const orderData = result.orders || result.data;
        if (result.success && Array.isArray(orderData)) {
          masterDataRef.current = orderData;
          applyCombinedFilter();
        } else {
          masterDataRef.current = [];
          setOrders([]);
        }
      } catch (error) {
        console.error("Error loading the order list!!", error);
        if (!silent) {
          masterDataRef.current = [];
          setOrders([]);
        }
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [applyCombinedFilter],
  );

  useEffect(() => {
    fetchOrders("ALL", false);

    // Lắng nghe Fillter: đổi Customer Code -> tải lại; gõ tìm kiếm -> lọc tại chỗ
    const handleCustomerChange = (event: Event) => {
      const orderIdCode = (event as CustomEvent).detail;
      if (orderIdCode) {
        currentCustomerRef.current = orderIdCode;
        setCurrentPage(1);
        fetchOrders(orderIdCode, false);
      }
    };

    const handleProductSearch = (event: Event) => {
      currentKeywordRef.current = (event as CustomEvent).detail || "";
      setCurrentPage(1);
      applyCombinedFilter();
    };

    window.addEventListener("customerChanged", handleCustomerChange);
    window.addEventListener("productSearchChanged", handleProductSearch);

    return () => {
      window.removeEventListener("customerChanged", handleCustomerChange);
      window.removeEventListener("productSearchChanged", handleProductSearch);
    };
  }, [fetchOrders, applyCombinedFilter]);

  const handleStatusChange = (value: string) => {
    setSelectedStatus(value);
    currentStatusRef.current = value;
    setCurrentPage(1);
    applyCombinedFilter();
  };

  const toggleOrder = (orderID: string) => {
    setExpandedOrders((prev) => ({
      ...prev,
      [orderID]: !prev[orderID],
    }));
  };

  const handleSelectProduct = (prod: any, e: React.SyntheticEvent) => {
    e.stopPropagation();

    const pID = prod.ProductCode || prod.ProductID || prod.productID || prod.id;
    if (!pID) return;

    const params = new URLSearchParams(searchParams.toString());
    params.set("productId", String(pID));
    router.push(`${pathname}?${params.toString()}`, { scroll: false });
  };

  // Kẹp trang hiện tại: sau khi làm mới/lọc mà số đơn giảm thì không bị kẹt ở trang trống
  const totalPages = Math.max(1, Math.ceil(orders.length / ITEMS_PER_PAGE));
  const page = Math.min(currentPage, totalPages);
  const indexOfLastItem = page * ITEMS_PER_PAGE;
  const currentOrders = orders.slice(
    indexOfLastItem - ITEMS_PER_PAGE,
    indexOfLastItem,
  );

  return (
    <aside
      className="relative z-20 flex flex-col rounded-3xl border border-white/60 bg-white/40 backdrop-blur-2xl backdrop-saturate-150
                 shadow-[0_8px_32px_rgba(120,80,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.25)]
                 lg:col-span-4"
    >
      {/* Lớp ánh sáng khuếch tán phủ lên mặt kính */}
      <span className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/60 via-white/5 to-amber-200/20" />

      {/* THANH CÔNG CỤ: lọc trạng thái + làm mới + đơn mới */}
      <div className="relative z-10 flex items-center gap-2 p-3 sm:gap-2.5 sm:p-4">
        <GlassSelect
          className="min-w-0 flex-1"
          ariaLabel="Lọc theo trạng thái sản phẩm"
          options={STATUS_FILTER_OPTIONS}
          value={selectedStatus}
          onChange={handleStatusChange}
        />

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            fetchOrders(currentCustomerRef.current, true);
          }}
          disabled={isRefreshing || loading}
          title="Làm mới danh sách"
          aria-label="Làm mới danh sách"
          className={ICON_BUTTON}
        >
          <RefreshCw
            className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${
              isRefreshing ? "animate-spin" : ""
            }`}
          />
        </button>

        <ButtonNewOder />
      </div>

      {/* Đường viền sáng hổ phách (cùng kiểu với thanh nav) */}
      <span className="pointer-events-none relative mx-6 h-px bg-linear-to-r from-transparent via-amber-400/60 to-transparent" />

      {/* TIÊU ĐỀ CỘT */}
      <div className="relative mt-3 grid grid-cols-12 items-center border-y border-white/60 bg-white/35 px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-amber-800/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] sm:px-4 sm:text-xs">
        <div className="col-span-5">Order</div>
        <div className="col-span-3">Image</div>
        <div className="col-span-4 text-right">Status</div>
      </div>

      {/* DANH SÁCH: mỗi đơn là một ô kính, bấm để mở các sản phẩm bên trong */}
      <div
        className="relative max-h-80 space-y-2 overflow-y-auto p-2 [scrollbar-color:rgba(245,158,11,0.45)_transparent] scrollbar-thin sm:max-h-none sm:overflow-visible sm:p-3"
        aria-busy={loading}
      >
        {loading ? (
          <div role="status" className="space-y-2">
            <span className="sr-only">Loading list order...</span>
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-12 animate-pulse rounded-2xl border border-white/60 bg-white/40"
                style={{ animationDelay: `${i * 120}ms` }}
              />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-8 text-center">
            <span className="grid h-11 w-11 place-items-center rounded-2xl border border-white/60 bg-amber-100/70 text-amber-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
              <PackageOpen className="h-5 w-5" />
            </span>
            <p className="text-xs font-medium text-gray-500 sm:text-sm">
              No product for this order!!
            </p>
          </div>
        ) : (
          currentOrders.map((order, index) => {
            const orderID = order.orderID || order.OrderID || `order-${index}`;
            const isExpanded = !!expandedOrders[orderID];
            const orderProducts = order.products || order.items || [];

            const currentOrderStatus = String(
              order.status || "In Progress",
            ).trim();
            const isOrderCompleted =
              currentOrderStatus.toLowerCase() === "completed";

            return (
              <div
                key={orderID}
                className={`rounded-2xl border transition-all duration-300 ${GLASS_TILE_SHADOW} ${
                  isExpanded
                    ? "border-amber-200/80 bg-white/60"
                    : "border-white/70 bg-white/45 hover:border-amber-200 hover:bg-white/60"
                }`}
              >
                {/* Hàng đơn hàng */}
                <button
                  type="button"
                  onClick={() => toggleOrder(orderID)}
                  aria-expanded={isExpanded}
                  className="grid w-full cursor-pointer grid-cols-12 items-center gap-1.5 rounded-2xl px-3 py-2.5 text-left text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80 sm:px-4 sm:text-sm"
                >
                  <span className="col-span-5 flex min-w-0 items-center gap-2 text-amber-900">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg border border-white/60 bg-amber-100/70 text-amber-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
                      <ChevronRight
                        className={`h-3.5 w-3.5 transition-transform duration-300 ${
                          isExpanded ? "rotate-90" : ""
                        }`}
                      />
                    </span>
                    <span className="truncate" title={String(orderID)}>
                      {orderID}
                    </span>
                  </span>

                  <span className="col-span-3 whitespace-nowrap text-[11px] font-medium italic text-gray-500 sm:text-xs">
                    {orderProducts.length} Product
                  </span>

                  <span className="col-span-4 flex justify-end">
                    <StatusPill
                      done={isOrderCompleted}
                      pulse
                      label={currentOrderStatus}
                    />
                  </span>
                </button>

                {/* Danh sách sản phẩm của đơn */}
                {isExpanded && (
                  <div className="animate-fade-up space-y-1.5 px-2 pb-2 sm:px-2.5 sm:pb-2.5">
                    {orderProducts.length === 0 ? (
                      <div className="rounded-xl border border-white/60 bg-white/40 px-3 py-3 text-center text-xs text-gray-400">
                        Product empty..!!
                      </div>
                    ) : (
                      orderProducts.map((prod: any, pIndex: number) => {
                        const pID =
                          prod.ProductCode || prod.ProductID || prod.productID;

                        const isSelected = currentProductId === pID?.toString();

                        const imageList = prod.image
                          ? prod.image
                              .split(",")
                              .map((img: string) => img.trim())
                              .filter(Boolean)
                          : [];

                        const rawProductStatus =
                          prod.productStatus ?? prod.ProductStatus;
                        const productStatusLabel =
                          getStatusLabel(rawProductStatus);
                        const isProductCompleted =
                          String(rawProductStatus ?? "") ===
                          COMPLETED_PRODUCT_STATUS;

                        return (
                          <div
                            key={`${pID ?? "product"}-${pIndex}`}
                            role="button"
                            tabIndex={0}
                            aria-current={isSelected ? "true" : undefined}
                            onClick={(e) => handleSelectProduct(prod, e)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                handleSelectProduct(prod, e);
                              }
                            }}
                            className={`relative grid cursor-pointer grid-cols-12 items-center gap-1.5 overflow-hidden rounded-xl border px-2.5 py-2 text-xs transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80 ${
                              isSelected
                                ? "border-amber-300/80 bg-linear-to-r from-amber-200/70 via-amber-100/60 to-white/40 shadow-[0_4px_14px_rgba(245,158,11,0.22),inset_0_1px_0_rgba(255,255,255,0.9)]"
                                : "border-white/60 bg-white/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] hover:-translate-y-px hover:border-amber-200 hover:bg-white/80"
                            }`}
                          >
                            {/* Vạch hổ phách báo sản phẩm đang chọn */}
                            {isSelected && (
                              <span className="pointer-events-none absolute inset-y-2 left-0 w-1 rounded-r-full bg-linear-to-b from-amber-400 to-orange-500" />
                            )}

                            {/* Chia cột 4 / 3 / 5: nhãn trạng thái cần rộng hơn ("Pending SettingGem"...) */}
                            <div className="col-span-4 min-w-0 font-medium text-gray-800">
                              <div className="truncate text-[10px] font-semibold text-amber-600">
                                Code: {pID || "N/A"}
                              </div>
                              <div
                                className={`truncate ${
                                  isSelected ? "font-bold text-amber-950" : ""
                                }`}
                                title={prod.productName}
                              >
                                {prod.productName}
                              </div>
                            </div>

                            <div className="col-span-3">
                              <div className="flex items-center gap-1 overflow-x-auto py-0.5 scrollbar-none">
                                {imageList.length > 0 ? (
                                  imageList.map(
                                    (imgStr: string, imgIndex: number) => {
                                      const imgSrc =
                                        resolveProductImageUrl(imgStr);
                                      if (!imgSrc) return null;

                                      return (
                                        <div
                                          key={imgIndex}
                                          className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/80 bg-white/60 shadow-[0_2px_6px_rgba(120,80,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9)] sm:h-11 sm:w-11"
                                        >
                                          <img
                                            src={imgSrc}
                                            alt={`Product img ${imgIndex + 1}`}
                                            className="h-full w-full object-cover"
                                            loading="lazy"
                                          />
                                        </div>
                                      );
                                    },
                                  )
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-[10px] text-gray-400">
                                    <ImageOff className="h-3.5 w-3.5" />
                                    No Img
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="col-span-5 flex justify-end">
                              <StatusPill
                                done={isProductCompleted}
                                label={productStatusLabel}
                              />
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* PHÂN TRANG */}
      {orders.length > ITEMS_PER_PAGE && (
        <div className="relative flex flex-col items-center justify-between gap-2 rounded-b-3xl border-t border-white/60 bg-white/30 px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] sm:flex-row sm:px-4 sm:py-3">
          <div className="text-xs text-amber-700 sm:text-sm">
            Total <span className="font-bold">{orders.length}</span> orders
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCurrentPage(Math.max(page - 1, 1))}
              disabled={page === 1}
              className={PAGER_BUTTON}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </button>

            <span className="whitespace-nowrap rounded-xl border border-white/60 bg-white/40 px-2.5 py-1 text-xs font-semibold text-gray-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] sm:px-3">
              Page {page} / {totalPages}
            </span>

            <button
              type="button"
              onClick={() => setCurrentPage(Math.min(page + 1, totalPages))}
              disabled={page >= totalPages}
              className={PAGER_BUTTON}
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
