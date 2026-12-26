import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://localhost:5000";

async function getAuthToken() {
  const cookieStore = await cookies();
  return cookieStore.get("examai-token")?.value;
}

async function readResponse(response: Response) {
  const text = await response.text();

  if (!text) return {};

  try {
    return JSON.parse(text);
  } catch {
    return { message: text };
  }
}

export async function GET() {
  try {
    const authToken = await getAuthToken();

    if (!authToken) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 },
      );
    }

    const response = await fetch(
      `${BACKEND_URL}/users/admin/students`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${authToken}`,
        },
        cache: "no-store",
      },
    );

    const data = await readResponse(response);

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("GET /api/users/admin/students error:", error);

    return NextResponse.json(
      { message: "Failed to fetch students" },
      { status: 500 },
    );
  }
}
