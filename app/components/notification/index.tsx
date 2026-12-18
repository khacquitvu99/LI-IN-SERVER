"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BellRing, Clock, RefreshCcw, Megaphone } from "lucide-react";
import { NotificationItem } from "@/types";
import { getStatusLabel } from "@/components/attribute";

interface LiveStatusScrollProps {
  notifications?: NotificationItem[];
}

const POLL_MS = 10_000; // chu kỳ khi bình thường
const MAX_POLL_MS = 60_000; // chu kỳ tối đa khi API lỗi (backoff)
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_ITEMS = 100;

const mapLog = (item: any): NotificationItem => ({
  id: item.LogID || item.logID,
  productName: item.ProductName || item.productName,
  statusText: item.StatusText || item.statusText,
  timestamp: item.CreatedAt || item.createdAt,
});

// Gộp log mới vào danh sách cũ: khử trùng theo id, sắp mới nhất lên đầu,
// bỏ log quá 7 ngày, giới hạn số lượng.
const mergeLogs = (
  prev: NotificationItem[],
  incoming: NotificationItem[],
): NotificationItem[] => {
  const map = new Map<NotificationItem["id"], NotificationItem>();
  for (const it of prev) map.set(it.id, it);
  for (const it of incoming) map.set(it.id, it);

  const now = Date.now();
  return Array.from(map.values())
    .filter((it) => {
      const t = new Date(it.timestamp as string).getTime();
      return !Number.isNaN(t) && now - t <= SEVEN_DAYS_MS;
    })
    .sort(
      (a, b) =>
        new Date(b.timestamp as string).getTime() -
        new Date(a.timestamp as string).getTime(),
    )
    .slice(0, MAX_ITEMS);
};

const formatTime = (timestamp: NotificationItem["timestamp"]) => {
  if (!timestamp) return "";
  const parsedDate = new Date(timestamp);
  if (isNaN(parsedDate.getTime())) return String(timestamp);

  const timePart = parsedDate.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const day = String(parsedDate.getDate()).padStart(2, "0");
  const month = String(parsedDate.getMonth() + 1).padStart(2, "0");

  return `${timePart} ${day}/${month}`;
};

