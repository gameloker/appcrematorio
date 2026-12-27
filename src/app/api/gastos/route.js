import { getPrisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { gastoSchema, formatZodError } from "@/lib/validators";
import { parseDateOnly } from "@/lib/formatters";
import { getGastosData, serializeGasto } from "@/lib/gastos";

export async function GET(request) {
  const { error } = await requireApiSession();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  try {
    const data = await getGastosData({
      periodo: searchParams.get("periodo") || "mes",
      categoriaId: searchParams.get("categoriaId") || "todas",
      search: searchParams.get("search") || "",
      desde: searchParams.get("desde") || "",
      hasta: searchParams.get("hasta") || "",
    });
    return Response.json(data);
  } catch (err) {
    console.error("Error obteniendo gastos:", err);
    return Response.json(
      { error: "No se pudieron obtener los gastos." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const { user, error } = await requireApiSession();
  if (error) return error;

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = gastoSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "Revisa los campos obligatorios del gasto.",
        fields: formatZodError(parsed.error),
      },
      { status: 400 }
    );
  }

  const d = parsed.data;
  try {
    const prisma = getPrisma();
    const gasto = await prisma.gasto.create({
      data: {
        fecha: parseDateOnly(d.fecha),
        categoriaId: d.categoriaId,
        subcategoriaId: d.subcategoriaId || null,
        monto: Math.round(d.monto),
        descripcion: d.descripcion || null,
        proveedor: d.proveedor || null,
        medioPago: d.medioPago || null,
        comprobante: d.comprobante || null,
        notas: d.notas || null,
        creadoPorId: user.id,
      },
      include: {
        categoria: { select: { id: true, nombre: true, color: true } },
        subcategoria: { select: { id: true, nombre: true } },
        creadoPor: { select: { id: true, nombre: true } },
      },
    });
    return Response.json({ gasto: serializeGasto(gasto) }, { status: 201 });
  } catch (err) {
    console.error("Error creando gasto:", err);
    return Response.json(
      { error: "No se pudo registrar el gasto." },
      { status: 500 }
    );
  }
}
