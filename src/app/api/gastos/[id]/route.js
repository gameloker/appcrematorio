import { getPrisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";

export async function DELETE(request, context) {
  const { user, error } = await requireApiSession();
  if (error) return error;

  const { id } = await context.params;
  try {
    const prisma = getPrisma();
    const existing = await prisma.gasto.findUnique({ where: { id } });
    if (!existing) {
      return Response.json({ error: "Gasto no encontrado." }, { status: 404 });
    }

    if (user.rol !== "ADMIN" && existing.creadoPorId !== user.id) {
      return Response.json(
        { error: "No tienes permisos para eliminar este gasto." },
        { status: 403 }
      );
    }

    await prisma.gasto.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (err) {
    console.error("Error eliminando gasto:", err);
    return Response.json(
      { error: "No se pudo eliminar el gasto." },
      { status: 500 }
    );
  }
}
