import { getPrisma } from "@/lib/prisma";
import {
  requireApiSession,
  hashPassword,
  verifyPassword,
} from "@/lib/auth";
import { updateProfileSchema, formatZodError } from "@/lib/validators";

export async function GET() {
  const { user, error } = await requireApiSession();
  if (error) return error;

  const prisma = getPrisma();
  const stats = await prisma.acta.aggregate({
    where: { creadoPorId: user.id, estado: "ACTIVA" },
    _count: { id: true },
    _sum: { valorServicio: true },
  });

  return Response.json({
    user,
    stats: {
      totalActas: stats._count.id || 0,
      ingresosTotales: Number(stats._sum.valorServicio || 0),
    },
  });
}

export async function PATCH(request) {
  const { user, error } = await requireApiSession();
  if (error) return error;

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = updateProfileSchema.safeParse(body);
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
    const data = {
      nombre: parsed.data.nombre,
      telefono: parsed.data.telefono || null,
    };

    if (parsed.data.firmaPredeterminada !== undefined) {
      data.firmaPredeterminada = parsed.data.firmaPredeterminada || null;
    }

    if (parsed.data.passwordNueva) {
      if (!parsed.data.passwordActual) {
        return Response.json(
          { error: "Ingresa tu contraseña actual para poder cambiarla." },
          { status: 400 }
        );
      }
      const current = await prisma.usuario.findUnique({
        where: { id: user.id },
        select: { passwordHash: true },
      });
      const valid = await verifyPassword(
        parsed.data.passwordActual,
        current.passwordHash
      );
      if (!valid) {
        return Response.json(
          { error: "La contraseña actual no es correcta." },
          { status: 400 }
        );
      }
      data.passwordHash = await hashPassword(parsed.data.passwordNueva);
    }

    const updated = await prisma.usuario.update({
      where: { id: user.id },
      data,
      select: {
        id: true,
        nombre: true,
        email: true,
        telefono: true,
        rol: true,
        activo: true,
        firmaPredeterminada: true,
      },
    });

    return Response.json({ user: updated });
  } catch (err) {
    console.error("Error actualizando perfil:", err);
    return Response.json(
      { error: "No se pudo actualizar el perfil." },
      { status: 500 }
    );
  }
}
