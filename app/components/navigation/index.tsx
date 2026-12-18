"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "@/store";
import { loginSuccess, logout } from "@/service/acc/authslice";
import { LogOut, ChevronDown, Settings, LogIn } from "lucide-react";

// Tiêu đề theo đường dẫn: thêm trang mới chỉ cần thêm một dòng
const PAGE_TITLES: Record<string, string> = {
  "/": "LI-IN JEWELRY",
  "/counting": "COUNTING DEPARTMENT",
  "/customer": "ORDER INFORMATION",
  "/order": "Order Initialization",
  "/design3D": "3D Design Management",
  "/printing": "Printing 3D Management",
  "/CNC": "CNC/R&D Management",
};
const DEFAULT_TITLE = "ORDER MANAGEMENT";

export default function NavPage() {
  const pathname = usePathname();
  const router = useRouter();
  const dispatch = useDispatch();

  const { user, isAuthenticated } = useSelector(
    (state: RootState) => state.auth,
  );

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // 1. TỰ ĐỘNG KHÔI PHỤC PHIÊN ĐĂNG NHẬP TỪ LOCALSTORAGE KHI LOAD TRANG
  useEffect(() => {
    if (!isAuthenticated) {
      const savedUser = localStorage.getItem("amber_current_user");
      if (savedUser) {
        try {
          const parsedUser = JSON.parse(savedUser);
          dispatch(
            loginSuccess({
              user: parsedUser,
              token: `amber_token_${parsedUser.id}`,
            }),
          );
        } catch (error) {
          console.error("Failed to parse saved user:", error);
          localStorage.removeItem("amber_current_user");
        }
      }
    }
  }, [dispatch, isAuthenticated]);

  // 2. TỰ ĐỘNG ĐÓNG DROPDOWN KHI CLICK RA NGOÀI HOẶC NHẤN ESC
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsMenuOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, []);

  // 3. THANH NAV ĐẬM LÊN KHI CUỘN TRANG (để chữ phía sau không làm rối)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // 4. XỬ LÝ LOGOUT
  const handleLogout = () => {
    dispatch(logout());
    localStorage.removeItem("acc_current_user");
    localStorage.removeItem("amber_current_user");
    setIsMenuOpen(false);
    router.push("/");
  };

  const isHomePage = pathname === "/";
  const title = PAGE_TITLES[pathname] ?? DEFAULT_TITLE;

  return (
    <nav
      className={`fixed inset-x-0 top-0 z-40 rounded-b-3xl border-b border-white/60 backdrop-blur-2xl backdrop-saturate-150
        transition-all duration-500 ease-out
        ${
          scrolled
            ? "bg-white/75 shadow-[0_12px_40px_rgba(120,80,0,0.18),inset_0_-1px_0_rgba(255,255,255,0.75)]"
            : "bg-white/55 shadow-[0_8px_32px_rgba(120,80,0,0.10),inset_0_-1px_0_rgba(255,255,255,0.75)]"
        }`}
    >
      {/* Vệt sáng khuếch tán phủ lên mặt kính */}
      <span className="pointer-events-none absolute inset-0 rounded-b-3xl bg-linear-to-br from-white/65 via-white/10 to-amber-200/20" />

      {/* Đường viền sáng hổ phách dưới đáy */}
      <span className="pointer-events-none absolute inset-x-8 bottom-0 h-px bg-linear-to-r from-transparent via-amber-400/70 to-transparent" />

      <div className="relative mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:h-20 sm:px-6 lg:px-8">
        {/* Góc trái: Logo (nếu nút ☰ nằm trong MenuLeft, canh nó theo top-3 sm:top-5 h-10 để khớp tâm nav) */}
        <div className="z-10 flex shrink-0 items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className="group rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80"
          >
            <img
              src="/LOGO-LIIN.jpg"
              alt="LI-IN JEWELRY"
              className="h-11 w-auto cursor-pointer object-contain contrast-125 mix-blend-multiply transition-transform duration-300 group-hover:scale-105 sm:h-16"
            />
          </Link>
        </div>

        {/* Tiêu đề căn giữa */}
        <div className="pointer-events-none flex min-w-0 flex-1 items-center justify-center px-1 sm:px-28">
          <h1
            key={title}
            className={`animate-fade-up pointer-events-auto line-clamp-2 text-center text-xs font-bold leading-tight tracking-tight uppercase sm:line-clamp-1 sm:text-xl md:text-2xl lg:text-3xl ${
              isHomePage
                ? "bg-linear-to-r from-amber-500 via-amber-600 to-orange-500 bg-clip-text text-transparent"
                : "text-gray-800"
            }`}
          >
            {title}
          </h1>
        </div>

        {/* Góc phải: Profile hoặc nút Login */}
        <div className="z-10 flex shrink-0 items-center space-x-2 sm:space-x-4">
          {isAuthenticated && user ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setIsMenuOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={isMenuOpen}
                className={`group flex cursor-pointer items-center gap-1.5 rounded-2xl border p-1 transition-all duration-300 active:scale-95 sm:gap-2.5 sm:p-1.5
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80
                  ${
                    isMenuOpen
                      ? "border-white/70 bg-white/70 shadow-[0_4px_14px_rgba(120,80,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9)]"
                      : "border-transparent hover:border-white/70 hover:bg-white/55 hover:shadow-[0_4px_14px_rgba(120,80,0,0.10),inset_0_1px_0_rgba(255,255,255,0.9)]"
                  }`}
              >
                <img
                  src={
                    user.avatar ||
                    "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150"
                  }
                  alt={user.name}
                  className="h-8 w-8 shrink-0 rounded-full border-2 border-white object-cover shadow-[0_0_0_2px_rgba(251,191,36,0.9),0_4px_10px_rgba(245,158,11,0.35)] transition-transform duration-300 group-hover:scale-105 sm:h-9 sm:w-9"
                />
                <div className="hidden text-left md:block">
                  <p className="text-xs font-bold leading-tight text-gray-900">
                    {user.name}
                  </p>
                  <p className="text-[10px] font-semibold text-amber-700">
                    {user.role || "Staff"}
                  </p>
                </div>
                <ChevronDown
                  className={`h-3.5 w-3.5 shrink-0 text-gray-500 transition-transform duration-300 sm:h-4 sm:w-4 ${
                    isMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {/* Popover: kính đậm hơn để chữ rõ */}
              {isMenuOpen && (
                <div
                  role="menu"
                  className="animate-fade-up absolute right-0 mt-3 w-52 origin-top-right overflow-hidden rounded-2xl border border-white/70 bg-white/80 p-1.5 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_16px_48px_rgba(120,80,0,0.22),inset_0_1px_0_rgba(255,255,255,0.95)]"
                >
                  <div className="mb-1 rounded-xl border border-white/60 bg-white/50 px-3 py-2 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] md:hidden">
                    <p className="truncate text-xs font-bold text-gray-900">
                      {user.name}
                    </p>
                    <p className="text-[10px] font-semibold text-amber-700">
                      {user.role}
                    </p>
                  </div>

                  {user?.role === "Admin" && (
                    <Link
                      href="/admin"
                      role="menuitem"
                      onClick={() => setIsMenuOpen(false)}
                      className="group flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-bold text-amber-700 transition-all duration-200 hover:bg-amber-100/70 active:scale-[0.97]"
                    >
                      <Settings className="h-4 w-4 transition-transform duration-300 group-hover:rotate-90" />
                      <span>Dashboard</span>
                    </Link>
                  )}

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="group flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold text-red-600 transition-all duration-200 hover:bg-red-500/10 active:scale-[0.97]"
                  >
                    <LogOut className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                    <span>Logout</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link
              href="/login"
              className="glass-amber group relative inline-flex items-center gap-1.5 overflow-hidden whitespace-nowrap rounded-2xl px-3 py-1.5 text-center text-xs font-bold transition-all duration-300 hover:-translate-y-0.5 hover:brightness-105 active:translate-y-0 active:scale-95 sm:px-5 sm:py-2 sm:text-sm
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80 focus-visible:ring-offset-2"
            >
              {/* Vệt phản chiếu trên mặt kính */}
              <span className="pointer-events-none absolute inset-x-2 top-0 h-1/2 rounded-b-full bg-linear-to-b from-white/50 to-transparent" />
              <LogIn className="relative h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
              <span className="relative">Login</span>
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
