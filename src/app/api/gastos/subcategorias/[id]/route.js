import { getPrisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { subcategoriaGastoSchema, formatZodError } from "@/lib/validators";

export async function PATCH(request, context) {
  const { user, error } = await requireApiSession();
  if (error) return error;

  if (user.rol !== "ADMIN") {
    return Response.json(
      { error: "Solo un administrador puede modificar subcategorías." },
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

  const parsed = subcategoriaGastoSchema.partial().safeParse(body);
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
    const subcategoria = await prisma.subcategoriaGasto.update({
      where: { id },
      data: {
        ...(parsed.data.nombre !== undefined ? { nombre: parsed.data.nombre } : {}),
        ...(parsed.data.activa !== undefined ? { activa: parsed.data.activa } : {}),
      },
    });
    return Response.json({ subcategoria });
  } catch (err) {
    if (err?.code === "P2002") {
      return Response.json(
        { error: "Ya existe una subcategoría con ese nombre." },
        { status: 409 }
      );
    }
    console.error("Error actualizando subcategoría:", err);
    return Response.json(
      { error: "No se pudo actualizar la subcategoría." },
      { status: 500 }
    );
  }
}

export async function DELETE(request, context) {
  const { user, error } = await requireApiSession();
  if (error) return error;

  if (user.rol !== "ADMIN") {
    return Response.json(
      { error: "Solo un administrador puede eliminar subcategorías." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  try {
    const prisma = getPrisma();
    await prisma.subcategoriaGasto.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (err) {
    console.error("Error eliminando subcategoría:", err);
    return Response.json(
      { error: "No se pudo eliminar la subcategoría." },
      { status: 500 }
    );
  }
}
