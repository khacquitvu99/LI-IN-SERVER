"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Gem,
  Smile,
  Watch,
  Glasses,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

import Nav from "@/components/navigation";
import MenuLeft from "@/components/menuleft";
import Filter from "@/components/fillter";
import OrderList from "@/components/order-list";
import LabelProductName from "@/components/labelProductName";
import Notification from "@/components/notification";
import ProductDetailsContent from "@/DesignComponent/productDetail";
import GrillzContent from "@/DesignComponent/grillzProduct";

export type ParentCategory = "product" | "grillz";

interface ProductData {
  id?: number;
  name?: string;
  [key: string]: unknown;
}

interface Category {
  tab: number;
  label: string;
  hint: string;
  icon: LucideIcon;
}

const CATEGORIES: Category[] = [
  { tab: 0, label: "Jewelry", hint: "Rings, chains, pendants", icon: Gem },
  { tab: 1, label: "Grillz", hint: "Custom dental pieces", icon: Smile },
  { tab: 2, label: "Watch", hint: "Coming soon", icon: Watch },
  { tab: 3, label: "Glasses", hint: "Coming soon", icon: Glasses },
];

/* ---- Các lớp dùng chung cho hiệu ứng Liquid Glass (đồng bộ Sidebar) ---- */
const GLASS_EDGE =
  "shadow-[0_8px_32px_rgba(120,80,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.25)]";

const GLASS_CARD = `relative overflow-hidden rounded-3xl border border-white/60 bg-white/80 backdrop-blur-2xl backdrop-saturate-150 supports-backdrop-filter:bg-white/40 ${GLASS_EDGE}`;

