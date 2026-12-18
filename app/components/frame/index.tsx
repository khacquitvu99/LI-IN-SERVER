"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ImageOff } from "lucide-react";
import { GlassPanel, GlassSectionTitle, GlassSpinner, cx } from "@/components/ui/glass";

interface PictureFrameProps {
  designImg?: string;
  statusImg?: string;
  stoneDiagramImg?: string;
  productEndpoint?: string;
  productStatusEndpoint?: string;
  productGetAllEndpoint?: string;
  dsProcessEndpoint?: string;
}

interface StageTableConfig {
  endpoint: string;
  imageFields: string[];
  label: string;
  fallbackStages?: {
    endpoint: string;
    imageFields: string[];
    label: string;
  }[];
}

const STATUS_TO_STAGE_CONFIG: Record<number, StageTableConfig> = {
  1: {
    endpoint: "/api/product/getAll",
    imageFields: ["statusImg", "productImg", "image"],
    label: "New Order",
  },
  2: {
    endpoint: "/api/product/getAll",
    imageFields: ["statusImg", "productImg", "image"],
    label: "Quotation",
  },
  3: {
    endpoint: "/api/DsProcess",
    imageFields: ["processImage", "designImg", "image"],
    label: "Design 3D",
  },
  4: {
    endpoint: "/api/DsProcess",
    imageFields: ["processImage", "designImg", "image"],
    label: "Printing/CNC",
  },
  5: {
    endpoint: "/api/casting",
    imageFields: ["castingImg", "castingIMG", "CastingIMG"],
    label: "Casting",
  },
  6: {
    endpoint: "/api/sanding",
    imageFields: ["sandingImg", "sandingIMG", "SandingIMG"],
    label: "Sanding",
    fallbackStages: [
      {
        endpoint: "/api/casting",
        imageFields: ["castingImg", "castingIMG", "CastingIMG"],
        label: "Casting",
      },
    ],
  },
  7: {
    endpoint: "/api/settingGem",
    imageFields: [
      "settingGemImg",
      "settingGemIMG",
      "settingImg",
      "SettingGemIMG",
    ],
    label: "Setting Gem",
    fallbackStages: [
      {
        endpoint: "/api/sanding",
        imageFields: ["sandingImg", "sandingIMG", "SandingIMG"],
        label: "Sanding",
      },
      {
        endpoint: "/api/casting",
        imageFields: ["castingImg", "castingIMG", "CastingIMG"],
        label: "Casting",
      },
    ],
  },
  8: {
    endpoint: "/api/polishing",
    imageFields: ["polishingImg", "polishingIMG", "PolishingIMG"],
    label: "Polishing",
    fallbackStages: [
      {
        endpoint: "/api/settingGem",
        imageFields: [
          "settingGemImg",
          "settingGemIMG",
          "settingImg",
          "SettingGemIMG",
        ],
        label: "Setting Gem",
      },
      {
        endpoint: "/api/sanding",
        imageFields: ["sandingImg", "sandingIMG", "SandingIMG"],
        label: "Sanding",
      },
      {
        endpoint: "/api/casting",
        imageFields: ["castingImg", "castingIMG", "CastingIMG"],
        label: "Casting",
      },
    ],
  },
  9: {
    endpoint: "/api/plating",
    imageFields: ["platingImg", "platingIMG", "PlatingIMG"],
    label: "Plating",
    fallbackStages: [
      {
        endpoint: "/api/polishing",
        imageFields: ["polishingImg", "polishingIMG", "PolishingIMG"],
        label: "Polishing",
      },
      {
        endpoint: "/api/settingGem",
        imageFields: [
          "settingGemImg",
          "settingGemIMG",
          "settingImg",
          "SettingGemIMG",
        ],
        label: "Setting Gem",
      },
      {
        endpoint: "/api/sanding",
        imageFields: ["sandingImg", "sandingIMG", "SandingIMG"],
        label: "Sanding",
      },
      {
        endpoint: "/api/casting",
        imageFields: ["castingImg", "castingIMG", "CastingIMG"],
        label: "Casting",
      },
    ],
  },
  10: {
    endpoint: "/api/plating",
    imageFields: ["platingImg", "platingIMG", "PlatingIMG"],
    label: "Completed",
    fallbackStages: [
      {
        endpoint: "/api/polishing",
        imageFields: ["polishingImg", "polishingIMG", "PolishingIMG"],
        label: "Polishing",
      },
      {
        endpoint: "/api/settingGem",
        imageFields: [
          "settingGemImg",
          "settingGemIMG",
          "settingImg",
          "SettingGemIMG",
        ],
        label: "Setting Gem",
      },
      {
        endpoint: "/api/sanding",
        imageFields: ["sandingImg", "sandingIMG", "SandingIMG"],
        label: "Sanding",
      },
      {
        endpoint: "/api/casting",
        imageFields: ["castingImg", "castingIMG", "CastingIMG"],
        label: "Casting",
      },
    ],
  },
};

