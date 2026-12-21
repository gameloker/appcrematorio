import { getPrisma } from "@/lib/prisma";
import { getTodayCL, toDateInputValue } from "@/lib/formatters";
import { ESPECIE_LABEL, GENERO_LABEL } from "@/lib/constants";

function getPeriodRange(periodo) {
  const todayStr = getTodayCL();
  const [y, m, d] = todayStr.split("-").map(Number);
  const todayUtc = new Date(Date.UTC(y, m - 1, d));

  switch (periodo) {
    case "hoy":
      return { start: todayUtc, end: todayUtc, granularity: "day" };
    case "7d": {
      const start = new Date(todayUtc);
      start.setUTCDate(start.getUTCDate() - 6);
      return { start, end: todayUtc, granularity: "day" };
    }
    case "30d": {
      const start = new Date(todayUtc);
      start.setUTCDate(start.getUTCDate() - 29);
      return { start, end: todayUtc, granularity: "day" };
    }
    case "mes": {
      const start = new Date(Date.UTC(y, m - 1, 1));
      const end = new Date(Date.UTC(y, m, 0));
      return { start, end, granularity: "day" };
    }
    case "anio": {
      const start = new Date(Date.UTC(y, 0, 1));
      const end = new Date(Date.UTC(y, 11, 31));
      return { start, end, granularity: "month" };
    }
    case "todo":
    default:
      return { start: null, end: null, granularity: "month" };
  }
}

const MONTH_NAMES = [
  "Ene",
  "Feb",
  "Mar",
  "Abr",
  "May",
  "Jun",
  "Jul",
  "Ago",
  "Sep",
  "Oct",
  "Nov",
  "Dic",
];

function formatSeriesLabel(key, granularity) {
  if (granularity === "month") {
    const [year, month] = key.split("-");
    return `${MONTH_NAMES[Number(month) - 1] || month} ${year.slice(2)}`;
  }
  const [, month, day] = key.split("-");
  return `${day}/${month}`;
}

