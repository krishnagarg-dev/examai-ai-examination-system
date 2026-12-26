
import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL =
  process.env.BACKEND_URL || 'http://localhost:5000';

function getAuthHeaders(request: NextRequest) {
  const token = request.cookies.get('examai-token')?.value;

  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function forwardResponse(response: Response) {
  const data = await response.json().catch(() => ({
    message: 'Invalid backend response',
  }));

  return NextResponse.json(data, {
    status: response.status,
  });
}

export async function GET(request: NextRequest) {
  try {
    const response = await fetch(`${BACKEND_URL}/questions`, {
      headers: getAuthHeaders(request),
      cache: 'no-store',
    });

    return forwardResponse(response);
  } catch (error) {
    console.error('GET questions error:', error);

    return NextResponse.json(
      { message: 'Unable to connect to backend server' },
      { status: 503 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const response = await fetch(`${BACKEND_URL}/questions`, {
      method: 'POST',
      headers: getAuthHeaders(request),
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    return forwardResponse(response);
  } catch (error) {
    console.error('POST questions error:', error);

    return NextResponse.json(
      { message: 'Unable to connect to backend server' },
      { status: 503 },
    );
  }
}

// Seed 10 dummy questions into MongoDB for the logged-in teacher.
export async function PUT(request: NextRequest) {
  try {
    const response = await fetch(
      `${BACKEND_URL}/questions/seed-dummy`,
      {
        method: 'POST',
        headers: getAuthHeaders(request),
        cache: 'no-store',
      },
    );

    return forwardResponse(response);
  } catch (error) {
    console.error('Seed questions error:', error);

    return NextResponse.json(
      { message: 'Unable to seed questions' },
      { status: 503 },
    );
  }
}
