"use client";

import { useState, useEffect, FormEvent } from "react";
import Link from "next/link";
import { UserAcc, AccountFormData } from "@/types";
import MenuLeft from "@/components/menuleft";
import {
  Users,
  UserPlus,
  Edit2,
  Trash2,
  Search,
  Eye,
  EyeOff,
  ArrowLeft,
} from "lucide-react";
import { AccountFormModal, DeleteConfirmModal } from "@/account/modal";

const DEFAULT_AVATAR =
  "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150";

/* ---- Các lớp dùng chung cho hiệu ứng Liquid Glass (đồng bộ Sidebar) ---- */
const GLASS_EDGE =
  "shadow-[0_8px_32px_rgba(120,80,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.25)]";

const GLASS_CARD = `relative overflow-hidden rounded-3xl border border-white/60 bg-white/80 backdrop-blur-2xl backdrop-saturate-150 supports-backdrop-filter:bg-white/40 ${GLASS_EDGE}`;

const GLASS_AMBER_BTN =
  "group relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-2xl border border-white/50 bg-linear-to-b from-amber-300/90 to-amber-500/90 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-white backdrop-blur-md backdrop-saturate-150 select-none shadow-[0_6px_20px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.7),inset_0_-1px_0_rgba(180,83,9,0.25)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:from-amber-300 hover:to-amber-500 hover:shadow-[0_10px_28px_rgba(245,158,11,0.55),inset_0_1px_0_rgba(255,255,255,0.85)] active:translate-y-0 active:scale-[0.97] cursor-pointer";

function resolveAvatarUrl(rawAvatar?: string | null): string {
  if (!rawAvatar) return DEFAULT_AVATAR;

  const value = rawAvatar.trim();
  if (!value || value.startsWith("blob:")) {
    return DEFAULT_AVATAR;
  }

  if (/^https?:\/\//i.test(value)) {
    return value;
  }

  const trimmed = value.replace(/^\/+/, "");
  if (trimmed.startsWith("api/images")) {
    return `/${trimmed}`;
  }

  return `/api/images?path=${encodeURIComponent(trimmed)}`;
}

