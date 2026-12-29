import { NextResponse } from 'next/server';

export async function GET(
  _request: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const backend = process.env.BACKEND_INTERNAL_URL || process.env.NEXT_PUBLIC_BACKEND_URL;
  if (!backend) {
    return new NextResponse('Not found', { status: 404 });
  }
  const response = await fetch(`${backend}/public/s/${encodeURIComponent(code)}`, {
    redirect: 'manual',
  });
  const location = response.headers.get('location');
  if (!location) {
    return new NextResponse('Not found', { status: 404 });
  }
  return NextResponse.redirect(location);
}
