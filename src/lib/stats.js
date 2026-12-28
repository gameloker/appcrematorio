import { getPrisma } from "@/lib/prisma";
import { getTodayCL, toDateInputValue } from "@/lib/formatters";
import {
  ESPECIE_LABEL,
  GENERO_LABEL,
  TIPO_SERVICIO_LABEL,
  ESTADO_OPERATIVO_LABEL,
  ESTADO_PAGO_LABEL,
  MEDIO_PAGO_LABEL,
  ADICIONALES_OPTIONS,
  ADICIONAL_LABEL,
} from "@/lib/constants";

function parseIsoDateUtc(str) {
  if (!str || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return null;
  const [y, m, d] = str.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function getPeriodRange(periodo, desde, hasta) {
  const todayStr = getTodayCL();
  const [y, m, d] = todayStr.split("-").map(Number);
  const todayUtc = new Date(Date.UTC(y, m - 1, d));

  if (periodo === "personalizado") {
    const start = parseIsoDateUtc(desde);
    const end = parseIsoDateUtc(hasta);
    if (start && end && start <= end) {
      const diffDays = Math.round((end - start) / 86400000) + 1;
      const prevEnd = new Date(start);
      prevEnd.setUTCDate(prevEnd.getUTCDate() - 1);
      const prevStart = new Date(prevEnd);
      prevStart.setUTCDate(prevStart.getUTCDate() - (diffDays - 1));
      return {
        start,
        end,
        prevStart,
        prevEnd,
        granularity: diffDays > 65 ? "month" : "day",
      };
    }
  }

  switch (periodo) {
    case "hoy": {
      const prev = new Date(todayUtc);
      prev.setUTCDate(prev.getUTCDate() - 1);
      return { start: todayUtc, end: todayUtc, prevStart: prev, prevEnd: prev, granularity: "day" };
    }
    case "7d": {
      const start = new Date(todayUtc);
      start.setUTCDate(start.getUTCDate() - 6);
      const prevEnd = new Date(start);
      prevEnd.setUTCDate(prevEnd.getUTCDate() - 1);
      const prevStart = new Date(prevEnd);
      prevStart.setUTCDate(prevStart.getUTCDate() - 6);
      return { start, end: todayUtc, prevStart, prevEnd, granularity: "day" };
    }
    case "30d": {
      const start = new Date(todayUtc);
      start.setUTCDate(start.getUTCDate() - 29);
      const prevEnd = new Date(start);
      prevEnd.setUTCDate(prevEnd.getUTCDate() - 1);
      const prevStart = new Date(prevEnd);
      prevStart.setUTCDate(prevStart.getUTCDate() - 29);
      return { start, end: todayUtc, prevStart, prevEnd, granularity: "day" };
    }
    case "mes": {
      const start = new Date(Date.UTC(y, m - 1, 1));
      const end = new Date(Date.UTC(y, m, 0));
      const prevStart = new Date(Date.UTC(y, m - 2, 1));
      const prevEnd = new Date(Date.UTC(y, m - 1, 0));
      return { start, end, prevStart, prevEnd, granularity: "day" };
    }
    case "anio": {
      const start = new Date(Date.UTC(y, 0, 1));
      const end = new Date(Date.UTC(y, 11, 31));
      const prevStart = new Date(Date.UTC(y - 1, 0, 1));
      const prevEnd = new Date(Date.UTC(y - 1, 11, 31));
      return { start, end, prevStart, prevEnd, granularity: "month" };
    }
    case "todo":
    default:
      return { start: null, end: null, prevStart: null, prevEnd: null, granularity: "month" };
  }
}

function calcDeltaPct(current, previous) {
  if (previous === null || previous === undefined) return null;
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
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
  desde = "",
  hasta = "",
} = {}) {
  const prisma = getPrisma();
  const { start, end, prevStart, prevEnd, granularity } = getPeriodRange(
    periodo,
    desde,
    hasta
  );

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

  const prevWhere =
    prevStart && prevEnd
      ? {
          estado: "ACTIVA",
          fecha: { gte: prevStart, lte: prevEnd },
          ...(usuarioId && usuarioId !== "todos"
            ? { creadoPorId: usuarioId }
            : {}),
        }
      : null;

  const [actas, totalAnuladas, anuladasByUser, usuarios, ultimasActasRaw, prevAgg] =
    await Promise.all([
      prisma.acta.findMany({
        where: baseWhere,
        select: {
          id: true,
          folio: true,
          fecha: true,
          especie: true,
          genero: true,
          raza: true,
          retiroEnVeterinaria: true,
          veterinariaNombre: true,
          pesoKg: true,
          valorServicio: true,
          adicionales: true,
          tipoServicio: true,
          estadoOperativo: true,
          estadoPago: true,
          medioPago: true,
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
      prisma.acta.groupBy({
        by: ["creadoPorId"],
        where: { ...allWhere, estado: "ANULADA" },
        _count: { id: true },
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
      prevWhere
        ? Promise.all([
            prisma.acta.aggregate({
              where: prevWhere,
              _count: { id: true },
              _sum: { valorServicio: true },
            }),
            prisma.acta.count({
              where: { ...prevWhere, retiroEnVeterinaria: true },
            }),
          ])
        : Promise.resolve(null),
    ]);

  const totalActas = actas.length;
  const ingresosCremaciones = actas.reduce(
    (sum, a) => sum + Number(a.valorServicio || 0),
    0
  );
  const ingresosAdicionales = actas.reduce((sum, a) => {
    if (!Array.isArray(a.adicionales)) return sum;
    return (
      sum +
      a.adicionales.reduce((s, item) => {
        const val = Number(item?.valor || 0);
        return s + (Number.isFinite(val) ? val : 0);
      }, 0)
    );
  }, 0);
  const ingresosTotales = ingresosCremaciones + ingresosAdicionales;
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

  // Comparativa con período anterior
  const prevTotalActas = prevAgg ? prevAgg[0]._count.id || 0 : null;
  const prevIngresos = prevAgg ? Number(prevAgg[0]._sum.valorServicio || 0) : null;
  const prevTicketPromedio =
    prevAgg && prevTotalActas > 0
      ? Math.round(prevIngresos / prevTotalActas)
      : prevAgg
      ? 0
      : null;
  const prevRetirosVet = prevAgg ? prevAgg[1] || 0 : null;
  const prevPctRetirosVet =
    prevAgg && prevTotalActas > 0
      ? Math.round((prevRetirosVet / prevTotalActas) * 100)
      : prevAgg
      ? 0
      : null;

  const totalConAnuladas = totalActas + totalAnuladas;
  const tasaAnulacion =
    totalConAnuladas > 0
      ? Math.round((totalAnuladas / totalConAnuladas) * 1000) / 10
      : 0;

  const anuladasMap = new Map(
    anuladasByUser.map((row) => [row.creadoPorId, row._count.id || 0])
  );

  // Por usuario creador (receptor)
  const userMap = new Map();
  for (const a of actas) {
    const uid = a.creadoPorId;
    if (!userMap.has(uid)) {
      userMap.set(uid, {
        id: uid,
        nombre: a.creadoPor?.nombre || a.receptorNombre || "Sin asignar",
        actas: 0,
        anuladas: anuladasMap.get(uid) || 0,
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

  // Distribución por rango de peso
  const pesoBuckets = [
    { key: "lt5", label: "< 5 kg", min: 0, max: 5, actas: 0 },
    { key: "5a15", label: "5–15 kg", min: 5, max: 15, actas: 0 },
    { key: "15a30", label: "15–30 kg", min: 15, max: 30, actas: 0 },
    { key: "gt30", label: "> 30 kg", min: 30, max: Infinity, actas: 0 },
    { key: "sin", label: "Sin peso", min: null, max: null, actas: 0 },
  ];
  for (const a of actas) {
    const p = a.pesoKg !== null ? Number(a.pesoKg) : null;
    if (p === null || Number.isNaN(p) || p <= 0) {
      pesoBuckets[4].actas += 1;
    } else if (p < 5) {
      pesoBuckets[0].actas += 1;
    } else if (p < 15) {
      pesoBuckets[1].actas += 1;
    } else if (p < 30) {
      pesoBuckets[2].actas += 1;
    } else {
      pesoBuckets[3].actas += 1;
    }
  }
  const porPeso = pesoBuckets.map((b) => ({
    key: b.key,
    label: b.label,
    actas: b.actas,
    porcentaje: totalActas > 0 ? Math.round((b.actas / totalActas) * 100) : 0,
  }));

  // Distribución por día de la semana (Lun = 0 ... Dom = 6)
  const diasLabels = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
  const diasCounts = [0, 0, 0, 0, 0, 0, 0];
  for (const a of actas) {
    const dateStr = toDateInputValue(a.fecha);
    const [yy, mm, dd] = dateStr.split("-").map(Number);
    const utcDay = new Date(Date.UTC(yy, mm - 1, dd)).getUTCDay(); // 0=Dom, 1=Lun
    const idx = utcDay === 0 ? 6 : utcDay - 1;
    diasCounts[idx] += 1;
  }
  const porDiaSemana = diasLabels.map((label, i) => ({
    label,
    actas: diasCounts[i],
  }));

  // Top razas
  const razaMap = new Map();
  for (const a of actas) {
    const rawRaza = (a.raza || "").trim();
    if (!rawRaza) continue;
    const normKey = rawRaza.toUpperCase();
    if (!razaMap.has(normKey)) {
      razaMap.set(normKey, { nombre: rawRaza, actas: 0 });
    }
    razaMap.get(normKey).actas += 1;
  }
  const topRazas = Array.from(razaMap.values())
    .sort((a, b) => b.actas - a.actas)
    .slice(0, 6);

  // Por tipo de servicio
  const servicioCounts = { INDIVIDUAL: 0, COMUNITARIO: 0 };
  const servicioIngresos = { INDIVIDUAL: 0, COMUNITARIO: 0 };
  for (const a of actas) {
    const key = a.tipoServicio || "INDIVIDUAL";
    servicioCounts[key] = (servicioCounts[key] || 0) + 1;
    servicioIngresos[key] =
      (servicioIngresos[key] || 0) + Number(a.valorServicio || 0);
  }
  const porTipoServicio = ["INDIVIDUAL", "COMUNITARIO"].map((key) => ({
    key,
    name: TIPO_SERVICIO_LABEL[key] || key,
    value: servicioCounts[key] || 0,
    ingresos: servicioIngresos[key] || 0,
    porcentaje:
      totalActas > 0
        ? Math.round(((servicioCounts[key] || 0) / totalActas) * 100)
        : 0,
  }));

  // Por estado operativo
  const opOrder = ["RECIBIDA", "EN_CREMACION", "LISTA_PARA_ENTREGA", "ENTREGADA"];
  const opCounts = {};
  for (const a of actas) {
    const key = a.estadoOperativo || "RECIBIDA";
    opCounts[key] = (opCounts[key] || 0) + 1;
  }
  const porEstadoOperativo = opOrder.map((key) => ({
    key,
    name: ESTADO_OPERATIVO_LABEL[key] || key,
    value: opCounts[key] || 0,
    porcentaje:
      totalActas > 0
        ? Math.round(((opCounts[key] || 0) / totalActas) * 100)
        : 0,
  }));

  // Por estado de pago
  const pagoCounts = { PAGADO: 0, PENDIENTE: 0 };
  const pagoMontos = { PAGADO: 0, PENDIENTE: 0 };
  for (const a of actas) {
    const key = a.estadoPago || "PENDIENTE";
    pagoCounts[key] = (pagoCounts[key] || 0) + 1;
    pagoMontos[key] = (pagoMontos[key] || 0) + Number(a.valorServicio || 0);
  }
  const porEstadoPago = ["PAGADO", "PENDIENTE"].map((key) => ({
    key,
    name: ESTADO_PAGO_LABEL[key] || key,
    value: pagoCounts[key] || 0,
    monto: pagoMontos[key] || 0,
    porcentaje:
      totalActas > 0
        ? Math.round(((pagoCounts[key] || 0) / totalActas) * 100)
        : 0,
  }));

  // Por medio de pago
  const medioMap = new Map();
  for (const a of actas) {
    const key = a.medioPago || "NO_SPEC";
    if (!medioMap.has(key)) {
      medioMap.set(key, {
        key,
        name: key === "NO_SPEC" ? "Sin especificar" : MEDIO_PAGO_LABEL[key] || key,
        value: 0,
        monto: 0,
      });
    }
    const entry = medioMap.get(key);
    entry.value += 1;
    entry.monto += Number(a.valorServicio || 0);
  }
  const porMedioPago = Array.from(medioMap.values()).sort(
    (a, b) => b.value - a.value
  );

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

  // Gastos / Egresos en el mismo período (defensivo si la tabla aún no existe)
  let egresos = {
    totalGastos: 0,
    cantidadGastos: 0,
    utilidadNeta: ingresosTotales,
    margenPct: ingresosTotales > 0 ? 100 : 0,
    porCategoria: [],
    porSubcategoria: [],
  };

  try {
    const gastosWhere = start && end ? { fecha: { gte: start, lte: end } } : {};
    const gastosRows = await prisma.gasto.findMany({
      where: gastosWhere,
      select: {
        id: true,
        monto: true,
        categoriaId: true,
        subcategoriaId: true,
        categoria: { select: { id: true, nombre: true, color: true } },
        subcategoria: { select: { id: true, nombre: true } },
      },
    });

    const totalGastos = gastosRows.reduce(
      (sum, g) => sum + Number(g.monto || 0),
      0
    );
    const utilidadNeta = ingresosTotales - totalGastos;
    const margenPct =
      ingresosTotales > 0
        ? Math.round((utilidadNeta / ingresosTotales) * 100)
        : 0;

    const gCatMap = new Map();
    const gSubMap = new Map();
    for (const g of gastosRows) {
      const m = Number(g.monto || 0);
      if (!gCatMap.has(g.categoriaId)) {
        gCatMap.set(g.categoriaId, {
          id: g.categoriaId,
          nombre: g.categoria?.nombre || "Sin categoría",
          color: g.categoria?.color || "#7C6F64",
          monto: 0,
          cantidad: 0,
        });
      }
      const cEntry = gCatMap.get(g.categoriaId);
      cEntry.monto += m;
      cEntry.cantidad += 1;

      if (g.subcategoriaId) {
        if (!gSubMap.has(g.subcategoriaId)) {
          gSubMap.set(g.subcategoriaId, {
            id: g.subcategoriaId,
            nombre: g.subcategoria?.nombre || "Sin nombre",
            categoriaNombre: g.categoria?.nombre || "",
            color: g.categoria?.color || "#C9932B",
            monto: 0,
            cantidad: 0,
          });
        }
        const sEntry = gSubMap.get(g.subcategoriaId);
        sEntry.monto += m;
        sEntry.cantidad += 1;
      }
    }

    egresos = {
      totalGastos,
      cantidadGastos: gastosRows.length,
      utilidadNeta,
      margenPct,
      porCategoria: Array.from(gCatMap.values())
        .map((item) => ({
          ...item,
          porcentaje:
            totalGastos > 0 ? Math.round((item.monto / totalGastos) * 100) : 0,
        }))
        .sort((a, b) => b.monto - a.monto),
      porSubcategoria: Array.from(gSubMap.values())
        .map((item) => ({
          ...item,
          porcentaje:
            totalGastos > 0 ? Math.round((item.monto / totalGastos) * 100) : 0,
        }))
        .sort((a, b) => b.monto - a.monto),
    };
  } catch {
    // Si aún no se ejecutó `prisma db push` para las tablas de gastos, no bloquea el dashboard
  }

  // Estadísticas de adicionales vendidos (dinámicos desde BD con fallback)
  let baseTiposAdicional = ADICIONALES_OPTIONS.map((opt) => ({
    clave: opt.value,
    nombre: ADICIONAL_LABEL[opt.value] || opt.label,
  }));
  try {
    const dbTipos = await prisma.tipoAdicional.findMany({
      orderBy: [{ orden: "asc" }, { nombre: "asc" }],
      select: { clave: true, nombre: true },
    });
    if (dbTipos.length > 0) {
      baseTiposAdicional = dbTipos;
    }
  } catch {
    // Si aún no se ejecutó `prisma db push`, usa la lista por defecto
  }

  const adicMap = new Map(
    baseTiposAdicional.map((opt) => [
      opt.clave,
      {
        tipo: opt.clave,
        nombre: opt.nombre,
        cantidad: 0,
        monto: 0,
      },
    ])
  );
  let totalAdicionalesCantidad = 0;
  let totalAdicionalesMonto = 0;
  for (const a of actas) {
    if (!Array.isArray(a.adicionales)) continue;
    for (const item of a.adicionales) {
      if (!item?.tipo) continue;
      if (!adicMap.has(item.tipo)) {
        adicMap.set(item.tipo, {
          tipo: item.tipo,
          nombre: ADICIONAL_LABEL[item.tipo] || item.tipo,
          cantidad: 0,
          monto: 0,
        });
      }
      const entry = adicMap.get(item.tipo);
      const val = Number(item.valor || 0);
      entry.cantidad += 1;
      entry.monto += Number.isFinite(val) ? val : 0;
      totalAdicionalesCantidad += 1;
      totalAdicionalesMonto += Number.isFinite(val) ? val : 0;
    }
  }
  const adicionalesVendidos = {
    totalCantidad: totalAdicionalesCantidad,
    totalMonto: totalAdicionalesMonto,
    porTipo: Array.from(adicMap.values()).map((item) => ({
      ...item,
      porcentaje:
        totalAdicionalesCantidad > 0
          ? Math.round((item.cantidad / totalAdicionalesCantidad) * 100)
          : 0,
    })),
  };

  return {
    periodo,
    usuarioId,
    desde,
    hasta,
    kpis: {
      totalActas,
      totalAnuladas,
      tasaAnulacion,
      ingresosCremaciones,
      ingresosAdicionales,
      ingresosTotales,
      ticketPromedio,
      totalRetirosVet,
      porcentajeRetirosVet,
      pesoPromedio,
    },
    comparativa: {
      totalActas: calcDeltaPct(totalActas, prevTotalActas),
      ingresosTotales: calcDeltaPct(ingresosTotales, prevIngresos),
      ticketPromedio: calcDeltaPct(ticketPromedio, prevTicketPromedio),
      porcentajeRetirosVet:
        prevPctRetirosVet !== null
          ? porcentajeRetirosVet - prevPctRetirosVet
          : null,
    },
    serieTemporal,
    porEspecie,
    porGenero,
    porPeso,
    porDiaSemana,
    topRazas,
    porTipoServicio,
    porEstadoOperativo,
    porEstadoPago,
    porMedioPago,
    porUsuario,
    topVeterinarias,
    usuarios,
    ultimasActas,
    egresos,
    adicionalesVendidos,
  };
}