function DesignPageContent() {
  // activeTab: null = màn hình chọn danh mục, 0 = Jewelry, 1 = Grillz, 2 = Watch, 3 = Glasses
  const [activeTab, setActiveTab] = useState<number | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const productIdFromUrl = searchParams.get("productId");

  const [pID, setPID] = useState<number>(0);
  const [productData, setProductData] = useState<ProductData | null>(null);

  useEffect(() => {
    if (!productIdFromUrl) return;

    const id = Number(productIdFromUrl);
    if (Number.isNaN(id)) return;

    setPID(id);
    void loadProductData(id);
  }, [productIdFromUrl]);

  const loadProductData = async (productId: number) => {
    try {
      const resProduct = await fetch(`/api/product?productID=${productId}`);
      if (!resProduct.ok) {
        throw new Error(`HTTP error! status: ${resProduct.status}`);
      }
      const dataProduct = await resProduct.json();
      setProductData(dataProduct.product ?? null);
    } catch (error) {
      console.error("Lỗi khi load dữ liệu sản phẩm:", error);
    }
  };

  const handleSelectCategory = (tabIndex: number) => {
    setActiveTab(tabIndex);
    router.replace(pathname, { scroll: false });
  };

  const handleBackToHome = () => {
    setActiveTab(null);
    router.replace(pathname, { scroll: false });
  };

  return (
    <>
      {/* Keyframes cho hiệu ứng xuất hiện */}
      <style>{`
        @keyframes design-fade-up {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .design-fade-up { animation: design-fade-up .45s cubic-bezier(.22,1,.36,1) both; }
        @media (prefers-reduced-motion: reduce) {
          .design-fade-up { animation: none; }
        }
      `}</style>

      <Nav />
      <div className="relative flex h-auto min-h-screen w-screen overflow-hidden bg-linear-to-br from-amber-50/75 via-stone-50 to-orange-50/65">
        {/* Các mảng ánh sáng nền (Ambient blobs) để kính mờ nổi bật */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed -top-28 -left-24 h-96 w-96 rounded-full bg-amber-300/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none fixed right-0 bottom-0 h-96 w-96 rounded-full bg-orange-200/30 blur-3xl"
        />

        <MenuLeft />
        <div className="relative flex-1 overflow-y-auto">
          <div className="mx-auto my-6 mt-20 h-auto max-w-350 space-y-6 overflow-hidden p-6">
            <Notification />
            <Filter />
            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              <OrderList />
              <div className="h-auto space-y-6 lg:col-span-8">
                <LabelProductName />

                <div className={`${GLASS_CARD} space-y-6 p-6`}>
                  {/* Lớp ánh sáng khuếch tán phủ mặt kính */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/65 via-white/10 to-amber-200/20"
                  />

                  {/* TRẠNG THÁI 1: CHỌN DANH MỤC */}
                  {activeTab === null && (
                    <div
                      key="select"
                      className="design-fade-up relative space-y-5"
                    >
                      <div>
                        <h2 className="text-base font-bold tracking-tight text-gray-900">
                          Choose a category
                        </h2>
                        <p className="mt-0.5 text-sm text-gray-600">
                          Select what you want to design to continue.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {CATEGORIES.map(
                          ({ tab, label, hint, icon: Icon }, i) => (
                            <button
                              key={tab}
                              type="button"
                              onClick={() => handleSelectCategory(tab)}
                              style={{ animationDelay: `${i * 70}ms` }}
                              className="design-fade-up group relative cursor-pointer overflow-hidden rounded-2xl border border-white/65 bg-white/50 p-6 text-left backdrop-blur-md shadow-[0_8px_24px_rgba(120,80,0,0.08),inset_0_1px_0_rgba(255,255,255,0.9)]
                                       transition-all duration-300 ease-out
                                       hover:-translate-y-1 hover:border-amber-300/80 hover:bg-white/75 hover:shadow-[0_14px_32px_rgba(245,158,11,0.16),inset_0_1px_0_rgba(255,255,255,0.95)]
                                       active:translate-y-0 active:scale-[0.98]
                                       focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80 focus-visible:ring-offset-2"
                            >
                              {/* Nền gradient mờ hiện khi hover */}
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 bg-linear-to-br from-amber-100/50 via-white/30 to-amber-200/35 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                              />

                              {/* Vệt sáng quét ngang */}
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-linear-to-r from-transparent via-white/75 to-transparent opacity-0 transition-all duration-700 ease-out group-hover:left-[130%] group-hover:opacity-100"
                              />

                              <div className="relative flex items-start justify-between gap-4">
                                <div className="flex items-center gap-4">
                                  {/* Icon tile */}
                                  <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl border border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white shadow-[0_6px_18px_rgba(245,158,11,0.4),inset_0_1px_0_rgba(255,255,255,0.7)] transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">
                                    <Icon
                                      className="h-7 w-7"
                                      strokeWidth={1.75}
                                    />
                                  </div>

                                  <div>
                                    <span className="block text-sm font-bold uppercase tracking-wider text-gray-900 transition-colors group-hover:text-amber-700">
                                      {label}
                                    </span>
                                    <span className="mt-1 block text-xs text-gray-600">
                                      {hint}
                                    </span>
                                  </div>
                                </div>

                                {/* Mũi tên trượt vào khi hover */}
                                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/70 bg-white/60 text-gray-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:border-amber-300/60 group-hover:bg-linear-to-b group-hover:from-amber-300 group-hover:to-amber-500 group-hover:text-white">
                                  <ArrowUpRight className="h-4 w-4" />
                                </span>
                              </div>
                            </button>
                          ),
                        )}
                      </div>
                    </div>
                  )}

                  {/* TRẠNG THÁI 2: ĐÃ CHỌN */}
                  {activeTab !== null && (
                    <div
                      key={`tab-${activeTab}`}
                      className="design-fade-up relative space-y-4"
                    >
                      <button
                        type="button"
                        onClick={handleBackToHome}
                        className="group inline-flex cursor-pointer items-center gap-2 rounded-full border border-white/70 bg-white/60 py-1.5 pr-3.5 pl-2.5 text-xs font-bold text-gray-700 backdrop-blur-md shadow-[0_4px_14px_rgba(120,80,0,0.08),inset_0_1px_0_rgba(255,255,255,0.9)]
                                   transition-all duration-200 hover:border-amber-300/80 hover:bg-white/85 hover:text-amber-700 active:scale-95
                                   focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80"
                      >
                        <ArrowLeft className="h-3.5 w-3.5 transition-transform duration-200 group-hover:-translate-x-0.5" />
                        <span>Back to selection</span>
                      </button>

                      <div className="h-auto pt-2">
                        {activeTab === 0 && (
                          <ProductDetailsContent
                            productId={pID}
                            productData={productData}
                            parentCategory="product"
                          />
                        )}

                        {activeTab === 1 && (
                          <GrillzContent
                            productId={pID}
                            productData={productData}
                            parentCategory="grillz"
                          />
                        )}

                        {activeTab === 2 && (
                          <EmptyState
                            icon={Watch}
                            text="Watch section is empty."
                          />
                        )}

                        {activeTab === 3 && (
                          <EmptyState
                            icon={Glasses}
                            text="Glasses section is empty."
                          />
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

function EmptyState({ icon: Icon, text }: { icon: LucideIcon; text: string }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/60 bg-white/40 py-16 text-center backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
      <div className="grid h-14 w-14 place-items-center rounded-2xl border border-white/70 bg-white/65 text-amber-600/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
        <Icon className="h-7 w-7" strokeWidth={1.5} />
      </div>
      <p className="text-sm font-semibold text-gray-500">{text}</p>
    </div>
  );
}

export default function DesignPage() {
  return (
    <Suspense
      fallback={
        <div
          className={`m-6 rounded-3xl border border-white/60 bg-white/80 p-6 text-sm font-semibold text-amber-800 backdrop-blur-2xl ${GLASS_EDGE}`}
        >
          Loading...
        </div>
      }
    >
      <DesignPageContent />
    </Suspense>
  );
}