
import { NextRequest, NextResponse } from "next/server";

const BACKEND_URL =
  process.env.BACKEND_URL || "http://localhost:5000";

const COOKIE_NAME = "examai-token";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get(COOKIE_NAME)?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 },
      );
    }

    const response = await fetch(`${BACKEND_URL}/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
    });

    const data = await response.json();

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch (error) {
    console.error("Student profile GET error:", error);

    return NextResponse.json(
      { message: "Failed to fetch student profile" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const token = request.cookies.get(COOKIE_NAME)?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 },
      );
    }

    const body = await request.json();

    const response = await fetch(`${BACKEND_URL}/auth/me`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const data = await response.json();

    if (!response.ok) {
      return NextResponse.json(data, {
        status: response.status,
      });
    }

    const { token: newToken, ...safeData } = data;

    if (!newToken) {
      return NextResponse.json(
        { message: "Profile updated but token was not returned" },
        { status: 502 },
      );
    }

    const result = NextResponse.json(safeData);

    result.cookies.set(COOKIE_NAME, newToken, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60,
    });

    return result;
  } catch (error) {
    console.error("Student profile PATCH error:", error);

    return NextResponse.json(
      { message: "Failed to update student profile" },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  const response = NextResponse.json({
    message: "Logged out successfully",
  });

  response.cookies.set(COOKIE_NAME, "", {
    ...cookieOptions,
    maxAge: 0,
  });

  return response;
}
