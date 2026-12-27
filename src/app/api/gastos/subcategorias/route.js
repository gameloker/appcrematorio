import { getPrisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { subcategoriaGastoSchema, formatZodError } from "@/lib/validators";

export async function POST(request) {
  const { user, error } = await requireApiSession();
  if (error) return error;

  if (user.rol !== "ADMIN") {
    return Response.json(
      { error: "Solo un administrador puede crear subcategorías." },
      { status: 403 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = subcategoriaGastoSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "Revisa los datos de la subcategoría.",
        fields: formatZodError(parsed.error),
      },
      { status: 400 }
    );
  }

  try {
    const prisma = getPrisma();
    const count = await prisma.subcategoriaGasto.count({
      where: { categoriaId: parsed.data.categoriaId },
    });
    const subcategoria = await prisma.subcategoriaGasto.create({
      data: {
        categoriaId: parsed.data.categoriaId,
        nombre: parsed.data.nombre,
        orden: count + 1,
      },
    });
    return Response.json({ subcategoria }, { status: 201 });
  } catch (err) {
    if (err?.code === "P2002") {
      return Response.json(
        { error: "Esa subcategoría ya existe en esta categoría." },
        { status: 409 }
      );
    }
    console.error("Error creando subcategoría:", err);
    return Response.json(
      { error: "No se pudo crear la subcategoría." },
      { status: 500 }
    );
  }
}
