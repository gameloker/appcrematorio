import { getPrisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { getGastosPeriodRange } from "@/lib/gastos";
import { MEDIO_PAGO_LABEL } from "@/lib/constants";
import { escapeCsvCell, formatDateCL } from "@/lib/formatters";

export async function GET(request) {
  const { error } = await requireApiSession();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const periodo = searchParams.get("periodo") || "todo";
  const categoriaId = searchParams.get("categoriaId") || "todas";
  const search = (searchParams.get("search") || "").trim();
  const desde = searchParams.get("desde") || "";
  const hasta = searchParams.get("hasta") || "";

  const { start, end } = getGastosPeriodRange(periodo, desde, hasta);
  const where = {};

  if (start && end) {
    where.fecha = { gte: start, lte: end };
  }
  if (categoriaId && categoriaId !== "todas") {
    where.categoriaId = categoriaId;
  }
  if (search) {
    where.OR = [
      { descripcion: { contains: search, mode: "insensitive" } },
      { proveedor: { contains: search, mode: "insensitive" } },
      { comprobante: { contains: search, mode: "insensitive" } },
      { notas: { contains: search, mode: "insensitive" } },
    ];
  }

  try {
    const prisma = getPrisma();
    const gastos = await prisma.gasto.findMany({
      where,
      orderBy: [{ fecha: "desc" }, { createdAt: "desc" }],
      include: {
        categoria: { select: { nombre: true } },
        subcategoria: { select: { nombre: true } },
        creadoPor: { select: { nombre: true } },
      },
    });

    const headers = [
      "Fecha",
      "Categoría",
      "Subcategoría",
      "Descripción",
      "Proveedor",
      "Medio de Pago",
      "Comprobante",
      "Monto (CLP)",
      "Notas",
      "Registrado por",
    ];

    const lines = [headers.map(escapeCsvCell).join(";")];
    let total = 0;

    for (const g of gastos) {
      total += Number(g.monto || 0);
      lines.push(
        [
          formatDateCL(g.fecha),
          g.categoria?.nombre || "",
          g.subcategoria?.nombre || "",
          g.descripcion || "",
          g.proveedor || "",
          g.medioPago ? MEDIO_PAGO_LABEL[g.medioPago] || g.medioPago : "",
          g.comprobante || "",
          Number(g.monto || 0),
          g.notas || "",
          g.creadoPor?.nombre || "",
        ]
          .map(escapeCsvCell)
          .join(";")
      );
    }

    lines.push(
      ["", "", "", "", "", "", "TOTAL", total, "", ""]
        .map(escapeCsvCell)
        .join(";")
    );

    const csv = "\uFEFF" + lines.join("\r\n");

    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="petmemories-gastos-${periodo}.csv"`,
      },
    });
  } catch (err) {
    console.error("Error exportando gastos CSV:", err);
    return Response.json(
      { error: "No se pudo exportar el archivo de gastos." },
      { status: 500 }
    );
  }
}
