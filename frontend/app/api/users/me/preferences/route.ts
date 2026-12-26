import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

const BACKEND_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function proxyRequest(
  request: NextRequest,
  method: "GET" | "PATCH",
) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("examai-token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 },
      );
    }

    const response = await fetch(
      `${BACKEND_URL}/users/me/preferences`,
      {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          ...(method === "PATCH"
            ? { "Content-Type": "application/json" }
            : {}),
        },
        ...(method === "PATCH"
          ? { body: await request.text() }
          : {}),
        cache: "no-store",
      },
    );

    const data = await response.json().catch(() => ({
      message: "Invalid backend response",
    }));

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Preferences API proxy error:", error);

    return NextResponse.json(
      { message: "Unable to connect to the backend" },
      { status: 500 },
    );
  }
}

export async function GET(request: NextRequest) {
  return proxyRequest(request, "GET");
}

export async function PATCH(request: NextRequest) {
  return proxyRequest(request, "PATCH");
}