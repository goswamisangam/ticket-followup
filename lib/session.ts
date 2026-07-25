import { createHash } from "crypto";

export const SESSION_COOKIE_NAME = "tft_session";

export function expectedSessionToken(password: string): string {
  return createHash("sha256").update(`tft-session:${password}`).digest("hex");
}
