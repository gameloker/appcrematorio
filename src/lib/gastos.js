import { getPrisma } from "@/lib/prisma";
import { getTodayCL, toDateInputValue } from "@/lib/formatters";
import { MEDIO_PAGO_LABEL } from "@/lib/constants";

export const DEFAULT_GASTO_CATEGORIAS = [
  {
    nombre: "Combustible",
    color: "#C9932B",
    orden: 1,
    subcategorias: ["Petróleo", "Gasolina"],
  },
  {
    nombre: "Ánforas",
    color: "#4C6B8A",
    orden: 2,
    subcategorias: [],
  },
  {
    nombre: "Relicarios",
    color: "#A96E78",
    orden: 3,
    subcategorias: [],
  },
  {
    nombre: "Insumos y otros",
    color: "#7C6F64",
    orden: 4,
    subcategorias: [],
  },
];

export const GASTO_COLOR_OPTIONS = [
  "#C9932B",
  "#4C6B8A",
  "#A96E78",
  "#3D6B52",
  "#7C6F64",
  "#8C5A3C",
  "#5D5C8A",
  "#9E4F4F",
];

function parseIsoDateUtc(str) {
  if (!str || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
  const [y, m, d] = str.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function getGastosPeriodRange(periodo = "mes", desde = "", hasta = "") {
  const todayStr = getTodayCL();
  const [y, m, d] = todayStr.split("-").map(Number);
  const todayUtc = new Date(Date.UTC(y, m - 1, d));

  if (periodo === "personalizado") {
    const start = parseIsoDateUtc(desde);
    const end = parseIsoDateUtc(hasta);
    if (start && end && start <= end) {
      return { start, end };
    }
  }

  switch (periodo) {
    case "7d": {
      const start = new Date(todayUtc);
      start.setUTCDate(start.getUTCDate() - 6);
      return { start, end: todayUtc };
    }
    case "30d": {
      const start = new Date(todayUtc);
      start.setUTCDate(start.getUTCDate() - 29);
      return { start, end: todayUtc };
    }
    case "mes": {
      const start = new Date(Date.UTC(y, m - 1, 1));
      const end = new Date(Date.UTC(y, m, 0));
      return { start, end };
    }
    case "anio": {
      const start = new Date(Date.UTC(y, 0, 1));
      const end = new Date(Date.UTC(y, 11, 31));
      return { start, end };
    }
    case "todo":
    default:
      return { start: null, end: null };
  }
}

export function serializeGasto(gasto) {
  if (!gasto) return null;
  return {
    id: gasto.id,
    fecha: toDateInputValue(gasto.fecha),
    categoriaId: gasto.categoriaId,
    categoria: gasto.categoria
      ? {
          id: gasto.categoria.id,
          nombre: gasto.categoria.nombre,
          color: gasto.categoria.color,
        }
      : null,
    subcategoriaId: gasto.subcategoriaId || null,
    subcategoria: gasto.subcategoria
      ? {
          id: gasto.subcategoria.id,
          nombre: gasto.subcategoria.nombre,
        }
      : null,
    monto: Number(gasto.monto),
    descripcion: gasto.descripcion || "",
    proveedor: gasto.proveedor || "",
    medioPago: gasto.medioPago || null,
    comprobante: gasto.comprobante || "",
    notas: gasto.notas || "",
    creadoPorId: gasto.creadoPorId,
    creadoPor: gasto.creadoPor
      ? {
          id: gasto.creadoPor.id,
          nombre: gasto.creadoPor.nombre,
        }
      : null,
    createdAt: gasto.createdAt?.toISOString?.() || gasto.createdAt,
  };
}

export async function ensureDefaultCategoriasIfEmpty() {
  const prisma = getPrisma();
  const count = await prisma.categoriaGasto.count();
  if (count > 0) return;

  for (const cat of DEFAULT_GASTO_CATEGORIAS) {
    await prisma.categoriaGasto.create({
      data: {
        nombre: cat.nombre,
        color: cat.color,
        orden: cat.orden,
        subcategorias: {
          create: cat.subcategorias.map((sub, idx) => ({
            nombre: sub,
            orden: idx + 1,
          })),
        },
      },
    });
  }
}

export async function getGastosData({
  periodo = "mes",
  categoriaId = "todas",
  search = "",
  desde = "",
  hasta = "",
} = {}) {
  const prisma = getPrisma();
  await ensureDefaultCategoriasIfEmpty();

  const { start, end } = getGastosPeriodRange(periodo, desde, hasta);
  const where = {};

  if (start && end) {
    where.fecha = { gte: start, lte: end };
  }
  if (categoriaId && categoriaId !== "todas") {
    where.categoriaId = categoriaId;
  }
  const trimmed = search.trim();
  if (trimmed) {
    where.OR = [
      { descripcion: { contains: trimmed, mode: "insensitive" } },
      { proveedor: { contains: trimmed, mode: "insensitive" } },
      { comprobante: { contains: trimmed, mode: "insensitive" } },
      { notas: { contains: trimmed, mode: "insensitive" } },
    ];
  }

  const [categorias, gastosRaw] = await Promise.all([
    prisma.categoriaGasto.findMany({
      orderBy: [{ orden: "asc" }, { nombre: "asc" }],
      include: {
        subcategorias: {
          orderBy: [{ orden: "asc" }, { nombre: "asc" }],
        },
      },
    }),
    prisma.gasto.findMany({
      where,
      orderBy: [{ fecha: "desc" }, { createdAt: "desc" }],
      include: {
        categoria: { select: { id: true, nombre: true, color: true } },
        subcategoria: { select: { id: true, nombre: true } },
        creadoPor: { select: { id: true, nombre: true } },
      },
    }),
  ]);

  const gastos = gastosRaw.map(serializeGasto);
  const totalMonto = gastos.reduce((sum, g) => sum + g.monto, 0);
  const cantidad = gastos.length;
  const promedio = cantidad > 0 ? Math.round(totalMonto / cantidad) : 0;

  // Estadísticas por categoría
  const catMap = new Map();
  for (const g of gastos) {
    const cid = g.categoriaId;
    if (!catMap.has(cid)) {
      catMap.set(cid, {
        id: cid,
        nombre: g.categoria?.nombre || "Sin categoría",
        color: g.categoria?.color || "#7C6F64",
        monto: 0,
        cantidad: 0,
      });
    }
    const entry = catMap.get(cid);
    entry.monto += g.monto;
    entry.cantidad += 1;
  }

  const porCategoria = Array.from(catMap.values())
    .map((item) => ({
      ...item,
      porcentaje:
        totalMonto > 0 ? Math.round((item.monto / totalMonto) * 100) : 0,
    }))
    .sort((a, b) => b.monto - a.monto);

  // Estadísticas por subcategoría (ej: Petróleo vs Gasolina)
  const subMap = new Map();
  for (const g of gastos) {
    if (!g.subcategoriaId) continue;
    const key = g.subcategoriaId;
    if (!subMap.has(key)) {
      subMap.set(key, {
        id: key,
        nombre: g.subcategoria?.nombre || "Sin nombre",
        categoriaNombre: g.categoria?.nombre || "",
        color: g.categoria?.color || "#C9932B",
        monto: 0,
        cantidad: 0,
      });
    }
    const entry = subMap.get(key);
    entry.monto += g.monto;
    entry.cantidad += 1;
  }

  const porSubcategoria = Array.from(subMap.values())
    .map((item) => ({
      ...item,
      porcentaje:
        totalMonto > 0 ? Math.round((item.monto / totalMonto) * 100) : 0,
    }))
    .sort((a, b) => b.monto - a.monto);

  // Por medio de pago
  const medioMap = new Map();
  for (const g of gastos) {
    const key = g.medioPago || "NO_SPEC";
    if (!medioMap.has(key)) {
      medioMap.set(key, {
        key,
        name:
          key === "NO_SPEC" ? "Sin especificar" : MEDIO_PAGO_LABEL[key] || key,
        monto: 0,
        cantidad: 0,
      });
    }
    const entry = medioMap.get(key);
    entry.monto += g.monto;
    entry.cantidad += 1;
  }
  const porMedioPago = Array.from(medioMap.values()).sort(
    (a, b) => b.monto - a.monto
  );

  return {
    periodo,
    categoriaId,
    search,
    desde,
    hasta,
    categorias,
    gastos,
    kpis: {
      totalMonto,
      cantidad,
      promedio,
      categoriaPrincipal: porCategoria[0] || null,
    },
    porCategoria,
    porSubcategoria,
    porMedioPago,
  };
}
