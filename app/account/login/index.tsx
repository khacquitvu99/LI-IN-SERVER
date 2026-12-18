"use client";

import { useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  Lock,
  LogIn,
  ArrowLeft,
  Loader2,
  AlertCircle,
  EyeOff,
  Eye,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { RootState, AppDispatch } from "@/store";
import {
  setLoading,
  loginSuccess,
  loginFailure,
} from "@/service/acc/authslice";

/* ---- Các lớp dùng chung cho hiệu ứng Liquid Glass (đồng bộ Sidebar) ---- */
const GLASS_EDGE =
  "shadow-[0_8px_32px_rgba(120,80,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.25)]";

const GLASS_INPUT =
  "w-full rounded-xl border border-white/70 bg-white/65 py-2.5 text-sm font-medium text-gray-900 backdrop-blur-sm shadow-[inset_0_1px_2px_rgba(120,80,0,0.06),0_1px_0_rgba(255,255,255,0.85)] transition-all duration-200 placeholder:text-gray-400 focus:border-amber-400/70 focus:bg-white/90 focus:ring-2 focus:ring-amber-400/50 focus:outline-none disabled:cursor-not-allowed disabled:opacity-65";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();

  const dispatch = useDispatch<AppDispatch>();

  const { isLoading, error } = useSelector((state: RootState) => state.auth);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    dispatch(setLoading(true));

    try {
      // Gọi API xác thực trực tiếp từ SQL Server
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: username.trim(),
          password: password,
        }),
      });

      const result = await response.json();

      if (result.success && result.user) {
        const matchedUser = result.user;

        // 1. Lưu thông tin đăng nhập vào Redux Store
        dispatch(
          loginSuccess({
            user: matchedUser,
            token: `acc_token_${matchedUser.id}_${Date.now()}`,
          }),
        );

        // 2. Lưu phiên vào LocalStorage để AuthGuard nhận diện
        localStorage.setItem("acc_current_user", JSON.stringify(matchedUser));

        // Sau khi state thay đổi, AuthGuard sẽ tự động quét thấy và điều hướng chuẩn xác theo Role.
        router.refresh();
      } else {
        dispatch(
          loginFailure(result.message || "Invalid username/email or password!"),
        );
      }
    } catch (err) {
      console.error("Login error!!", err);
      dispatch(
        loginFailure("A system error occurred. Please try again later!"),
      );
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-linear-to-br from-amber-50/80 via-stone-50 to-orange-50/70 p-4">
      {/* Ambient blobs cho hiệu ứng kính mờ */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-28 -left-24 h-96 w-96 rounded-full bg-amber-300/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed right-0 bottom-0 h-96 w-96 rounded-full bg-orange-200/30 blur-3xl"
      />

      <div
        className={`relative w-full max-w-md overflow-hidden rounded-3xl border border-white/60 bg-white/80 p-8 backdrop-blur-2xl backdrop-saturate-150 supports-backdrop-filter:bg-white/45 ${GLASS_EDGE} space-y-6`}
      >
        {/* Lớp ánh sáng khuếch tán phủ mặt kính */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/65 via-white/10 to-amber-200/20"
        />

        <div className="relative space-y-6">
          {/* HEADER */}
          <div className="flex flex-col items-center justify-center space-y-2.5 border-b border-white/60 pb-5">
            <div className="grid h-11 w-11 place-items-center rounded-2xl border border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white shadow-[0_6px_18px_rgba(245,158,11,0.42),inset_0_1px_0_rgba(255,255,255,0.75)]">
              <LogIn className="h-5 w-5" strokeWidth={2.25} />
            </div>
            <h1 className="whitespace-nowrap text-lg font-bold uppercase tracking-tight text-gray-900 md:text-xl">
              Login to System
            </h1>
            <p className="text-xs font-medium text-amber-800/80">
              Manage jewelry manufacturing &amp; production
            </p>
          </div>

          {error && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-red-200/80 bg-red-50/80 p-3 text-xs font-semibold text-red-700 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label className="px-1 text-[11px] font-bold uppercase tracking-wider text-amber-900">
                Username
              </label>
              <div className="relative flex items-center">
                <User className="pointer-events-none absolute left-3.5 h-4 w-4 text-amber-700/65" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter username..."
                  className={`${GLASS_INPUT} pr-3.5 pl-10`}
                  required
                  disabled={isLoading}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="px-1 text-[11px] font-bold uppercase tracking-wider text-amber-900">
                Password
              </label>
              <div className="relative flex items-center">
                <Lock className="pointer-events-none absolute left-3.5 h-4 w-4 text-amber-700/65" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password..."
                  className={`${GLASS_INPUT} pr-10 pl-10`}
                  required
                  disabled={isLoading}
                />

                {/* Nút bấm ẩn/hiện mật khẩu đặt ở góc phải */}
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-2.5 cursor-pointer rounded-lg p-1 text-gray-500 transition-colors hover:bg-white/70 hover:text-amber-700 focus:outline-none"
                >
                  {showPassword ? (
                    <EyeOff className="h-4.5 w-4.5" />
                  ) : (
                    <Eye className="h-4.5 w-4.5" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2.5 pt-2">
              {/* Link trở về trang chủ */}
              <Link
                href="/"
                title="Trở về trang chủ"
                className="group flex shrink-0 items-center justify-center rounded-2xl border border-white/70 bg-white/60 px-5 py-2.5 text-amber-700 backdrop-blur-md shadow-[0_4px_14px_rgba(120,80,0,0.08),inset_0_1px_0_rgba(255,255,255,0.9)] transition-all duration-200 hover:border-amber-300/80 hover:bg-white/85 active:scale-[0.97]"
              >
                <ArrowLeft className="h-5 w-5 transition-transform duration-200 group-hover:-translate-x-0.5" />
              </Link>

              {/* Button Login */}
              <button
                type="submit"
                disabled={isLoading}
                className="group relative flex w-full cursor-pointer items-center justify-center gap-2 overflow-hidden rounded-2xl border border-white/50 bg-linear-to-b from-amber-300/90 to-amber-500/90 px-4 py-2.5 text-sm font-bold text-white backdrop-blur-md backdrop-saturate-150 select-none shadow-[0_6px_20px_rgba(245,158,11,0.45),inset_0_1px_0_rgba(255,255,255,0.7),inset_0_-1px_0_rgba(180,83,9,0.25)] transition-all duration-300 ease-out hover:-translate-y-0.5 hover:from-amber-300 hover:to-amber-500 hover:shadow-[0_10px_28px_rgba(245,158,11,0.55),inset_0_1px_0_rgba(255,255,255,0.85)] active:translate-y-0 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-60"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-3 top-0 h-1/2 rounded-b-full bg-linear-to-b from-white/50 to-transparent"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 -skew-x-12 bg-linear-to-r from-transparent via-white/60 to-transparent opacity-0 transition-all duration-700 ease-out group-hover:left-[130%] group-hover:opacity-100"
                />
                {isLoading ? (
                  <>
                    <Loader2 className="relative h-4 w-4 animate-spin" />
                    <span className="relative">Logging in...</span>
                  </>
                ) : (
                  <>
                    <LogIn className="relative h-4 w-4" />
                    <span className="relative">Login</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
