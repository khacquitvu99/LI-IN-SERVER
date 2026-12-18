"use client";

import { AccountFormModalProps, DeleteConfirmModalProps } from "@/types";
import { X, Check, ShieldAlert, Upload, ChevronDown } from "lucide-react";
import { useState } from "react";

/* ---- Các lớp dùng chung cho hiệu ứng Liquid Glass (đồng bộ Sidebar) ---- */
const GLASS_EDGE =
  "shadow-[0_8px_32px_rgba(120,80,0,0.14),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.25)]";

const GLASS_INPUT =
  "w-full rounded-xl border border-white/70 bg-white/65 px-3 py-2 text-xs font-medium text-gray-900 backdrop-blur-sm shadow-[inset_0_1px_2px_rgba(120,80,0,0.06),0_1px_0_rgba(255,255,255,0.85)] transition-all duration-200 placeholder:text-gray-400 focus:border-amber-400/70 focus:bg-white/90 focus:ring-2 focus:ring-amber-400/50 focus:outline-none";

// ==================== 1. MODAL THÊM / SỬA TÀI KHOẢN ====================
export function AccountFormModal({
  isOpen,
  editingAccount,
  formData,
  setFormData,
  onClose,
  fetchAccounts,
}: AccountFormModalProps) {
  // Nếu modal không bật (isOpen = false) thì không hiển thị gì cả
  if (!isOpen) return null;

  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();

    let finalAvatarUrl = formData.avatar;

    // 1. NẾU CÓ CHỌN FILE MỚI -> GỌI API UPLOAD LÊN SERVER TRƯỚC
    if (selectedFile) {
      const uploadDataForm = new FormData();
      uploadDataForm.append("file", selectedFile);
      uploadDataForm.append("folder", "uploads");

      try {
        const uploadRes = await fetch("/api/uploadImage", {
          method: "POST",
          body: uploadDataForm,
        });

        const uploadResult = await uploadRes.json();

        if (uploadResult.success) {
          finalAvatarUrl = uploadResult.url;
        } else {
          alert("Upload Image Failed!! " + uploadResult.error);
          return;
        }
      } catch (err) {
        console.error("Error connect!!", err);
        return;
      }
    }

    // 2. PHÂN BIỆT CHẾ ĐỘ: THÊM MỚI HOẶC CẬP NHẬT
    const isEdit = Boolean(editingAccount && (editingAccount as any).id);

    const payload = {
      ...(editingAccount ? editingAccount : {}),
      ...formData,
      avatar: finalAvatarUrl,
    };

    // 3. GỌI API LƯU VÀO CƠ SỞ DỮ LIỆU
    try {
      const response = await fetch("/api/users", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      if (result.success) {
        alert(isEdit ? "Update succesfully!" : "Add new succesfully!");
        onClose();

        // Gọi hàm load lại danh sách tài khoản ngay tại đây
        if (fetchAccounts) {
          fetchAccounts();
        }
      } else {
        alert("Failed to Save to Database!: " + result.message);
      }
    } catch (error) {
      console.error("Lỗi kết nối:", error);
    }
  };

  // Xử lý khi người dùng chọn file ảnh từ máy tính làm avatar
  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);

      const previewUrl = URL.createObjectURL(file);
      setFormData((prev) => ({ ...prev, avatar: previewUrl }));
    }
  };

  // Xử lý khi người dùng muốn xóa bỏ ảnh đại diện
  const handleRemoveAvatar = () => {
    setSelectedFile(null);
    setFormData((prev) => ({ ...prev, avatar: "" }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-md">
      <div
        className={`relative w-full max-w-md overflow-hidden rounded-3xl border border-white/60 bg-white/85 backdrop-blur-2xl backdrop-saturate-150 supports-backdrop-filter:bg-white/60 ${GLASS_EDGE}`}
      >
        {/* Lớp ánh sáng khuếch tán phủ mặt kính */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/65 via-white/10 to-amber-200/20"
        />

        {/* Header */}
        <div className="relative flex items-center justify-between border-b border-white/60 bg-white/40 px-6 py-4 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <span className="h-5 w-1.5 rounded-full bg-linear-to-b from-amber-300 to-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]" />
            <h3 className="text-sm font-bold uppercase tracking-wide text-amber-950">
              {editingAccount ? "Edit Account" : "Add New Account"}
            </h3>
          </div>
          <button
            onClick={onClose}
            type="button"
            className="cursor-pointer rounded-xl p-1.5 text-gray-500 transition-all duration-200 hover:rotate-90 hover:bg-white/70 hover:text-amber-950 active:scale-90"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmitForm} className="relative space-y-4 p-6">
          {/* Name */}
          <div className="space-y-1">
            <label className="px-1 text-[11px] font-bold uppercase tracking-wider text-amber-900">
              Name
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              placeholder="Enter name..."
              className={GLASS_INPUT}
            />
          </div>

          {/* Email */}
          <div className="space-y-1">
            <label className="px-1 text-[11px] font-bold uppercase tracking-wider text-amber-900">
              Email
            </label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              placeholder="name@amber.com"
              className={GLASS_INPUT}
            />
          </div>

          {/* Password */}
          <div className="space-y-1">
            <label className="px-1 text-[11px] font-bold uppercase tracking-wider text-amber-900">
              Password
            </label>
            <input
              type="text"
              required
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              placeholder="Enter password..."
              className={`${GLASS_INPUT} font-mono`}
            />
          </div>

          {/* Role */}
          <div className="space-y-1">
            <label className="px-1 text-[11px] font-bold uppercase tracking-wider text-amber-900">
              Role
            </label>
            <div className="relative">
              <select
                value={formData.role}
                onChange={(e) =>
                  setFormData({ ...formData, role: e.target.value })
                }
                className={`${GLASS_INPUT} cursor-pointer appearance-none pr-8`}
              >
                <option value="Admin">Admin</option>
                <option value="Counting">Counting</option>
                <option value="Design">Design</option>
                <option value="Casting">Casting</option>
                <option value="Sanding">Sanding</option>
                <option value="Setting">Setting</option>
                <option value="Polishing">Polishing</option>
                <option value="Plating">Plating</option>
                <option value="Customer">Customer</option>
              </select>
              <div className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-amber-700/70">
                <ChevronDown className="h-4 w-4" />
              </div>
            </div>
          </div>

          {/* Avatar */}
          <div className="space-y-1">
            <label className="px-1 text-[11px] font-bold uppercase tracking-wider text-amber-900">
              Avatar
            </label>

            {formData.avatar ? (
              <div className="group relative mx-auto my-2 h-20 w-20">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={formData.avatar}
                  alt="Avatar Preview"
                  className="h-20 w-20 rounded-full border-2 border-white/85 object-cover shadow-[0_6px_18px_rgba(245,158,11,0.28)]"
                />
                <button
                  type="button"
                  onClick={handleRemoveAvatar}
                  className="absolute -top-1 -right-1 cursor-pointer rounded-full border border-white/50 bg-red-600/90 p-1 text-white opacity-90 shadow-sm transition-all hover:scale-105 hover:bg-red-600 hover:opacity-100"
                  title="Xóa ảnh"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <label className="group flex h-24 w-full cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-amber-300/70 bg-white/45 backdrop-blur-sm transition-all hover:border-amber-400 hover:bg-white/70">
                <div className="flex flex-col items-center justify-center py-2 text-amber-800">
                  <Upload className="mb-1 h-5 w-5 text-amber-600 transition-transform group-hover:-translate-y-0.5" />
                  <span className="text-xs font-semibold">
                    Tải ảnh đại diện lên
                  </span>
                  <span className="text-[10px] text-gray-500">
                    PNG, JPG, WEBP (Tối đa 5MB)
                  </span>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarChange}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 border-t border-white/60 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-2xl border border-white/70 bg-white/60 px-4 py-2 text-xs font-bold uppercase tracking-wider text-amber-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-all hover:bg-white/85 active:scale-[0.97]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="group relative flex cursor-pointer items-center gap-1.5 overflow-hidden rounded-2xl border border-white/50 bg-linear-to-b from-amber-300/90 to-amber-500/90 px-5 py-2 text-xs font-bold uppercase tracking-wider text-white backdrop-blur-md shadow-[0_6px_18px_rgba(245,158,11,0.42),inset_0_1px_0_rgba(255,255,255,0.7)] transition-all duration-300 hover:-translate-y-0.5 hover:from-amber-300 hover:to-amber-500 active:translate-y-0 active:scale-[0.97]"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 top-0 h-1/2 rounded-b-full bg-linear-to-b from-white/50 to-transparent"
              />
              <Check className="relative h-4 w-4" />
              <span className="relative">Save</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==================== 2. MODAL XÁC NHẬN XÓA TÀI KHOẢN ====================
export function DeleteConfirmModal({
  isOpen,
  deletingAccount,
  onClose,
  onConfirm,
}: DeleteConfirmModalProps) {
  if (!isOpen || !deletingAccount) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-md">
      <div
        className={`relative w-full max-w-sm space-y-4 overflow-hidden rounded-3xl border border-red-200/80 bg-white/85 p-6 text-center backdrop-blur-2xl backdrop-saturate-150 supports-backdrop-filter:bg-white/65 ${GLASS_EDGE}`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/65 via-white/10 to-red-200/20"
        />

        <div className="relative mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-red-200/80 bg-red-100/80 text-red-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
          <ShieldAlert className="h-6 w-6" />
        </div>

        <div className="relative">
          <h3 className="text-base font-bold text-gray-900">
            Confirm Delete Account
          </h3>
          <p className="mt-1 text-xs text-gray-600">
            You are about to delete the account{" "}
            <span className="font-bold text-gray-900">
              {deletingAccount.name}
            </span>{" "}
            ({deletingAccount.id}). This action cannot be undone.
          </p>
        </div>

        <div className="relative flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-2xl border border-white/70 bg-white/65 px-4 py-2 text-xs font-bold uppercase tracking-wider text-gray-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] transition-all hover:bg-white/90 active:scale-[0.97]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="cursor-pointer rounded-2xl border border-white/50 bg-linear-to-b from-red-500/95 to-red-600/95 px-5 py-2 text-xs font-bold uppercase tracking-wider text-white shadow-[0_6px_18px_rgba(220,38,38,0.38),inset_0_1px_0_rgba(255,255,255,0.65)] transition-all hover:-translate-y-0.5 hover:from-red-500 hover:to-red-600 active:translate-y-0 active:scale-[0.97]"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}