export async function getDashboardStats({
  periodo = "mes",
  usuarioId = "todos",
} = {}) {
  const prisma = getPrisma();
  const { start, end, granularity } = getPeriodRange(periodo);

  const baseWhere = { estado: "ACTIVA" };
  const allWhere = {};

  if (start && end) {
    baseWhere.fecha = { gte: start, lte: end };
    allWhere.fecha = { gte: start, lte: end };
  }
  if (usuarioId && usuarioId !== "todos") {
    baseWhere.creadoPorId = usuarioId;
    allWhere.creadoPorId = usuarioId;
  }

  const [actas, totalAnuladas, usuarios, ultimasActasRaw] = await Promise.all([
    prisma.acta.findMany({
      where: baseWhere,
      select: {
        id: true,
        folio: true,
        fecha: true,
        especie: true,
        genero: true,
        retiroEnVeterinaria: true,
        veterinariaNombre: true,
        pesoKg: true,
        valorServicio: true,
        creadoPorId: true,
        receptorNombre: true,
        creadoPor: {
          select: { id: true, nombre: true, email: true },
        },
      },
      orderBy: [{ fecha: "asc" }, { folio: "asc" }],
    }),
    prisma.acta.count({
      where: { ...allWhere, estado: "ANULADA" },
    }),
    prisma.usuario.findMany({
      select: { id: true, nombre: true, email: true, rol: true, activo: true },
      orderBy: { nombre: "asc" },
    }),
    prisma.acta.findMany({
      where: allWhere,
      orderBy: [{ fecha: "desc" }, { folio: "desc" }],
      take: 6,
      select: {
        id: true,
        folio: true,
        fecha: true,
        hora: true,
        estado: true,
        mascotaNombre: true,
        clienteNombre: true,
        especie: true,
        genero: true,
        valorServicio: true,
        retiroEnVeterinaria: true,
        veterinariaNombre: true,
        receptorNombre: true,
        creadoPor: {
          select: { id: true, nombre: true },
        },
      },
    }),
  ]);

  const totalActas = actas.length;
  const ingresosTotales = actas.reduce(
    (sum, a) => sum + Number(a.valorServicio || 0),
    0
  );
  const ticketPromedio =
    totalActas > 0 ? Math.round(ingresosTotales / totalActas) : 0;

  const totalRetirosVet = actas.filter((a) => a.retiroEnVeterinaria).length;
  const porcentajeRetirosVet =
    totalActas > 0 ? Math.round((totalRetirosVet / totalActas) * 100) : 0;

  const pesos = actas
    .map((a) => (a.pesoKg !== null ? Number(a.pesoKg) : null))
    .filter((p) => p !== null && !Number.isNaN(p) && p > 0);
  const pesoPromedio =
    pesos.length > 0
      ? Math.round((pesos.reduce((s, p) => s + p, 0) / pesos.length) * 10) / 10
      : 0;

  // Serie temporal
  const seriesMap = new Map();
  if (granularity === "day" && start && end) {
    const cursor = new Date(start);
    let safety = 0;
    while (cursor <= end && safety < 65) {
      const key = cursor.toISOString().slice(0, 10);
      seriesMap.set(key, {
        key,
        label: formatSeriesLabel(key, "day"),
        actas: 0,
        ingresos: 0,
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
      safety += 1;
    }
  } else if (granularity === "month" && start && end && periodo === "anio") {
    const year = start.getUTCFullYear();
    for (let m = 0; m < 12; m += 1) {
      const key = `${year}-${String(m + 1).padStart(2, "0")}`;
      seriesMap.set(key, {
        key,
        label: formatSeriesLabel(key, "month"),
        actas: 0,
        ingresos: 0,
      });
    }
  }

  for (const a of actas) {
    const dateStr = toDateInputValue(a.fecha);
    const key = granularity === "month" ? dateStr.slice(0, 7) : dateStr;
    if (!seriesMap.has(key)) {
      seriesMap.set(key, {
        key,
        label: formatSeriesLabel(key, granularity),
        actas: 0,
        ingresos: 0,
      });
    }
    const bucket = seriesMap.get(key);
    bucket.actas += 1;
    bucket.ingresos += Number(a.valorServicio || 0);
  }

  const serieTemporal = Array.from(seriesMap.values()).sort((a, b) =>
    a.key.localeCompare(b.key)
  );

  // Por especie
  const especieColors = {
    CANINO: "#4C6B8A",
    FELINO: "#C9932B",
    OTRO: "#7C6F64",
  };
  const especieCounts = { CANINO: 0, FELINO: 0, OTRO: 0 };
  const especieIngresos = { CANINO: 0, FELINO: 0, OTRO: 0 };
  for (const a of actas) {
    especieCounts[a.especie] = (especieCounts[a.especie] || 0) + 1;
    especieIngresos[a.especie] =
      (especieIngresos[a.especie] || 0) + Number(a.valorServicio || 0);
  }
  const porEspecie = ["CANINO", "FELINO", "OTRO"].map((key) => ({
    key,
    name: ESPECIE_LABEL[key],
    value: especieCounts[key],
    ingresos: especieIngresos[key],
    color: especieColors[key],
    porcentaje:
      totalActas > 0 ? Math.round((especieCounts[key] / totalActas) * 100) : 0,
  }));

  // Por género
  const generoCounts = { MACHO: 0, HEMBRA: 0 };
  for (const a of actas) {
    generoCounts[a.genero] = (generoCounts[a.genero] || 0) + 1;
  }
  const porGenero = [
    {
      key: "MACHO",
      name: GENERO_LABEL.MACHO,
      value: generoCounts.MACHO,
      color: "#4C6B8A",
      porcentaje:
        totalActas > 0
          ? Math.round((generoCounts.MACHO / totalActas) * 100)
          : 0,
    },
    {
      key: "HEMBRA",
      name: GENERO_LABEL.HEMBRA,
      value: generoCounts.HEMBRA,
      color: "#A96E78",
      porcentaje:
        totalActas > 0
          ? Math.round((generoCounts.HEMBRA / totalActas) * 100)
          : 0,
    },
  ];

  // Por usuario creador (receptor)
  const userMap = new Map();
  for (const a of actas) {
    const uid = a.creadoPorId;
    if (!userMap.has(uid)) {
      userMap.set(uid, {
        id: uid,
        nombre: a.creadoPor?.nombre || a.receptorNombre || "Sin asignar",
        actas: 0,
        ingresos: 0,
        retirosVet: 0,
      });
    }
    const entry = userMap.get(uid);
    entry.actas += 1;
    entry.ingresos += Number(a.valorServicio || 0);
    if (a.retiroEnVeterinaria) entry.retirosVet += 1;
  }
  const porUsuario = Array.from(userMap.values())
    .map((u) => ({
      ...u,
      porcentaje:
        totalActas > 0 ? Math.round((u.actas / totalActas) * 100) : 0,
    }))
    .sort((a, b) => b.actas - a.actas || b.ingresos - a.ingresos);

  // Top veterinarias
  const vetMap = new Map();
  for (const a of actas) {
    if (!a.retiroEnVeterinaria) continue;
    const rawName = (a.veterinariaNombre || "").trim() || "No especificada";
    const normKey = rawName.toUpperCase();
    if (!vetMap.has(normKey)) {
      vetMap.set(normKey, { nombre: rawName, actas: 0, ingresos: 0 });
    }
    const entry = vetMap.get(normKey);
    entry.actas += 1;
    entry.ingresos += Number(a.valorServicio || 0);
  }
  const topVeterinarias = Array.from(vetMap.values())
    .sort((a, b) => b.actas - a.actas)
    .slice(0, 6);

  const ultimasActas = ultimasActasRaw.map((a) => ({
    ...a,
    fecha: toDateInputValue(a.fecha),
    valorServicio: Number(a.valorServicio),
  }));

  return {
    periodo,
    usuarioId,
    kpis: {
      totalActas,
      totalAnuladas,
      ingresosTotales,
      ticketPromedio,
      totalRetirosVet,
      porcentajeRetirosVet,
      pesoPromedio,
    },
    serieTemporal,
    porEspecie,
    porGenero,
    porUsuario,
    topVeterinarias,
    usuarios,
    ultimasActas,
  };
}