function buildMediaImageUrl(rawPath?: string | null): string {
  if (!rawPath) return "";

  const value = rawPath.trim();
  if (!value) return "";

  if (/^https?:\/\//i.test(value) || value.startsWith("blob:")) {
    return value;
  }

  const queryIndex = value.indexOf("?path=");
  if (queryIndex !== -1) {
    const existingPath = value.slice(queryIndex + 6);
    if (!existingPath) return "";

    let decoded = existingPath;
    if (/%[0-9A-Fa-f]{2}/.test(existingPath)) {
      try {
        decoded = decodeURIComponent(existingPath);
      } catch {
        decoded = existingPath;
      }
    }
    return `/api/images?path=${encodeURIComponent(decoded)}`;
  }

  const trimmed = value.replace(/^\/+/, "");
  if (trimmed.startsWith("api/images/")) {
    const subPath = trimmed.slice("api/images/".length);
    let decoded = subPath;
    if (/%[0-9A-Fa-f]{2}/.test(subPath)) {
      try {
        decoded = decodeURIComponent(subPath);
      } catch {
        decoded = subPath;
      }
    }
    return `/api/images?path=${encodeURIComponent(decoded)}`;
  }

  let normalizedPath = trimmed;
  if (/%[0-9A-Fa-f]{2}/.test(trimmed)) {
    try {
      normalizedPath = decodeURIComponent(trimmed);
    } catch {
      normalizedPath = trimmed;
    }
  }

  return `/api/images?path=${encodeURIComponent(normalizedPath)}`;
}

function pickLastMediaItem(raw?: unknown): string {
  if (!raw) return "";
  if (Array.isArray(raw)) {
    const items = raw.map((item) => String(item).trim()).filter(Boolean);
    return items[items.length - 1] || "";
  }
  const str = String(raw).trim();
  if (!str) return "";
  const parts = str
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return parts[parts.length - 1] || "";
}

function matchProductById(item: any, targetId: string): boolean {
  if (!item || typeof item !== "object") return false;
  const candidateIds = [
    item.productId,
    item.ProductID,
    item.productID,
    item.ProductId,
    item.id,
    item.ID,
  ].filter((v) => v !== undefined && v !== null);

  return candidateIds.some((v) => String(v).trim() === String(targetId).trim());
}

function findMatchedRecord(data: any, targetId: string): any | null {
  if (!data) return null;

  const listContainers = [
    data.DsProcessing,
    data.dsProcessing,
    data.Processing,
    data.casting,
    data.sanding,
    data.settingGem,
    data.settingGems,
    data.polishing,
    data.plating,
    data.products,
    data.data,
    data.items,
    data.list,
    Array.isArray(data) ? data : null,
  ].filter(Boolean);

  for (const container of listContainers) {
    if (Array.isArray(container)) {
      const found = container.find((row) => matchProductById(row, targetId));
      if (found) return found;
    }
  }

  const singleObjects = [
    data.product,
    data.statusData,
    data.record,
    data.result,
    typeof data === "object" && !Array.isArray(data) ? data : null,
  ].filter(Boolean);

  for (const obj of singleObjects) {
    if (matchProductById(obj, targetId)) return obj;
  }

  return null;
}

