import { getPrisma } from "@/lib/prisma";
import { requireApiAdmin, hashPassword } from "@/lib/auth";
import { updateUserSchema, formatZodError } from "@/lib/validators";

export async function PATCH(request, context) {
  const { user: currentAdmin, error } = await requireApiAdmin();
  if (error) return error;

  const { id } = await context.params;
  if (!id) {
    return Response.json({ error: "ID de usuario requerido" }, { status: 400 });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = updateUserSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "Revisa los datos del usuario",
        fields: formatZodError(parsed.error),
      },
      { status: 400 }
    );
  }

  if (id === currentAdmin.id && !parsed.data.activo) {
    return Response.json(
      { error: "No puedes desactivar tu propia cuenta." },
      { status: 400 }
    );
  }

  if (id === currentAdmin.id && parsed.data.rol !== "ADMIN") {
    return Response.json(
      { error: "No puedes quitarte el rol de administrador a ti mismo." },
      { status: 400 }
    );
  }

  try {
    const prisma = getPrisma();
    const email = parsed.data.email.toLowerCase();
    const conflict = await prisma.usuario.findFirst({
      where: { email, NOT: { id } },
    });
    if (conflict) {
      return Response.json(
        { error: "Ese correo ya está en uso por otro usuario." },
        { status: 409 }
      );
    }

    const data = {
      nombre: parsed.data.nombre,
      email,
      telefono: parsed.data.telefono || null,
      rol: parsed.data.rol,
      activo: parsed.data.activo,
    };

    if (parsed.data.password) {
      data.passwordHash = await hashPassword(parsed.data.password);
    }

    const usuario = await prisma.usuario.update({
      where: { id },
      data,
      select: {
        id: true,
        nombre: true,
        email: true,
        telefono: true,
        rol: true,
        activo: true,
        createdAt: true,
      },
    });

    return Response.json({ usuario });
  } catch (err) {
    console.error("Error actualizando usuario:", err);
    return Response.json(
      { error: "No se pudo actualizar el usuario." },
      { status: 500 }
    );
  }
}
