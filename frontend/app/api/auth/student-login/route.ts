
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.email || !body.password) {
      return NextResponse.json(
        { message: "Email and password are required." },
        { status: 400 }
      );
    }

    const backendUrl = process.env.BACKEND_URL;

    if (!backendUrl) {
      return NextResponse.json(
        { message: "BACKEND_URL is not configured." },
        { status: 500 }
      );
    }

    const backendResponse = await fetch(
      `${backendUrl}/auth/login`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: body.email,
          password: body.password,
        }),
        cache: "no-store",
      }
    );

    const data = await backendResponse.json();

    if (!backendResponse.ok) {
      return NextResponse.json(data, {
        status: backendResponse.status,
      });
    }

    if (data.user?.role !== "student") {
      return NextResponse.json(
        { message: "Please use a student account to sign in." },
        { status: 403 }
      );
    }

    const response = NextResponse.json({
      message: data.message,
      user: data.user,
    });

    response.cookies.set("examai-token", data.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (error) {
    console.error("Student login error:", error);

    return NextResponse.json(
      { message: "Unable to connect to login service." },
      { status: 500 }
    );
  }
}
