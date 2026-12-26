
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("examai-token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Teacher login token missing" },
        { status: 401 },
      );
    }

    const backendResponse = await fetch(
      `${process.env.BACKEND_URL || "http://localhost:5000"}/auth/me`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        cache: "no-store",
      },
    );

    const data = await backendResponse.json();

    return NextResponse.json(data, {
      status: backendResponse.status,
    });
  } catch (error) {
    console.error("Teacher authentication proxy error:", error);

    return NextResponse.json(
      { message: "Authentication backend unavailable" },
      { status: 502 },
    );
  }
}