function collectRecords(data: any, targetId?: string): any[] {
  if (!data) return [];

  if (targetId) {
    const matched = findMatchedRecord(data, targetId);
    if (matched) return [matched];
  }

  const buckets = [
    data.DsProcessing,
    data.dsProcessing,
    data.Processing,
    data.product,
    data.products,
    data.data,
    data.casting,
    data.sanding,
    data.polishing,
    data.settingGem,
    data.settingGems,
    data.plating,
    data.record,
    data.result,
    data,
  ].filter(Boolean);

  const records: any[] = [];
  for (const b of buckets) {
    if (Array.isArray(b)) {
      for (let i = b.length - 1; i >= 0; i--) {
        if (b[i] && typeof b[i] === "object") {
          records.push(b[i]);
        }
      }
    } else if (typeof b === "object") {
      records.push(b);
    }
  }

  return records;
}

function parseStatusNumber(raw: unknown): number | null {
  if (raw === undefined || raw === null || raw === "") return null;
  if (typeof raw === "number" && !Number.isNaN(raw)) return raw;
  const str = String(raw).trim();
  const match = str.match(/\d+/);
  if (!match) return null;
  const parsed = Number(match[0]);
  return Number.isNaN(parsed) ? null : parsed;
}

function extractDsProcessMedia(
  data: any,
  targetId: string,
): {
  renderImg: string;
  gemPositionImg: string;
  processImage: string;
} {
  const records = collectRecords(data, targetId);
  let renderImg = "";
  let gemPositionImg = "";
  let processImage = "";

  for (const item of records) {
    if (!item || typeof item !== "object") continue;

    if (!renderImg) {
      renderImg = pickLastMediaItem(item.renderIMG);
    }

    if (!gemPositionImg) {
      gemPositionImg = pickLastMediaItem(item.gemPosition ?? item.GemPosition);
    }

    if (!processImage) {
      processImage = pickLastMediaItem(item.processImage ?? item.ProcessImage);
    }
  }

  return { renderImg, gemPositionImg, processImage };
}

function extractProductStatusAndMedia(
  data: any,
  targetId: string,
): {
  productStatus: number | null;
  designImg: string;
  stoneDiagramImg: string;
} {
  const records = collectRecords(data, targetId);
  const directCandidates = [...records];
  if (data && typeof data === "object" && !Array.isArray(data)) {
    directCandidates.push(data);
  }

  let productStatus: number | null = null;
  let designImg = "";
  let stoneDiagramImg = "";

  for (const item of directCandidates) {
    if (!item || typeof item !== "object") continue;

    if (productStatus === null) {
      const rawStatus =
        item.productStatus ??
        item.ProductStatus ??
        item.status ??
        item.Status ??
        item.currentStatus;
      productStatus = parseStatusNumber(rawStatus);
    }

    if (!designImg) {
      const picked = pickLastMediaItem(
        item.designImg ?? item.renderImg ?? item.RenderIMG,
      );
      if (picked) designImg = picked;
    }

    if (!stoneDiagramImg) {
      const picked = pickLastMediaItem(item.gemPosition ?? item.GemPosition);
      if (picked) stoneDiagramImg = picked;
    }
  }

  return { productStatus, designImg, stoneDiagramImg };
}

function extractImageFromStageData(
  data: any,
  preferredFields: string[],
  targetId?: string,
): string {
  const records = collectRecords(data, targetId);

  for (const item of records) {
    for (const field of preferredFields) {
      if (field in item) {
        const picked = pickLastMediaItem(item[field]);
        if (picked) return picked;
      }
    }
  }

  return "";
}

async function fetchJsonQuietly(
  url: string,
  signal: AbortSignal,
): Promise<any | null> {
  try {
    const res = await fetch(url, { signal });
    if (!res.ok) return null;
    return await res.json();
  } catch (err: any) {
    if (err?.name === "AbortError") throw err;
    return null;
  }
}

