
import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL =
  process.env.BACKEND_URL || 'http://localhost:5000';

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get('examai-token')?.value;

    if (!token) {
      return NextResponse.json(
        { message: 'Unauthorized. Please log in again.' },
        { status: 401 },
      );
    }

    const body = await request.text();

    const response = await fetch(`${BACKEND_URL}/attempts/start`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body,
      cache: 'no-store',
    });

    const responseText = await response.text();

    let data: unknown;
    try {
      data = responseText ? JSON.parse(responseText) : {};
    } catch {
      data = { message: responseText || 'Request failed' };
    }

    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json(
      { message: 'Unable to connect to examination server' },
      { status: 502 },
    );
  }
}
