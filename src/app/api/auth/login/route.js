import { getPrisma, isDatabaseConfigured } from "@/lib/prisma";
import { verifyPassword, setSessionCookie } from "@/lib/auth";
import { loginSchema, formatZodError } from "@/lib/validators";

export async function POST(request) {
  if (!isDatabaseConfigured()) {
    return Response.json(
      {
        error:
          "La base de datos Supabase aún no está configurada. Crea el archivo .env con tu DATABASE_URL.",
      },
      { status: 503 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "Revisa los datos ingresados",
        fields: formatZodError(parsed.error),
      },
      { status: 400 }
    );
  }

  try {
    const prisma = getPrisma();
    const email = parsed.data.email.toLowerCase();
    const user = await prisma.usuario.findUnique({
      where: { email },
    });

    if (!user) {
      return Response.json(
        { error: "Correo o contraseña incorrectos." },
        { status: 401 }
      );
    }

    if (!user.activo) {
      return Response.json(
        { error: "Tu cuenta está desactivada. Contacta al administrador." },
        { status: 403 }
      );
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      return Response.json(
        { error: "Correo o contraseña incorrectos." },
        { status: 401 }
      );
    }

    await setSessionCookie(user);

    return Response.json({
      user: {
        id: user.id,
        nombre: user.nombre,
        email: user.email,
        rol: user.rol,
        telefono: user.telefono,
      },
    });
  } catch (err) {
    console.error("Error en login:", err);
    return Response.json(
      { error: "No se pudo conectar con la base de datos." },
      { status: 500 }
    );
  }
}