// Ô ảnh kính: tự xử lý ảnh lỗi và trạng thái trống
function GlassImageSlot({
  src,
  alt,
  fit = "contain",
  loading = false,
  loadingText = "Loading...",
  emptyText,
  className = "",
}: {
  src: string;
  alt: string;
  fit?: "contain" | "cover";
  loading?: boolean;
  loadingText?: string;
  emptyText: string;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  useEffect(() => setBroken(false), [src]);

  return (
    <div
      className={cx(
        "relative flex w-full items-center justify-center overflow-hidden rounded-2xl border border-white/70 bg-white/45 p-1.5",
        "shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_rgba(120,80,0,0.06)]",
        className,
      )}
    >
      {loading ? (
        <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-700">
          <GlassSpinner />
          {loadingText}
        </span>
      ) : src && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt={alt}
          loading="lazy"
          onError={() => setBroken(true)}
          className={cx(
            "h-full w-full rounded-xl",
            fit === "cover" ? "object-cover" : "object-contain",
          )}
        />
      ) : (
        <span className="flex flex-col items-center gap-1.5 text-center text-xs font-semibold text-amber-700/50">
          <ImageOff size={22} strokeWidth={1.5} />
          {broken ? "Image failed to load" : emptyText}
        </span>
      )}
    </div>
  );
}