export default function LiveStatusScroll({
  notifications: initialNotifications,
}: LiveStatusScrollProps) {
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    initialNotifications || [],
  );
  const [loading, setLoading] = useState<boolean>(false);

  const lastSeenRef = useRef<string | null>(null); // mốc thời gian log mới nhất đã có
  const inFlightRef = useRef(false); // chặn gọi chồng request
  const abortRef = useRef<AbortController | null>(null);

  // Trả về true nếu OK, false nếu lỗi (để backoff)
  const fetchLogs = useCallback(async (manual = false): Promise<boolean> => {
    if (inFlightRef.current) return true;
    inFlightRef.current = true;

    const controller = new AbortController();
    abortRef.current = controller;

    // Chỉ hiện spinner ở lần tải đầu hoặc khi bấm nút, tránh nháy mỗi 10s
    const showSpinner = manual || lastSeenRef.current === null;
    if (showSpinner) setLoading(true);

    try {
      // Bấm refresh thủ công => tải lại đầy đủ; còn lại chỉ xin log MỚI
      const since = manual ? null : lastSeenRef.current;
      const url = since
        ? `/api/WorkflowLogs?since=${encodeURIComponent(since)}`
        : "/api/WorkflowLogs";

      const res = await fetch(url, {
        signal: controller.signal,
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const result = await res.json();

      if (result.success && Array.isArray(result.data)) {
        const incoming: NotificationItem[] = result.data.map(mapLog);

        setNotifications((prev) => {
          const next = mergeLogs(manual ? [] : prev, incoming);
          if (next[0]?.timestamp) {
            lastSeenRef.current = next[0].timestamp as string;
          } else if (lastSeenRef.current === null) {
            lastSeenRef.current = new Date(0).toISOString(); // đã load xong, chưa có log
          }
          return next;
        });
      }
      return true;
    } catch (error) {
      if ((error as Error).name === "AbortError") return true;
      console.error("Error fetching workflow logs feed:", error);
      return false;
    } finally {
      inFlightRef.current = false;
      if (showSpinner) setLoading(false);
    }
  }, []);

  // Polling thông minh: dừng khi tab ẩn, quay lại thì tải ngay, lỗi thì giãn dần
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelled = false;
    let delay = POLL_MS;

    const schedule = (ms: number) => {
      clearTimeout(timer);
      if (cancelled || document.hidden) return;
      timer = setTimeout(tick, ms);
    };

    const tick = async () => {
      const ok = await fetchLogs();
      delay = ok ? POLL_MS : Math.min(delay * 2, MAX_POLL_MS);
      schedule(delay);
    };

    const onVisibility = () => {
      if (document.hidden) {
        clearTimeout(timer);
      } else {
        delay = POLL_MS;
        schedule(0); // quay lại tab => cập nhật ngay
      }
    };

    schedule(0);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      abortRef.current?.abort();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [fetchLogs]);

  return (
    <div
      className="relative w-full overflow-hidden rounded-3xl border border-white/60 bg-white/40 backdrop-blur-2xl backdrop-saturate-150
                 shadow-[0_8px_32px_rgba(120,80,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9),inset_0_-1px_0_rgba(255,255,255,0.25)]"
    >
      {/* Header: kính hổ phách */}
      <div
        className="relative flex items-center justify-between gap-2 border-b border-white/40 bg-linear-to-b from-amber-300/90 to-amber-500/90 px-3 py-2.5 text-white
                   shadow-[inset_0_1px_0_rgba(255,255,255,0.7),inset_0_-1px_0_rgba(180,83,9,0.25)] sm:px-4"
      >
        {/* Vệt phản chiếu trên mặt kính */}
        <span className="pointer-events-none absolute inset-x-4 top-0 h-1/2 rounded-b-full bg-linear-to-b from-white/45 to-transparent" />

        <div className="relative flex min-w-0 items-center gap-2 text-xs font-bold sm:text-sm">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-xl border border-white/50 bg-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.6)]">
            <BellRing className="h-4 w-4 animate-bounce text-white" />
          </span>
          <span className="truncate drop-shadow-sm">
            Notification processing
          </span>
        </div>

        <div className="relative flex shrink-0 items-center gap-1.5 sm:gap-2">
          <span className="whitespace-nowrap rounded-full border border-white/50 bg-white/25 px-2.5 py-0.5 text-[11px] font-semibold shadow-[inset_0_1px_0_rgba(255,255,255,0.6)] sm:text-xs">
            {notifications.length} logs recorded
          </span>
          <button
            type="button"
            onClick={() => fetchLogs(true)}
            className="group grid h-7 w-7 shrink-0 cursor-pointer place-items-center rounded-full border border-transparent transition-all duration-200
                       hover:border-white/50 hover:bg-white/25 active:scale-90
                       focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
            title="Làm mới log"
            aria-label="Làm mới log"
          >
            <RefreshCcw
              className={`h-3.5 w-3.5 text-white transition-transform duration-500 group-hover:rotate-180 ${
                loading ? "animate-spin" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {/* Danh sách có thanh cuộn */}
      <div className="relative max-h-20 space-y-1 overflow-y-auto p-1.5 scrollbar-thin scrollbar-thumb-amber-300 sm:max-h-20 sm:p-2">
        {notifications.length > 0 ? (
          notifications.map((item, index) => {
            const isLatest = index === 0;
            const statusKey = String(item.statusText ?? "").trim();
            const statusLabel =
              getStatusLabel(statusKey) || item.statusText || "In Progress";

            return (
              <div
                key={item.id}
                className={`group flex items-center justify-between gap-1.5 rounded-2xl border px-1.5 py-1.5 text-xs transition-all duration-300 sm:gap-2 sm:px-2 sm:py-2 ${
                  isLatest
                    ? "animate-fade-up border-emerald-300/70 bg-emerald-50/70 font-semibold shadow-[0_4px_14px_rgba(16,185,129,0.15),inset_0_1px_0_rgba(255,255,255,0.9)]"
                    : "border-transparent hover:border-white/70 hover:bg-white/50 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
                }`}
              >
                <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
                  <span
                    className={`hidden h-6 w-6 shrink-0 place-items-center rounded-lg border sm:grid ${
                      isLatest
                        ? "border-emerald-200/80 bg-white/70"
                        : "border-white/60 bg-white/50"
                    }`}
                  >
                    <Megaphone className="h-3.5 w-3.5 text-amber-600" />
                  </span>

                  {/* Câu thông báo trạng thái */}
                  <span className="flex min-w-0 items-center gap-1 truncate font-medium text-gray-700 sm:gap-1.5">
                    <span className="hidden shrink-0 sm:inline">
                      The product
                    </span>
                    <span className="inline-flex shrink-0 items-center rounded-md px-1 font-bold text-amber-700">
                      {item.productName}
                    </span>
                    <span className="hidden shrink-0 sm:inline">
                      status has just been updated to
                    </span>

                    <span className="truncate rounded-full border border-red-200/60 bg-red-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-red-700 sm:text-xs">
                      {statusLabel}
                    </span>

                    {isLatest && (
                      <span className="relative flex h-2 w-2 shrink-0">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-70" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
                      </span>
                    )}
                  </span>
                </div>

                {/* Giờ phút giây + ngày/tháng */}
                <div
                  className={`flex shrink-0 items-center gap-1 rounded-lg border px-1.5 py-0.5 text-[10px] font-medium leading-none sm:px-2 sm:text-xs ${
                    isLatest
                      ? "border-amber-300/70 bg-white/80 text-amber-900 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
                      : "border-white/60 bg-white/40 text-gray-600"
                  }`}
                >
                  <Clock className="h-3 w-3 shrink-0 text-amber-600 sm:h-3.5 sm:w-3.5" />
                  <span className="whitespace-nowrap tabular-nums">
                    {formatTime(item.timestamp)}
                  </span>
                </div>
              </div>
            );
          })
        ) : (
          <div className="py-4 text-center text-xs italic text-gray-500">
            {loading
              ? "Đang tải dữ liệu log..."
              : "Chưa có hoạt động nào được ghi nhận..."}
          </div>
        )}
      </div>
    </div>
  );
}
