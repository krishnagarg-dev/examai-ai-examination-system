
import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:5000';

type Context = {
  params: Promise<{ id: string }>;
};

function headers(request: NextRequest) {
  const token = request.cookies.get('examai-token')?.value;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function forward(response: Response) {
  const data = await response.json().catch(() => ({}));
  return NextResponse.json(data, { status: response.status });
}

export async function PATCH(request: NextRequest, context: Context) {
  try {
    const { id } = await context.params;
    const body = await request.json();

    const response = await fetch(`${BACKEND_URL}/questions/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      headers: headers(request),
      body: JSON.stringify(body),
      cache: 'no-store',
    });

    return forward(response);
  } catch {
    return NextResponse.json(
      { message: 'Unable to connect to backend server' },
      { status: 503 },
    );
  }
}

export async function DELETE(request: NextRequest, context: Context) {
  try {
    const { id } = await context.params;

    const response = await fetch(`${BACKEND_URL}/questions/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: headers(request),
      cache: 'no-store',
    });

    return forward(response);
  } catch {
    return NextResponse.json(
      { message: 'Unable to connect to backend server' },
      { status: 503 },
    );
  }
}