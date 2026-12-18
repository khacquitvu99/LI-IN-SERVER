"use client";

/**
 * GLASS KIT — liquid glass tông hổ phách, chuẩn theo LabelContent.
 * Đặt tại: app/components/ui/glass.tsx   (import: "@/components/ui/glass")
 */

import {
  forwardRef,
  useEffect,
  useId,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";
import { createPortal } from "react-dom";
import { LoaderPinwheel, X } from "lucide-react";
import {
  preventNonNumericKeys,
  sanitizeNumericInput,
} from "@/service/numberHook";

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

export const cx = (...c: Array<string | false | null | undefined>) =>
  c.filter(Boolean).join(" ");

/** "YYYY-MM-DDTHH:mm" giờ địa phương, dùng cho min của datetime-local */
export const getMinDateTimeLocal = () => {
  const now = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}T${p(now.getHours())}:${p(now.getMinutes())}`;
};

/* ------------------------------------------------------------------ */
/* Tokens (giữ đúng chuỗi class của LabelContent)                      */
/* ------------------------------------------------------------------ */

export const GLASS_PANEL =
  "relative rounded-3xl border border-white/60 bg-white/40 backdrop-blur-2xl backdrop-saturate-150 " +
  "shadow-[0_8px_32px_rgba(120,80,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.25)]";

export const GLASS_SHEEN =
  "pointer-events-none absolute inset-0 rounded-3xl bg-linear-to-br from-white/60 via-white/5 to-amber-200/20";

export const GLASS_EDGE =
  "pointer-events-none absolute inset-x-8 bottom-0 h-px bg-linear-to-r from-transparent via-amber-400/70 to-transparent";

export const GLASS_INSET =
  "relative rounded-2xl border border-white/70 bg-white/55 " +
  "shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_rgba(120,80,0,0.06)]";

/** Ô nhập kính (cùng ngôn ngữ với Fillter) */
export const GLASS_FIELD =
  "rounded-xl border border-white/70 bg-white/60 " +
  "shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_rgba(120,80,0,0.06)] " +
  "transition-all duration-300 hover:bg-white/75 hover:border-amber-200 " +
  "focus:bg-white/85 focus:border-amber-300 focus:ring-4 focus:ring-amber-300/30";

/** Ô chỉ-đọc / tự tính: kính mờ, không có hiệu ứng hover-focus */
const GLASS_COMPUTED =
  "rounded-xl border border-white/40 bg-white/25 cursor-not-allowed";

/** Bảng kính */
export const GLASS_TABLE_WRAP =
  "overflow-x-auto rounded-2xl border border-white/70 bg-white/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]";
export const GLASS_TH =
  "bg-amber-100/40 px-3 py-2.5 text-left text-[10px] font-bold uppercase tracking-wider text-amber-700 sm:text-xs";

/* ------------------------------------------------------------------ */
/* Panel & tiêu đề                                                     */
/* ------------------------------------------------------------------ */

export function GlassPanel({
  id,
  loading,
  flush = false,
  className,
  panelClassName,
  children,
}: {
  id?: string;
  loading?: boolean;
  /** true = bỏ padding mặc định của khung */
  flush?: boolean;
  /** class layout của phần ruột (flex, grid, space-y...) */
  className?: string;
  /** class thêm cho khung ngoài (margin, width...) */
  panelClassName?: string;
  children: ReactNode;
}) {
  return (
    <div
      id={id}
      aria-busy={loading}
      className={cx(GLASS_PANEL, !flush && "p-4 sm:p-5", panelClassName)}
    >
      <span aria-hidden className={GLASS_SHEEN} />
      <span aria-hidden className={GLASS_EDGE} />
      <div className={cx("relative", className)}>{children}</div>
    </div>
  );
}

export function GlassInset({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cx(GLASS_INSET, "px-2.5 py-1.5 sm:px-3.5 sm:py-2", className)}
    >
      {children}
    </div>
  );
}

export function GlassSectionTitle({
  children,
  loading,
}: {
  children: ReactNode;
  loading?: boolean;
}) {
  return (
    <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-amber-900">
      <span className="h-2 w-2 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.6)]" />
      {children}
      {loading && <GlassSpinner />}
    </h3>
  );
}

export function GlassSpinner({ className }: { className?: string }) {
  return (
    <LoaderPinwheel
      aria-hidden
      className={cx(
        "h-3 w-3 shrink-0 animate-spin text-amber-500 sm:h-3.5 sm:w-3.5",
        className,
      )}
    />
  );
}

export function GlassIconTile({
  icon,
  active = false,
  className,
}: {
  icon: ReactNode;
  active?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "relative grid h-11 w-11 shrink-0 place-items-center rounded-2xl border transition-all duration-300",
        active
          ? "border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white shadow-[0_4px_14px_rgba(245,158,11,0.4),inset_0_1px_0_rgba(255,255,255,0.7)]"
          : "border-white/70 bg-white/55 text-amber-500 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]",
        className,
      )}
    >
      {icon}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Nhãn + ô nhập                                                       */
/* ------------------------------------------------------------------ */

type Tone = "default" | "danger";

export function GlassCell({
  label,
  htmlFor,
  tone = "default",
  loading,
  icon,
  className,
  children,
}: {
  label: ReactNode;
  htmlFor?: string;
  tone?: Tone;
  loading?: boolean;
  icon?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cx("flex min-w-0 flex-col", className)}>
      <label
        htmlFor={htmlFor}
        className={cx(
          "mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider sm:text-xs",
          tone === "danger" ? "text-red-700" : "text-amber-700",
        )}
      >
        {icon}
        <span className="truncate">{label}</span>
        {loading && <GlassSpinner />}
      </label>
      {children}
    </div>
  );
}

interface GlassInputProps extends InputHTMLAttributes<HTMLInputElement> {
  tone?: Tone;
  mono?: boolean;
  right?: boolean;
  loading?: boolean;
}

/** readOnly = ô tự tính (kính mờ); còn lại là ô nhập kính */
export const GlassInput = forwardRef<HTMLInputElement, GlassInputProps>(
  function GlassInput(
    { tone = "default", mono, right, loading, className, readOnly, ...rest },
    ref,
  ) {
    return (
      <input
        ref={ref}
        readOnly={readOnly}
        className={cx(
          "w-full min-w-0 px-2.5 py-1.5 text-sm font-semibold transition-opacity duration-300",
          "placeholder:font-medium placeholder:text-amber-700/35 focus:outline-none",
          readOnly ? GLASS_COMPUTED : GLASS_FIELD,
          tone === "danger" ? "text-red-600" : "text-amber-950",
          mono && "font-mono",
          right && "text-right",
          loading && "opacity-50",
          className,
        )}
        {...rest}
      />
    );
  },
);

/** Ô số thập phân: giữ nguyên cách sanitize + chặn phím của dự án */
export function GlassNumberInput({
  value,
  onValueChange,
  ...rest
}: Omit<GlassInputProps, "value" | "onChange" | "type"> & {
  value: number | string | null | undefined;
  onValueChange?: (next: number) => void;
}) {
  return (
    <GlassInput
      type="text"
      inputMode="decimal"
      mono
      right
      placeholder="0.0"
      value={value ?? 0}
      onKeyDown={preventNonNumericKeys}
      onChange={(e) => {
        if (!onValueChange) return;
        const sanitized = sanitizeNumericInput(e.target.value, {
          allowDecimal: true,
          allowEmpty: true,
        });
        onValueChange(sanitized === "" ? 0 : Number(sanitized));
      }}
      {...rest}
    />
  );
}

export const GlassTextarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function GlassTextarea({ className, ...rest }, ref) {
  return (
    <textarea
      ref={ref}
      className={cx(
        "w-full px-3 py-2 text-sm font-semibold text-amber-950 focus:outline-none",
        "placeholder:font-medium placeholder:text-amber-700/35",
        GLASS_FIELD,
        className,
      )}
      {...rest}
    />
  );
});

/* ------------------------------------------------------------------ */
/* Nút                                                                 */
/* ------------------------------------------------------------------ */

export function GlassButton({
  variant = "glass",
  className,
  children,
  type = "button",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "glass" | "danger";
}) {
  const look = {
    primary:
      "border-white/50 bg-linear-to-b from-amber-300 to-amber-500 text-white " +
      "shadow-[0_4px_14px_rgba(245,158,11,0.4),inset_0_1px_0_rgba(255,255,255,0.7)] hover:from-amber-300 hover:to-amber-600",
    glass:
      "border-white/70 bg-white/55 text-amber-800 " +
      "shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_rgba(120,80,0,0.06)] hover:bg-white/75 hover:border-amber-200",
    danger:
      "border-red-200/70 bg-red-50/60 text-red-700 " +
      "shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] hover:bg-red-100/70 hover:border-red-300",
  }[variant];

  return (
    <button
      type={type}
      className={cx(
        "inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border px-3.5 text-xs font-bold sm:h-10 sm:px-5 sm:text-sm",
        "transition-all duration-300 active:scale-[0.97]",
        "focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/40",
        "disabled:pointer-events-none disabled:opacity-50",
        look,
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Modal kính                                                          */
/* ------------------------------------------------------------------ */

export function GlassModal({
  open,
  onClose,
  title,
  icon,
  busy = false,
  size = "md",
  footer,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  icon?: ReactNode;
  /** đang lưu/xoá: khoá đóng bằng Esc, click nền và nút X */
  busy?: boolean;
  size?: "sm" | "md" | "lg" | "xl";
  footer?: ReactNode;
  children: ReactNode;
}) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, busy, onClose]);

  if (!open) return null;

  const maxW = {
    sm: "max-w-md",
    md: "max-w-xl",
    lg: "max-w-3xl",
    xl: "max-w-5xl",
  }[size];

  // Portal ra body: tránh bị nhốt trong cha có backdrop-filter/transform
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-amber-950/25 p-3 backdrop-blur-sm sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      {/* Khung kính: flex-col, không overflow — chỉ phần body cuộn */}
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={cx(
          "animate-fade-up relative flex max-h-[92dvh] min-h-0 w-full flex-col rounded-3xl border border-white/70 bg-white/75 backdrop-blur-2xl backdrop-saturate-150",
          "shadow-[0_16px_48px_rgba(120,80,0,0.28),inset_0_1px_0_rgba(255,255,255,0.95)]",
          maxW,
        )}
      >
        <span aria-hidden className={GLASS_SHEEN} />

        {/* Header cố định */}
        <div className="relative mx-4 flex shrink-0 items-center justify-between gap-3 border-b border-white/70 pb-3 pt-4 sm:mx-6 sm:pt-6">
          <div className="flex min-w-0 items-center gap-2.5">
            {icon}
            <h2
              id={titleId}
              className="truncate text-base font-extrabold text-amber-950 sm:text-lg"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            disabled={busy}
            className="grid h-8 w-8 shrink-0 cursor-pointer place-items-center rounded-xl border border-white/70 bg-white/55 text-amber-700 transition-all duration-300 hover:bg-white/80 focus:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/40 disabled:opacity-50"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body: vùng duy nhất được cuộn */}
        <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6">
          {children}
        </div>

        {/* Footer cố định */}
        {footer && (
          <div className="relative mx-4 flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-white/70 pb-4 pt-3 sm:mx-6 sm:pb-6">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
