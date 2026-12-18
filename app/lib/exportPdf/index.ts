// Vẽ phiếu sản phẩm lên canvas rồi lưu thành PDF A4 có màu (không qua hộp thoại in)
import type { GemItem } from "@/types";

type PdfData = {
  fileName: string;
  productName: string;
  materialType: string;
  materialWeight: string;
  gems: GemItem[];
  labor: string;
  sale: string;
  amount: string;
  cadImage: string | null;
  renderImage: string | null;
};

const PAGE_W = 794; // A4 ở 96dpi
const PAGE_H = 1123;
const PAD = 28;
const ROW = 36;
const WIDTH = PAGE_W - PAD * 2;

const COLOR = {
  soft: "#fffbeb",
  head: "#fde68a",
  border: "#fcd34d",
  label: "#92400e",
  text: "#451a03",
};

const loadImage = (src: string | null) =>
  new Promise<HTMLImageElement | null>((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

export async function drawProductSheet(data: PdfData) {
  const [cad, render] = await Promise.all([
    loadImage(data.cadImage),
    loadImage(data.renderImage),
  ]);

  // Danh sách đá dài thì trang cao thêm, khi lưu PDF sẽ thu nhỏ cho vừa 1 trang
  const gemRows = Math.max(data.gems.length, 1);
  const imagesTop = 404 + ROW * gemRows;
  const height = Math.max(PAGE_H, imagesTop + 300 + PAD);

  const canvas = document.createElement("canvas");
  canvas.width = PAGE_W * 2; // x2 cho nét
  canvas.height = height * 2;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(2, 2);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, PAGE_W, height);

  const box = (x: number, y: number, w: number, h: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = COLOR.border;
    ctx.strokeRect(x, y, w, h);
  };

  const text = (
    value: unknown,
    x: number,
    y: number,
    {
      size = 13,
      bold = false,
      color = COLOR.text,
      align = "left" as CanvasTextAlign,
      maxWidth = WIDTH,
    } = {},
  ) => {
    ctx.font = `${bold ? "bold " : ""}${size}px Arial, sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(String(value ?? ""), x, y, maxWidth);
  };

  let y = PAD;

  // Tên sản phẩm
  text("PROD. NAME", PAD, y + 19, { size: 12, bold: true });
  box(PAD + 110, y, WIDTH - 110, 38, COLOR.soft);
  text(data.productName, PAD + 122, y + 19, {
    size: 15,
    bold: true,
    maxWidth: WIDTH - 134,
  });
  y += 56;

  // Bảng Material / Gemstone
  const table = (title: string, unit: string, rows: unknown[][]) => {
    const h = 54 + ROW * rows.length;
    box(PAD, y, WIDTH, h, "#ffffff");
    ctx.fillStyle = COLOR.head;
    ctx.fillRect(PAD, y, WIDTH, 30);
    ctx.fillStyle = COLOR.soft;
    ctx.fillRect(PAD, y + 30, WIDTH, 24);

    const right = PAD + WIDTH - 12;
    const small = { size: 11, bold: true, color: COLOR.label };
    text(title, PAD + 12, y + 15, { size: 12, bold: true });
    text("TYPE", PAD + 12, y + 42, small);
    text(`WEIGHT (${unit})`, right, y + 42, { ...small, align: "right" });

    rows.forEach(([type, weight], i) => {
      const middle = y + 54 + ROW * i + ROW / 2;
      text(type, PAD + 12, middle, { maxWidth: WIDTH / 2 });
      text(weight, right, middle, { align: "right", maxWidth: WIDTH / 3 });
    });

    ctx.strokeStyle = COLOR.border;
    ctx.strokeRect(PAD, y, WIDTH, h);
    y += h + 16;
  };

  table("MATERIAL", "GR", [[data.materialType, data.materialWeight]]);
  table(
    "GEMSTONE",
    "CT",
    data.gems.length
      ? data.gems.map((g) => [g.gemType, g.weight])
      : [["No gemstone data", ""]],
  );

  // Labor / Sale / Amount
  [
    ["LABOR", data.labor],
    ["SALE", data.sale],
    ["AMOUNT", data.amount],
  ].forEach(([label, value]) => {
    box(PAD, y, WIDTH, ROW, label === "AMOUNT" ? COLOR.head : COLOR.soft);
    text(label, PAD + 12, y + ROW / 2, { size: 12, bold: true });
    text(value, PAD + 110, y + ROW / 2, { maxWidth: WIDTH - 130 });
    y += ROW + 8;
  });
  y += 12;

  // 2 ảnh nằm cạnh nhau, giữ đúng tỉ lệ
  const gap = 14;
  const boxW = (WIDTH - gap) / 2;
  const boxH = Math.min(460, height - y - PAD);

  [
    { img: cad, label: "CAD IMAGE" },
    { img: render, label: "RENDER IMAGE" },
  ].forEach(({ img, label }, i) => {
    const x = PAD + i * (boxW + gap);
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2;
    box(x, y, boxW, boxH, "#ffffff");
    ctx.setLineDash([]);
    ctx.lineWidth = 1;

    if (!img) {
      text(label, x + boxW / 2, y + boxH / 2, { bold: true, align: "center" });
      return;
    }
    const scale = Math.min(
      (boxW - 12) / img.naturalWidth,
      (boxH - 12) / img.naturalHeight,
    );
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    ctx.drawImage(img, x + (boxW - w) / 2, y + (boxH - h) / 2, w, h);
  });

  return canvas;
}

export async function downloadProductPdf(data: PdfData) {
  const canvas = await drawProductSheet(data);
  // Import khi bấm nút để jspdf không chạy lúc render phía server
  const { jsPDF } = await import("jspdf");

  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const height = canvas.height / 2;
  const scale = Math.min(210 / PAGE_W, 297 / height);
  const w = PAGE_W * scale;

  pdf.addImage(
    canvas.toDataURL("image/jpeg", 0.95),
    "JPEG",
    (210 - w) / 2,
    0,
    w,
    height * scale,
  );
  pdf.save(`${data.fileName.replace(/[\\/:*?"<>|]/g, "-")}.pdf`);
}
