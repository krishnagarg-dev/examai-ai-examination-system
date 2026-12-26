
import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL =
  process.env.BACKEND_URL || 'http://localhost:5000';

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function proxyRequest(
  request: NextRequest,
  context: RouteContext,
  method: 'GET' | 'PATCH' | 'DELETE',
) {
  try {
    const { id } = await context.params;
    const token = request.cookies.get('examai-token')?.value;

    if (!token) {
      return NextResponse.json(
        { message: 'Unauthorized. Please log in again.' },
        { status: 401 },
      );
    }

    const headers: HeadersInit = {
      Authorization: `Bearer ${token}`,
    };

    let body: string | undefined;

    if (method === 'PATCH') {
      headers['Content-Type'] = 'application/json';
      body = await request.text();
    }

    const response = await fetch(
      `${BACKEND_URL}/exams/${encodeURIComponent(id)}`,
      {
        method,
        headers,
        body,
        cache: 'no-store',
      },
    );

    const responseText = await response.text();

    let data: unknown;

    try {
      data = responseText ? JSON.parse(responseText) : {};
    } catch {
      data = { message: responseText || 'Request failed' };
    }

    return NextResponse.json(data, {
      status: response.status,
    });
  } catch {
    return NextResponse.json(
      { message: 'Unable to connect to examination server' },
      { status: 502 },
    );
  }
}

export async function GET(
  request: NextRequest,
  context: RouteContext,
) {
  return proxyRequest(request, context, 'GET');
}

export async function PATCH(
  request: NextRequest,
  context: RouteContext,
) {
  return proxyRequest(request, context, 'PATCH');
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext,
) {
  return proxyRequest(request, context, 'DELETE');
}
