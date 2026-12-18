import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { dbInsert } from "@/service/baseService";

const MAX_ROWS = 100;
const CLEANUP_EVERY_MS = 60 * 60 * 1000; // dọn log cũ tối đa 1 lần/giờ
let lastCleanupAt = 0;

// 1. GET: trả về log mới nhất.
//    - Không có ?since  => log trong 7 ngày gần nhất (lần tải đầu)
//    - Có ?since=<ISO>  => chỉ log từ mốc đó trở đi (polling)
export async function GET(req: Request) {
  try {
    const pool = await connectDB();

    // Dọn log cũ hơn 7 ngày: không cần chạy mỗi 10 giây
    const now = Date.now();
    if (now - lastCleanupAt > CLEANUP_EVERY_MS) {
      lastCleanupAt = now;
      await pool.execute(`
        DELETE FROM \`WorkflowLogs\`
        WHERE \`CreatedAt\` < NOW() - INTERVAL 7 DAY
      `);
    }

    const sinceParam = new URL(req.url).searchParams.get("since");
    const sinceDate = sinceParam ? new Date(sinceParam) : null;
    const hasSince = !!sinceDate && !Number.isNaN(sinceDate.getTime());

    // Dùng >= (không phải >) để không sót log trùng cùng giây với mốc;
    // client đã khử trùng theo LogID nên không bị lặp.
    const sql = hasSince
      ? `SELECT \`LogID\`, \`ProductID\`, \`ProductName\`, \`StatusText\`, \`CreatedAt\`
         FROM \`WorkflowLogs\`
         WHERE \`CreatedAt\` >= ?
         ORDER BY \`CreatedAt\` DESC, \`LogID\` DESC
         LIMIT ${MAX_ROWS}`
      : `SELECT \`LogID\`, \`ProductID\`, \`ProductName\`, \`StatusText\`, \`CreatedAt\`
         FROM \`WorkflowLogs\`
         WHERE \`CreatedAt\` >= NOW() - INTERVAL 7 DAY
         ORDER BY \`CreatedAt\` DESC, \`LogID\` DESC
         LIMIT ${MAX_ROWS}`;

    const [logs] = await pool.execute(sql, hasSince ? [sinceDate] : []);

    return NextResponse.json(
      { success: true, data: logs },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error: any) {
    console.error("Error fetching workflow logs:", error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 },
    );
  }
}

// 2. POST: giữ nguyên
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { productId, timestamp } = body;

    if (!productId) {
      return NextResponse.json(
        { success: false, message: "Thiếu productId!" },
        { status: 400 },
      );
    }

    const pool = await connectDB();

    const [rows]: any = await pool.execute(
      `
        SELECT \`ProductID\`, \`ProductName\`, \`ProductStatus\`
        FROM \`Products\`
        WHERE \`ProductID\` = ?
      `,
      [productId],
    );

    if (rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Không tìm thấy sản phẩm!" },
        { status: 404 },
      );
    }

    const { ProductID, ProductName, ProductStatus } = rows[0];

    const statusText =
      ProductStatus !== null && ProductStatus !== undefined
        ? String(ProductStatus).trim()
        : "In Progress";

    const logTime = timestamp ? new Date(timestamp) : new Date();

    await dbInsert("WorkflowLogs", {
      ProductID: ProductID,
      ProductName: ProductName,
      StatusText: statusText,
      CreatedAt: logTime,
    });

    return NextResponse.json({
      success: true,
      message: "Đã ghi nhận log real-time thành công!",
    });
  } catch (error: any) {
    console.error("Error saving workflow log:", error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 },
    );
  }
}