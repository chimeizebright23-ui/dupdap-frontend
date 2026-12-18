import crypto from "crypto";

const SIG_LENGTH = 8;

function getWebhookSecret(): string {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret) {
    throw new Error("WEBHOOK_SECRET is not configured");
  }
  return secret;
}

/**
 * Generate a short HMAC signature for a payment id.
 * Token = HMAC(WEBHOOK_SECRET, paymentId) truncated to 8 chars.
 */
export function generatePaymentSignature(paymentId: string): string {
  return crypto
    .createHmac("sha256", getWebhookSecret())
    .update(paymentId)
    .digest("hex")
    .slice(0, SIG_LENGTH);
}

/**
 * Validate a provided signature against the expected HMAC for a payment id.
 * Uses a constant-time comparison to avoid timing leaks.
 */
export function validatePaymentSignature(
  paymentId: string,
  sig: string | null | undefined
): boolean {
  if (!sig || typeof sig !== "string") {
    return false;
  }
  const expected = generatePaymentSignature(paymentId);
  if (sig.length !== expected.length) {
    return false;
  }
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
}

/**
 * Build a signed payment link URL: /pay/{uuid}?sig={token}
 */
export function buildPaymentLink(paymentId: string): string {
  const sig = generatePaymentSignature(paymentId);
  return `/pay/${paymentId}?sig=${sig}`;
}
