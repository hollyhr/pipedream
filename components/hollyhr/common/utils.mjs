import crypto from "crypto";
import { SIGNATURE_TOLERANCE_SECONDS } from "./constants.mjs";

/**
 * A stable Idempotency-Key for one logical change: the same parts always give
 * the same key, so HollyHR replays the first result when a step is retried.
 */
export const idempotencyKey = (action, ...parts) => {
  const digest = crypto.createHash("sha256").update(parts.map(String).join("\n"))
    .digest("hex");
  return `pipedream:${action}:${digest}`;
};

/**
 * Checks a HollyHR webhook delivery. HollyHR signs `<timestamp>.<raw body>` with
 * HMAC-SHA256 and sends one or more `v1=<hex>` values (two while a secret is
 * being rotated). Stale timestamps are refused so a captured delivery can't be
 * replayed.
 */
export const isValidSignature = ({
  secret, rawBody, timestamp, signatureHeader, now = Date.now(),
}) => {
  if (!secret || typeof rawBody !== "string" || !timestamp || !signatureHeader) {
    return false;
  }
  const seconds = Number(timestamp);
  if (!Number.isInteger(seconds)
    || Math.abs(now / 1000 - seconds) > SIGNATURE_TOLERANCE_SECONDS) {
    return false;
  }
  const expected = Buffer.from(crypto.createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex"));
  return String(signatureHeader).split(",")
    .map((part) => part.trim())
    .filter((part) => part.startsWith("v1="))
    .some((part) => {
      const given = Buffer.from(part.slice(3));
      return given.length === expected.length && crypto.timingSafeEqual(given, expected);
    });
};
