import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { getPrisma, isDatabaseConfigured } from "@/lib/prisma";
import {
  SESSION_COOKIE_NAME,
  SESSION_DURATION_SECONDS,
  signSessionToken,
  verifySessionToken,
} from "@/lib/session-token";

export { SESSION_COOKIE_NAME, signSessionToken, verifySessionToken };

export async function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export async function setSessionCookie(user) {
  const token = await signSessionToken({
    sub: user.id,
    email: user.email,
    nombre: user.nombre,
    rol: user.rol,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DURATION_SECONDS,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

/**
 * Obtiene la sesión verificada consultando el estado activo del usuario en la base de datos.
 */
export async function getSession() {
  if (!isDatabaseConfigured()) return null;

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload?.sub) return null;

  try {
    const prisma = getPrisma();
    const user = await prisma.usuario.findUnique({
      where: { id: String(payload.sub) },
      select: {
        id: true,
        nombre: true,
        email: true,
        telefono: true,
        rol: true,
        activo: true,
        firmaPredeterminada: true,
        createdAt: true,
      },
    });

    if (!user || !user.activo) return null;
    return user;
  } catch {
    return null;
  }
}

export async function requireApiSession() {
  if (!isDatabaseConfigured()) {
    return {
      error: Response.json(
        { error: "Base de datos Supabase no configurada." },
        { status: 503 }
      ),
    };
  }
  const user = await getSession();
  if (!user) {
    return {
      error: Response.json(
        { error: "No autorizado. Inicia sesión nuevamente." },
        { status: 401 }
      ),
    };
  }
  return { user };
}

export async function requireApiAdmin() {
  const result = await requireApiSession();
  if (result.error) return result;
  if (result.user.rol !== "ADMIN") {
    return {
      error: Response.json(
        { error: "Se requieren permisos de administrador." },
        { status: 403 }
      ),
    };
  }
  return result;
}
