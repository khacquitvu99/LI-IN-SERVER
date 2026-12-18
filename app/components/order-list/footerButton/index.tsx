"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import ExportModal from "@/CountingComponent/formexport";
import { Download, TriangleAlert } from "lucide-react";
import EditProductModal from "@/components/order-list/editProductModal";
import {
  GlassButton,
  GlassIconTile,
  GlassModal,
  GlassSpinner,
} from "@/components/ui/glass";

interface FooterProps {
  onSave?: () => void;
  onUpdated?: () => void;
  itemCode?: string;
  productName?: string;
}

async function parseJsonSafely(res: Response): Promise<any> {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

export default function Footer({
  onSave,
  onUpdated,
  itemCode = "",
  productName = "",
}: FooterProps) {
  const router = useRouter();
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedProductName, setSelectedProductName] = useState<string>("");

  const searchParams = useSearchParams();
  const rawProductId =
    searchParams.get("productID") ?? searchParams.get("productId");
  const parsedId = rawProductId ? Number(rawProductId) : NaN;
  const productId =
    rawProductId && Number.isFinite(parsedId) && parsedId > 0
      ? parsedId
      : rawProductId || null;

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedProductId, setSelectedProductId] = useState<
    string | number | null
  >(null);
  const [isEditOpen, setIsEditOpen] = useState(false);

  const handleDeleteClick = (
    id: string | number,
    displayName?: string,
    productCode?: string,
  ) => {
    if (!id) {
      alert("Product ID not found for deletion!");
      return;
    }
    setSelectedProductId(id);
    setSelectedProductName(displayName || productCode || `Sản phẩm #${id}`);
    setIsDeleteModalOpen(true);
  };

  const handleOpenDeleteModal = async () => {
    if (!productId) {
      alert("Không tìm thấy ID sản phẩm trên URL để xóa!");
      return;
    }

    const fallbackLabel = productName || itemCode || `Product #${productId}`;
    handleDeleteClick(productId, fallbackLabel);

    try {
      const res = await fetch(
        `/api/product?productID=${encodeURIComponent(String(productId))}`,
        { cache: "no-store" },
      );
      if (!res.ok) return;

      const data = await parseJsonSafely(res);
      const productObj = data.product || data.data || {};
      const fetchedName =
        productObj.productName ||
        productObj.ProductName ||
        productObj.productCode ||
        productObj.ProductCode;

      if (fetchedName) {
        setSelectedProductName(String(fetchedName));
      }
    } catch {
      // Giữ tên fallback nếu không lấy thêm được chi tiết
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedProductId) return;

    setIsDeleting(true);
    try {
      const response = await fetch(
        `/api/product?productID=${encodeURIComponent(String(selectedProductId))}`,
        { method: "DELETE" },
      );
      const result = await parseJsonSafely(response);

      if (response.ok && result.success !== false) {
        setIsDeleteModalOpen(false);
        setSelectedProductId(null);
        setSelectedProductName("");
        window.location.href = "/counting";
      } else {
        alert(
          `Delete failed: ${result.error || result.message || "An unknown error occurred!!"}`,
        );
      }
    } catch (error) {
      console.error("❌ Error deleting product:", error);
      error instanceof Error
        ? alert(error.message)
        : alert("Error connect server!");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <div className="mx-auto grid w-full grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5">
        <GlassButton
          variant="primary"
          className="w-full justify-center whitespace-nowrap px-3 py-2 text-xs"
          onClick={() => {
            if (onSave) {
              onSave();
            } else {
              console.warn("⚠️ Cảnh báo: onSave đang bị undefined!");
            }
          }}
        >
          Save
        </GlassButton>

        <GlassButton
          className="w-full justify-center whitespace-nowrap px-3 py-2 text-xs"
          onClick={() => {
            if (!productId) {
              alert("Product ID not found for editing!");
              return;
            }
            setIsEditOpen(true);
          }}
        >
          Edit
        </GlassButton>

        <GlassButton
          variant="danger"
          className="w-full justify-center whitespace-nowrap px-3 py-2 text-xs"
          onClick={handleOpenDeleteModal}
          disabled={isDeleting}
        >
          {isDeleting ? "Deleting..." : "Delete Order"}
        </GlassButton>

        <GlassButton
          className="w-full justify-center whitespace-nowrap px-3 py-2 text-xs"
          onClick={() => setIsExportOpen(true)}
        >
          <Download className="h-3.5 w-3.5 shrink-0" />
          <span>Export</span>
        </GlassButton>
      </div>

      {/* MODAL SỬA SẢN PHẨM */}
      <EditProductModal
        isOpen={isEditOpen}
        productId={productId}
        onClose={() => setIsEditOpen(false)}
        onUpdated={() => {
          onUpdated?.();
          router.refresh();
        }}
      />

      {/* MODAL EXPORT */}
      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        itemCode={itemCode}
        productId={typeof productId === "number" ? productId : null}
      />

      {/* MODAL XÁC NHẬN XÓA */}
      <GlassModal
        open={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        busy={isDeleting}
        size="sm"
        title="Confirm Deletion"
        icon={
          <GlassIconTile
            active
            className="h-9 w-9 rounded-xl"
            icon={<TriangleAlert className="h-4 w-4" />}
          />
        }
        footer={
          <>
            <GlassButton
              onClick={() => setIsDeleteModalOpen(false)}
              disabled={isDeleting}
            >
              Cancel
            </GlassButton>
            <GlassButton
              variant="danger"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
            >
              {isDeleting && <GlassSpinner className="text-red-600" />}
              {isDeleting ? "Deleting..." : "Yes, Delete"}
            </GlassButton>
          </>
        }
      >
        <p className="text-sm font-medium text-amber-950/80">
          Are you sure you want to delete product:{" "}
          <span className="font-extrabold text-amber-700">
            {selectedProductName || "Sản phẩm"}
          </span>{" "}
          ?
        </p>
      </GlassModal>
    </>
  );
}