export default function AdminDashboard() {
  const [accounts, setAccounts] = useState<UserAcc[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [showPasswordMap, setShowPasswordMap] = useState<{
    [key: string]: boolean;
  }>({});

  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<UserAcc | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState<UserAcc | null>(null);

  // State lưu file ảnh khi người dùng chọn tải lên
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [formData, setFormData] = useState<AccountFormData>({
    id: "",
    name: "",
    email: "",
    password: "",
    role: "",
    avatar: "",
  });

  // 1. LOAD DANH SÁCH TÀI KHOẢN (GET API)
  const fetchAccounts = async () => {
    try {
      const response = await fetch("/api/users");
      const result = await response.json();

      if (result.success && Array.isArray(result.data)) {
        const mappedData = result.data.map((item: any) => ({
          id: item.userID,
          avatar: item.avatar,
          name: item.name,
          email: item.email,
          password: item.password,
          role: item.role,
        }));
        setAccounts(mappedData);
      } else {
        setAccounts([]);
      }
    } catch (error) {
      console.error("Error loading the list!", error);
      setAccounts([]);
    } finally {
      setIsLoaded(true);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const toggleShowPassword = (id: string) => {
    setShowPasswordMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Modal Add
  const handleOpenAddModal = () => {
    setEditingAccount(null);
    setSelectedFile(null);
    setFormData({
      id: "",
      name: "",
      email: "",
      password: "",
      role: "Counting",
      avatar: "",
    });
    setIsFormModalOpen(true);
  };

  // Modal Edit
  const handleOpenEditModal = (account: UserAcc) => {
    setEditingAccount(account);
    setSelectedFile(null);
    setFormData({
      id: account.id,
      name: account.name,
      email: account.email,
      password: account.password || "",
      role: account.role || "",
      avatar: account.avatar || "",
    });
    setIsFormModalOpen(true);
  };

  // Modal Delete
  const handleOpenDeleteModal = (account: UserAcc) => {
    setDeletingAccount(account);
    setIsDeleteModalOpen(true);
  };

  // 2. XỬ LÝ THÊM HOẶC CẬP NHẬT TÀI KHOẢN (GOM CHUNG POST & PUT)
  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();

    try {
      let avatarUrl = formData.avatar;

      if (selectedFile) {
        const uploadDataForm = new FormData();
        uploadDataForm.append("file", selectedFile);

        const uploadRes = await fetch("/api/uploadImage", {
          method: "POST",
          body: uploadDataForm,
        });
        const uploadResult = await uploadRes.json();

        if (uploadResult.success) {
          avatarUrl = uploadResult.path || uploadResult.url || avatarUrl;
        } else {
          alert("Error upload image!!: " + uploadResult.error);
          return;
        }
      }

      const payload = {
        Name: formData.name,
        Email: formData.email,
        Password: formData.password,
        Role: formData.role || "User",
        Avatar: avatarUrl || DEFAULT_AVATAR,
      };

      const url = editingAccount
        ? `/api/User/${editingAccount.id}`
        : "/api/User";
      const method = editingAccount ? "PUT" : "POST";

      const response = await fetch(url, {
        method: method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await response.json();
      if (!result.success) {
        alert("Error: " + result.message);
        return;
      }

      alert(editingAccount ? "Update Successfully" : "Add New Successfully!");
      setIsFormModalOpen(false);
      fetchAccounts();
    } catch (error) {
      console.error("Error connecting to the data-saving API!!", error);
      alert("Unable to connect to the server to save data.!");
    }
  };

  // 3. XỬ LÝ XÓA TÀI KHOẢN TRÊN SQL SERVER
  const handleConfirmDelete = async () => {
    if (!deletingAccount) return;

    try {
      const response = await fetch(`/api/User/${deletingAccount.id}`, {
        method: "DELETE",
      });
      const result = await response.json();

      if (result.success) {
        alert("Delete acc successfully!!");
        fetchAccounts();
      } else {
        alert("Error delete: " + result.message);
      }
    } catch (error) {
      console.error("Error delete acc:", error);
      alert("Disconnect to server to delete!");
    } finally {
      setIsDeleteModalOpen(false);
      setDeletingAccount(null);
    }
  };

  // 4. LỌC - TÌM KIẾM
  const filteredAccounts = accounts.filter(
    (acc) =>
      acc.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      acc.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      String(acc.id).toLowerCase().includes(searchTerm.toLowerCase()),
  );

  if (!isLoaded)
    return (
      <div className="flex min-h-screen items-center justify-center bg-linear-to-br from-amber-50/75 via-stone-50 to-orange-50/65 p-8">
        <div
          className={`inline-flex items-center gap-2.5 rounded-3xl border border-white/60 bg-white/80 px-6 py-4 text-xs font-bold uppercase tracking-wider text-amber-800 backdrop-blur-2xl ${GLASS_EDGE}`}
        >
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
          <span>Loading accounts from SQL Server...</span>
        </div>
      </div>
    );

  return (
    <div className="relative min-h-screen overflow-hidden bg-linear-to-br from-amber-50/75 via-stone-50 to-orange-50/65">
      {/* Ambient blobs cho hiệu ứng kính mờ */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-28 -left-24 h-96 w-96 rounded-full bg-amber-300/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed right-0 bottom-0 h-96 w-96 rounded-full bg-orange-200/30 blur-3xl"
      />

      <div className="relative mx-auto w-full max-w-7xl space-y-6 p-4 md:p-8">
        {/* HEADER BAR */}
        <div className={`${GLASS_CARD} p-6`}>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/65 via-white/10 to-amber-200/20"
          />
          <div className="relative flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div className="flex items-center gap-3.5">
              <div className="grid h-11 w-11 place-items-center rounded-2xl border border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white shadow-[0_4px_14px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.7)]">
                <Users className="h-5 w-5" strokeWidth={2.25} />
              </div>
              <div>
                <h1 className="text-xl font-bold uppercase tracking-tight text-gray-900">
                  Account Management
                </h1>
                <p className="text-xs font-medium text-amber-800/80">
                  Manage all user accounts from SQL Server database
                </p>
              </div>
            </div>

            <button onClick={handleOpenAddModal} className={GLASS_AMBER_BTN}>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 top-0 h-1/2 rounded-b-full bg-linear-to-b from-white/50 to-transparent"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-linear-to-r from-transparent via-white/60 to-transparent opacity-0 transition-all duration-700 ease-out group-hover:left-[130%] group-hover:opacity-100"
              />
              <UserPlus className="relative h-4 w-4" />
              <span className="relative">Add Account</span>
            </button>
          </div>
        </div>

        {/* FILTER & SEARCH */}
        <div className={`${GLASS_CARD} p-4`}>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/60 via-white/10 to-amber-200/15"
          />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div className="relative max-w-md flex-1 min-w-56">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-amber-700/70" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name, email, or ID..."
                className="w-full rounded-xl border border-white/70 bg-white/65 py-2 pr-4 pl-10 text-xs font-medium text-gray-900 backdrop-blur-sm shadow-[inset_0_1px_2px_rgba(120,80,0,0.06),0_1px_0_rgba(255,255,255,0.85)] transition-all duration-200 placeholder:text-gray-400 focus:border-amber-400/70 focus:bg-white/90 focus:ring-2 focus:ring-amber-400/50 focus:outline-none"
              />
            </div>
            <div className="rounded-full border border-white/70 bg-white/55 px-3.5 py-1.5 text-xs font-semibold text-amber-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
              Total:{" "}
              <span className="font-mono font-bold">
                {filteredAccounts.length}
              </span>
            </div>
          </div>
        </div>

        {/* TABLE DANH SÁCH TÀI KHOẢN */}
        <div className={`${GLASS_CARD}`}>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/60 via-white/10 to-amber-200/15"
          />
          <div className="relative overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-white/60 bg-amber-100/45 text-[11px] font-bold uppercase tracking-wider text-amber-950">
                  <th className="border-r border-white/50 px-4 py-3.5">ID</th>
                  <th className="border-r border-white/50 px-4 py-3.5">
                    Avatar
                  </th>
                  <th className="border-r border-white/50 px-4 py-3.5">Name</th>
                  <th className="border-r border-white/50 px-4 py-3.5">
                    Email
                  </th>
                  <th className="border-r border-white/50 px-4 py-3.5">
                    Password
                  </th>
                  <th className="border-r border-white/50 px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/50 text-xs text-gray-800">
                {filteredAccounts.length > 0 ? (
                  filteredAccounts.map((account, index) => (
                    <tr
                      key={`${account.id}-${index}`}
                      className="transition-colors duration-200 hover:bg-white/45"
                    >
                      <td className="border-r border-white/45 px-4 py-3 font-mono font-bold text-amber-900">
                        {account.id}
                      </td>
                      <td className="border-r border-white/45 px-4 py-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={resolveAvatarUrl(account.avatar)}
                          alt={account.name}
                          className="h-9 w-9 rounded-full border border-white/80 object-cover shadow-[0_2px_8px_rgba(120,80,0,0.12)]"
                        />
                      </td>
                      <td className="border-r border-white/45 px-4 py-3 font-semibold text-gray-900">
                        {account.name}
                      </td>
                      <td className="border-r border-white/45 px-4 py-3 font-medium text-gray-600">
                        {account.email}
                      </td>
                      <td className="border-r border-white/45 px-4 py-3 font-mono">
                        <div className="flex items-center gap-2">
                          <span>
                            {showPasswordMap[account.id]
                              ? account.password || ""
                              : "••••••••"}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleShowPassword(account.id)}
                            className="cursor-pointer rounded-lg p-1 text-gray-500 transition-colors hover:bg-white/70 hover:text-amber-700"
                          >
                            {showPasswordMap[account.id] ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="border-r border-white/45 px-4 py-3 font-medium text-gray-700">
                        <span className="inline-flex rounded-full border border-white/70 bg-white/55 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                          {account.role}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => handleOpenEditModal(account)}
                            className="cursor-pointer rounded-xl border border-amber-200/80 bg-amber-100/70 p-1.5 text-amber-800 backdrop-blur-sm transition-all hover:scale-105 hover:bg-amber-200/85 active:scale-95"
                            title="Edit account"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleOpenDeleteModal(account)}
                            className="cursor-pointer rounded-xl border border-red-200/80 bg-red-100/70 p-1.5 text-red-700 backdrop-blur-sm transition-all hover:scale-105 hover:bg-red-200/85 active:scale-95"
                            title="Delete account"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-10 text-center text-xs font-semibold italic text-gray-500"
                    >
                      No accounts found!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* GO BACK HOME */}
        <div className={`${GLASS_CARD} p-4`}>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/60 via-white/10 to-amber-200/15"
          />
          <Link
            href="/"
            className="group relative inline-flex items-center gap-2.5 text-sm font-bold text-amber-800 transition-colors hover:text-amber-600"
          >
            <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
            <span className="group-hover:underline">Go back Home</span>
          </Link>
        </div>

        <AccountFormModal
          isOpen={isFormModalOpen}
          editingAccount={editingAccount}
          formData={formData}
          setFormData={setFormData}
          onClose={() => setIsFormModalOpen(false)}
          onSubmit={handleFormSubmit}
          fetchAccounts={fetchAccounts}
        />

        <DeleteConfirmModal
          isOpen={isDeleteModalOpen}
          deletingAccount={deletingAccount}
          onClose={() => setIsDeleteModalOpen(false)}
          onConfirm={handleConfirmDelete}
        />

        <div className="ml-64">
          <MenuLeft />
        </div>
      </div>
    </div>
  );
}
