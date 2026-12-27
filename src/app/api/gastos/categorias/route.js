import { getPrisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { categoriaGastoSchema, formatZodError } from "@/lib/validators";
import { ensureDefaultCategoriasIfEmpty } from "@/lib/gastos";

export async function GET() {
  const { error } = await requireApiSession();
  if (error) return error;

  try {
    await ensureDefaultCategoriasIfEmpty();
    const prisma = getPrisma();
    const categorias = await prisma.categoriaGasto.findMany({
      orderBy: [{ orden: "asc" }, { nombre: "asc" }],
      include: {
        subcategorias: {
          orderBy: [{ orden: "asc" }, { nombre: "asc" }],
        },
      },
    });
    return Response.json({ categorias });
  } catch (err) {
    console.error("Error listando categorías de gasto:", err);
    return Response.json(
      { error: "No se pudieron obtener las categorías." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const { user, error } = await requireApiSession();
  if (error) return error;

  if (user.rol !== "ADMIN") {
    return Response.json(
      { error: "Solo un administrador puede crear categorías de gasto." },
      { status: 403 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = categoriaGastoSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "Revisa los datos de la categoría.",
        fields: formatZodError(parsed.error),
      },
      { status: 400 }
    );
  }

  try {
    const prisma = getPrisma();
    const count = await prisma.categoriaGasto.count();
    const categoria = await prisma.categoriaGasto.create({
      data: {
        nombre: parsed.data.nombre,
        color: parsed.data.color || "#C9932B",
        orden: count + 1,
      },
      include: { subcategorias: true },
    });
    return Response.json({ categoria }, { status: 201 });
  } catch (err) {
    if (err?.code === "P2002") {
      return Response.json(
        { error: "Ya existe una categoría con ese nombre." },
        { status: 409 }
      );
    }
    console.error("Error creando categoría de gasto:", err);
    return Response.json(
      { error: "No se pudo crear la categoría." },
      { status: 500 }
    );
  }
}
