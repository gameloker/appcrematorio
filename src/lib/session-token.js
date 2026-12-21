import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "pm_session";
export const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 días

function getSecretKey() {
  const raw =
    process.env.SESSION_SECRET ||
    "petmemories-dev-fallback-secret-change-in-production-32chars";
  return new TextEncoder().encode(raw);
}

export async function signSessionToken(payload) {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload;
  } catch {
    return null;
  }
}
