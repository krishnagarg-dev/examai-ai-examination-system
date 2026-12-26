
import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get("examai-token")?.value;

    if (!token) {
      return NextResponse.json(
        { message: "Not authenticated. Please log in again." },
        { status: 401 }
      );
    }

    const body = await request.json();

    if (!body.examId || !body.frameData) {
      return NextResponse.json(
        { message: "examId and frameData are required." },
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
      `${backendUrl}/face-identity/verify`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          examId: body.examId,
          frameData: body.frameData,
        }),
        cache: "no-store",
      }
    );

    const responseText = await backendResponse.text();

    let data;
    try {
      data = JSON.parse(responseText);
    } catch {
      console.error("Backend returned non-JSON response:", responseText);
      return NextResponse.json(
        { message: "Backend returned an invalid response." },
        { status: 502 }
      );
    }

    return NextResponse.json(data, {
      status: backendResponse.status,
    });
  } catch (error) {
    console.error("Face verification proxy error:", error);

    return NextResponse.json(
      { message: "Unable to connect to face verification service." },
      { status: 500 }
    );
  }
}
