"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowLeft, Smile, Watch } from "lucide-react";

import Nav from "@/components/navigation";
import MenuLeft from "@/components/menuleft";
import Filter from "@/components/fillter";
import OrderList from "@/components/order-list";
import LabelProductName from "@/components/labelProductName";
import Notification from "@/components/notification";
import DsDesign from "@/DesignComponent/design3DProcess";
import PictureFrame from "@/DesignComponent/pictureFrame";
import {
  GlassPanel,
  GlassButton,
  GlassIconTile,
  GlassSectionTitle,
  cx,
} from "@/components/ui/glass";

/* Thẻ chọn danh mục: kính mờ, hover chuyển sang hổ phách */
function CategoryCard({
  icon,
  label,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        "group relative flex cursor-pointer flex-col items-center justify-center gap-3 overflow-hidden rounded-3xl border border-white/70 bg-white/45 p-8 text-center backdrop-blur-xl",
        "shadow-[0_8px_24px_rgba(120,80,0,0.10),inset_0_1px_0_rgba(255,255,255,0.9)]",
        "transition-all duration-300 hover:-translate-y-0.5 hover:border-amber-200 hover:bg-white/65",
        "hover:shadow-[0_14px_34px_rgba(245,158,11,0.28),inset_0_1px_0_rgba(255,255,255,0.95)]",
        "active:translate-y-0 active:scale-[0.98]",
        "focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/40",
      )}
    >
      {/* ánh sáng khuếch tán */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-linear-to-br from-white/60 via-white/5 to-amber-200/25"
      />
      {/* vệt sáng quét khi hover */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-linear-to-r from-transparent via-white/60 to-transparent opacity-0 transition-all duration-700 ease-out group-hover:left-[130%] group-hover:opacity-100"
      />
      <GlassIconTile
        active
        className="relative h-14 w-14 rounded-2xl"
        icon={icon}
      />
      <span className="relative text-sm font-extrabold uppercase tracking-wider text-amber-950 transition-colors group-hover:text-amber-700">
        {label}
      </span>
    </button>
  );
}

export default function CNCPage() {
  // activeTab: null = màn hình chọn danh mục, 1 = Grillz, 2 = Watch
  const [activeTab, setActiveTab] = useState<number | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const productIdFromUrl = searchParams.get("productId");

  const [pID, setPID] = useState<number>(0);
  const [productData, setProductData] = useState<any>(null);

  useEffect(() => {
    if (productIdFromUrl) {
      const id = Number(productIdFromUrl);
      setPID(id);
      loadProductData(id);
    }
  }, [productIdFromUrl]);

  const loadProductData = async (productId: number) => {
    try {
      const resProduct = await fetch(`/api/product?productID=${productId}`);
      const dataProduct = await resProduct.json();
      setProductData(dataProduct.product);
    } catch (error) {
      console.error("Lỗi khi load dữ liệu sản phẩm:", error);
    }
  };

  const handleSelectCategory = (tabIndex: number) => {
    setActiveTab(tabIndex);
    router.replace(pathname, { scroll: false });
  };

  // Quay lại màn hình chọn danh mục
  const handleBackToHome = () => {
    setActiveTab(null);
    router.replace(pathname, { scroll: false });
  };

  return (
    <>
      <Nav />

      {/* Nền hổ phách + các quầng sáng để kính có thứ để "khúc xạ" */}
      <div className="relative flex min-h-screen w-screen overflow-x-clip bg-linear-to-br from-amber-50 via-white to-amber-100/70">
        <div
          aria-hidden
          className="pointer-events-none fixed -left-24 top-24 h-96 w-96 rounded-full bg-amber-300/30 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none fixed -right-24 bottom-0 h-112 w-md rounded-full bg-orange-300/25 blur-3xl"
        />

        <MenuLeft />

        <div className="relative z-10 min-w-0 flex-1 overflow-y-auto">
          <div className="mx-auto my-6 mt-20 h-auto max-w-350 space-y-6 p-4 sm:p-6">
            <Notification />
            <Filter />

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
              <OrderList />

              <div className="h-auto space-y-6 lg:col-span-8">
                <LabelProductName />

                <GlassPanel className="space-y-6">
                  {/* TRẠNG THÁI 1: CHƯA CHỌN GÌ */}
                  {activeTab === null && (
                    <div className="space-y-4">
                      <GlassSectionTitle>
                        Please select category to proceed
                      </GlassSectionTitle>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <CategoryCard
                          label="Grillz"
                          icon={<Smile className="h-6 w-6" />}
                          onClick={() => handleSelectCategory(1)}
                        />
                        <CategoryCard
                          label="Watch"
                          icon={<Watch className="h-6 w-6" />}
                          onClick={() => handleSelectCategory(2)}
                        />
                      </div>
                    </div>
                  )}

                  {/* TRẠNG THÁI 2: ĐÃ CHỌN -> NÚT BACK + NỘI DUNG */}
                  {activeTab !== null && (
                    <div className="space-y-4">
                      <GlassButton onClick={handleBackToHome}>
                        <ArrowLeft className="h-4 w-4" />
                        Back to Selection
                      </GlassButton>

                      <div className="h-auto pt-2">
                        {activeTab === 1 && (
                          <DsDesign
                          // productId={pID}
                          // productData={productData}
                          />
                        )}

                        {activeTab === 2 && (
                          <div className="rounded-2xl border border-dashed border-amber-300/70 bg-white/40 py-16 text-center text-sm font-semibold italic text-amber-700/50">
                            Watch section is empty.
                          </div>
                        )}
                      </div>

                      <PictureFrame />
                    </div>
                  )}
                </GlassPanel>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
