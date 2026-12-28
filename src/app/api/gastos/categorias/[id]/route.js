import { getPrisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { categoriaGastoSchema, formatZodError } from "@/lib/validators";

export async function PATCH(request, context) {
  const { user, error } = await requireApiSession();
  if (error) return error;

  if (user.rol !== "ADMIN") {
    return Response.json(
      { error: "Solo un administrador puede modificar categorías." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = categoriaGastoSchema.partial().safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "Datos inválidos.",
        fields: formatZodError(parsed.error),
      },
      { status: 400 }
    );
  }

  try {
    const prisma = getPrisma();
    const categoria = await prisma.categoriaGasto.update({
      where: { id },
      data: {
        ...(parsed.data.nombre !== undefined ? { nombre: parsed.data.nombre } : {}),
        ...(parsed.data.color !== undefined ? { color: parsed.data.color } : {}),
        ...(parsed.data.activa !== undefined ? { activa: parsed.data.activa } : {}),
      },
      include: {
        subcategorias: {
          orderBy: [{ orden: "asc" }, { nombre: "asc" }],
        },
      },
    });
    return Response.json({ categoria });
  } catch (err) {
    if (err?.code === "P2002") {
      return Response.json(
        { error: "Ya existe una categoría con ese nombre." },
        { status: 409 }
      );
    }
    console.error("Error actualizando categoría:", err);
    return Response.json(
      { error: "No se pudo actualizar la categoría." },
      { status: 500 }
    );
  }
}

export async function DELETE(request, context) {
  const { user, error } = await requireApiSession();
  if (error) return error;

  if (user.rol !== "ADMIN") {
    return Response.json(
      { error: "Solo un administrador puede eliminar categorías." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  try {
    const prisma = getPrisma();
    const gastosCount = await prisma.gasto.count({ where: { categoriaId: id } });
    if (gastosCount > 0) {
      return Response.json(
        {
          error: `No puedes eliminar esta categoría porque tiene ${gastosCount} gasto(s) asociado(s). Desactívala en su lugar.`,
        },
        { status: 409 }
      );
    }

    await prisma.categoriaGasto.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (err) {
    console.error("Error eliminando categoría:", err);
    return Response.json(
      { error: "No se pudo eliminar la categoría." },
      { status: 500 }
    );
  }
}
