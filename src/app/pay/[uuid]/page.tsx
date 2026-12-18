import { createHmac, timingSafeEqual } from "crypto";
import { notFound } from "next/navigation";

const SIG_LENGTH = 8;

function signPaymentId(paymentId: string): string {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret) {
    throw new Error("WEBHOOK_SECRET is not configured");
  }
  return createHmac("sha256", secret)
    .update(paymentId)
    .digest("hex")
    .slice(0, SIG_LENGTH);
}

function isValidSignature(paymentId: string, sig: string | undefined): boolean {
  if (!sig || sig.length !== SIG_LENGTH) {
    return false;
  }
  const expected = signPaymentId(paymentId);
  const provided = Buffer.from(sig);
  const expectedBuf = Buffer.from(expected);
  if (provided.length !== expectedBuf.length) {
    return false;
  }
  return timingSafeEqual(provided, expectedBuf);
}

export default async function PayPage({
  params,
  searchParams,
}: {
  params: { uuid: string };
  searchParams: { sig?: string };
}) {
  const { uuid } = params;
  const { sig } = searchParams;

  if (!isValidSignature(uuid, sig)) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="text-2xl font-semibold">Payment</h1>
      <p className="mt-2 text-sm text-gray-600">
        Payment ID: <span className="font-mono">{uuid}</span>
      </p>
    </main>
  );
}
