
import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://localhost:5000";

export async function GET() {
  try {
    const cookieStore = await cookies();
    const authToken = cookieStore.get("examai-token")?.value;

    if (!authToken) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 },
      );
    }

    const response = await fetch(
      `${BACKEND_URL}/dashboard/overview`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
        cache: "no-store",
      },
    );

    const text = await response.text();

    let data = {};

    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { message: text };
    }

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("GET /api/dashboard/overview error:", error);

    return NextResponse.json(
      { message: "Failed to fetch dashboard overview" },
      { status: 500 },
    );
  }
}
