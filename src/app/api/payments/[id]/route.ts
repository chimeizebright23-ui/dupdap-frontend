import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET ?? '';

function generatePaymentSignature(paymentId: string): string {
  return crypto
    .createHmac('sha256', WEBHOOK_SECRET)
    .update(paymentId)
    .digest('hex')
    .slice(0, 8);
}

function isValidSignature(paymentId: string, sig: string | null): boolean {
  if (!sig || !WEBHOOK_SECRET) return false;
  const expected = generatePaymentSignature(paymentId);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const paymentId = params.id;
  const sig = request.nextUrl.searchParams.get('sig');

  if (!isValidSignature(paymentId, sig)) {
    return NextResponse.json(
      { error: 'Invalid or missing payment signature' },
      { status: 403 }
    );
  }

  // Existing payment lookup logic would continue here.
  return NextResponse.json({ id: paymentId });
}