export default function PictureFrame({
  designImg = "",
  statusImg = "",
  stoneDiagramImg = "",
  productEndpoint = "",
  productStatusEndpoint = "/api/product/status",
  productGetAllEndpoint = "/api/product/getAll",
  dsProcessEndpoint = "/api/DsProcess",
}: PictureFrameProps) {
  const searchParams = useSearchParams();
  const productId =
    searchParams.get("productId") || searchParams.get("productID") || "";

  const [fetchedStatusImg, setFetchedStatusImg] = useState<string>("");
  const [fetchedDesignImg, setFetchedDesignImg] = useState<string>("");
  const [fetchedStoneImg, setFetchedStoneImg] = useState<string>("");
  const [isLoadingStatus, setIsLoadingStatus] = useState<boolean>(false);

  useEffect(() => {
    const trimmedId = productId.trim();
    if (!trimmedId) {
      setFetchedStatusImg("");
      setFetchedDesignImg("");
      setFetchedStoneImg("");
      return;
    }

    let isCancelled = false;
    const controller = new AbortController();

    async function resolveByProductIdAndStatus() {
      setIsLoadingStatus(true);
      try {
        const effectiveStatusEndpoint = (
          productStatusEndpoint ||
          productEndpoint ||
          "/api/product/status"
        ).trim();
        const effectiveGetAllEndpoint = (
          productGetAllEndpoint || "/api/product/getAll"
        ).trim();
        const effectiveDsProcessEndpoint = (
          dsProcessEndpoint || "/api/DsProcess"
        ).trim();

        const [statusJson, dsProcessJson] = await Promise.all([
          fetchJsonQuietly(
            `${effectiveStatusEndpoint}${effectiveStatusEndpoint.includes("?") ? "&" : "?"}productId=${encodeURIComponent(trimmedId)}`,
            controller.signal,
          ),
          fetchJsonQuietly(
            `${effectiveDsProcessEndpoint}${effectiveDsProcessEndpoint.includes("?") ? "&" : "?"}productID=${encodeURIComponent(trimmedId)}`,
            controller.signal,
          ),
        ]);
        if (isCancelled) return;

        const dsMedia = extractDsProcessMedia(dsProcessJson, trimmedId);

        let {
          productStatus,
          designImg: prodDesign,
          stoneDiagramImg: prodStone,
        } = extractProductStatusAndMedia(statusJson, trimmedId);

        let allProductsJson: any = null;

        if (
          productStatus === null ||
          (!dsMedia.renderImg && !prodDesign) ||
          (!dsMedia.gemPositionImg && !prodStone)
        ) {
          allProductsJson = await fetchJsonQuietly(
            effectiveGetAllEndpoint,
            controller.signal,
          );
          if (isCancelled) return;

          const fromAll = extractProductStatusAndMedia(
            allProductsJson,
            trimmedId,
          );
          if (productStatus === null) productStatus = fromAll.productStatus;
          if (!prodDesign) prodDesign = fromAll.designImg;
          if (!prodStone) prodStone = fromAll.stoneDiagramImg;
        }

        setFetchedDesignImg(dsMedia.renderImg || prodDesign || "");
        setFetchedStoneImg(dsMedia.gemPositionImg || prodStone || "");

        if (
          productStatus !== null &&
          STATUS_TO_STAGE_CONFIG[productStatus] !== undefined
        ) {
          const stageCfg = STATUS_TO_STAGE_CONFIG[productStatus];
          let resolvedImg = "";

          if (
            productStatus <= 4 &&
            stageCfg.endpoint === effectiveDsProcessEndpoint
          ) {
            resolvedImg = dsMedia.processImage;
          } else {
            const primaryJson =
              stageCfg.endpoint === effectiveGetAllEndpoint
                ? allProductsJson ||
                  (await fetchJsonQuietly(stageCfg.endpoint, controller.signal))
                : stageCfg.endpoint === effectiveDsProcessEndpoint
                  ? dsProcessJson
                  : await fetchJsonQuietly(
                      `${stageCfg.endpoint}${stageCfg.endpoint.includes("?") ? "&" : "?"}productId=${encodeURIComponent(trimmedId)}`,
                      controller.signal,
                    );
            if (isCancelled) return;

            resolvedImg = extractImageFromStageData(
              primaryJson,
              stageCfg.imageFields,
              trimmedId,
            );
          }

          if (!resolvedImg && stageCfg.fallbackStages?.length) {
            for (const fbStage of stageCfg.fallbackStages) {
              if (isCancelled) return;
              const fbJson = await fetchJsonQuietly(
                `${fbStage.endpoint}${fbStage.endpoint.includes("?") ? "&" : "?"}productId=${encodeURIComponent(trimmedId)}`,
                controller.signal,
              );
              if (isCancelled) return;

              const fbImg = extractImageFromStageData(
                fbJson,
                fbStage.imageFields,
                trimmedId,
              );
              if (fbImg) {
                resolvedImg = fbImg;
                break;
              }
            }
          }

          setFetchedStatusImg(resolvedImg);
        } else {
          setFetchedStatusImg("");
        }
      } catch (err: any) {
        if (err?.name === "AbortError" || isCancelled) return;
        console.warn("PictureFrame flow error:", err);
      } finally {
        if (!isCancelled) {
          setIsLoadingStatus(false);
        }
      }
    }

    resolveByProductIdAndStatus();

    return () => {
      isCancelled = true;
      controller.abort();
    };
  }, [
    productId,
    productStatusEndpoint,
    productGetAllEndpoint,
    productEndpoint,
    dsProcessEndpoint,
  ]);

  const resolvedDesignSrc = buildMediaImageUrl(designImg || fetchedDesignImg);
  const resolvedStatusSrc = buildMediaImageUrl(statusImg || fetchedStatusImg);
  const resolvedStoneSrc = buildMediaImageUrl(
    stoneDiagramImg || fetchedStoneImg,
  );

  return (
    <GlassPanel
      loading={isLoadingStatus}
      className="space-y-4"
      panelClassName="mx-auto mt-6 w-full"
    >
      {/* Khối 2 ảnh thiết kế & trạng thái */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <GlassSectionTitle>Design Image</GlassSectionTitle>
          <GlassImageSlot
            src={resolvedDesignSrc}
            alt="Design Image"
            fit="cover"
            emptyText="No design image available"
            className="aspect-square"
          />
        </div>

        <div>
          <GlassSectionTitle loading={isLoadingStatus}>
            Status Image
          </GlassSectionTitle>
          <GlassImageSlot
            src={resolvedStatusSrc}
            alt={`Status Image ${productId || ""}`}
            loading={isLoadingStatus}
            loadingText="Loading status image..."
            emptyText={
              productId
                ? "No status image available"
                : "Select a product from Order List"
            }
            className="aspect-square"
          />
        </div>
      </div>

      {/* Sơ đồ vị trí các loại đá */}
      <div>
        <GlassSectionTitle>Gem Position Diagram</GlassSectionTitle>
        <GlassImageSlot
          src={resolvedStoneSrc}
          alt="Gem Position Diagram"
          emptyText="No gem position diagram available"
          className="h-80 sm:h-125"
        />
      </div>
    </GlassPanel>
  );
}
