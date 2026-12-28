import { getPrisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { tipoAdicionalSchema, formatZodError } from "@/lib/validators";

export async function PATCH(request, context) {
  const { user, error } = await requireApiSession();
  if (error) return error;

  if (user.rol !== "ADMIN") {
    return Response.json(
      { error: "Solo un administrador puede modificar adicionales." },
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

  const parsed = tipoAdicionalSchema.partial().safeParse(body);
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
    const tipo = await prisma.tipoAdicional.update({
      where: { id },
      data: {
        ...(parsed.data.nombre !== undefined
          ? { nombre: parsed.data.nombre }
          : {}),
        ...(parsed.data.activo !== undefined
          ? { activo: parsed.data.activo }
          : {}),
      },
    });
    return Response.json({ tipo });
  } catch (err) {
    if (err?.code === "P2002") {
      return Response.json(
        { error: "Ya existe un adicional con ese nombre." },
        { status: 409 }
      );
    }
    console.error("Error actualizando adicional:", err);
    return Response.json(
      { error: "No se pudo actualizar el adicional." },
      { status: 500 }
    );
  }
}

export async function DELETE(request, context) {
  const { user, error } = await requireApiSession();
  if (error) return error;

  if (user.rol !== "ADMIN") {
    return Response.json(
      { error: "Solo un administrador puede eliminar adicionales." },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  try {
    const prisma = getPrisma();
    await prisma.tipoAdicional.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (err) {
    console.error("Error eliminando adicional:", err);
    return Response.json(
      { error: "No se pudo eliminar el adicional." },
      { status: 500 }
    );
  }
}
