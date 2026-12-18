import { createHmac, timingSafeEqual } from "crypto";

const SIGNATURE_LENGTH = 8;

function getWebhookSecret(): string {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret) {
    throw new Error("WEBHOOK_SECRET is not configured");
  }
  return secret;
}

/**
 * Generate a short HMAC token for a payment link.
 * Token = HMAC(WEBHOOK_SECRET, paymentId) truncated to 8 chars.
 */
export function generatePaymentSignature(paymentId: string): string {
  return createHmac("sha256", getWebhookSecret())
    .update(paymentId)
    .digest("hex")
    .slice(0, SIGNATURE_LENGTH);
}

/**
 * Validate a payment link signature in constant time.
 */
export function validatePaymentSignature(
  paymentId: string,
  signature: string | null | undefined
): boolean {
  if (!signature || signature.length !== SIGNATURE_LENGTH) {
    return false;
  }

  const expected = generatePaymentSignature(paymentId);
  const expectedBuf = Buffer.from(expected, "utf8");
  const providedBuf = Buffer.from(signature, "utf8");

  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return timingSafeEqual(expectedBuf, providedBuf);
}

/**
 * Build a signed payment link URL: /pay/{uuid}?sig={token}
 */
export function buildPaymentLink(paymentId: string): string {
  const sig = generatePaymentSignature(paymentId);
  return `/pay/${paymentId}?sig=${sig}`;
}
