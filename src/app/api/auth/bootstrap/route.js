import { getPrisma, isDatabaseConfigured } from "@/lib/prisma";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { bootstrapAdminSchema, formatZodError } from "@/lib/validators";

export async function POST(request) {
  if (!isDatabaseConfigured()) {
    return Response.json(
      { error: "Base de datos Supabase no configurada." },
      { status: 503 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = bootstrapAdminSchema.safeParse(body);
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
    const existingCount = await prisma.usuario.count();
    if (existingCount > 0) {
      return Response.json(
        { error: "La configuración inicial ya fue realizada." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.usuario.create({
      data: {
        nombre: parsed.data.nombre,
        email: parsed.data.email.toLowerCase(),
        telefono: parsed.data.telefono || null,
        passwordHash,
        rol: "ADMIN",
        activo: true,
      },
      select: {
        id: true,
        nombre: true,
        email: true,
        telefono: true,
        rol: true,
      },
    });

    await setSessionCookie(user);
    return Response.json({ user }, { status: 201 });
  } catch (err) {
    console.error("Error en bootstrap admin:", err);
    return Response.json(
      { error: "No se pudo crear el administrador inicial." },
      { status: 500 }
    );
  }
}
