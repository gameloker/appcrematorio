import { getPrisma } from "@/lib/prisma";
import { DEFAULT_FOLIO_INICIAL } from "@/lib/constants";
import { toDateInputValue } from "@/lib/formatters";

export function serializeActa(acta) {
  if (!acta) return null;
  return {
    id: acta.id,
    folio: acta.folio,
    fecha: toDateInputValue(acta.fecha),
    hora: acta.hora,
    estado: acta.estado,
    clienteNombre: acta.clienteNombre,
    clienteDireccion: acta.clienteDireccion || "",
    clienteTelefono: acta.clienteTelefono,
    clienteCorreo: acta.clienteCorreo || "",
    retiroEnVeterinaria: acta.retiroEnVeterinaria,
    veterinariaNombre: acta.veterinariaNombre || "",
    veterinariaId: acta.veterinariaId || null,
    tipoServicio: acta.tipoServicio || "INDIVIDUAL",
    estadoOperativo: acta.estadoOperativo || "RECIBIDA",
    medioPago: acta.medioPago || "",
    estadoPago: acta.estadoPago || "PENDIENTE",
    canalLlegada: acta.canalLlegada || "",
    fechaEntrega: acta.fechaEntrega?.toISOString?.() || acta.fechaEntrega || null,
    mascotaNombre: acta.mascotaNombre,
    especie: acta.especie,
    especieOtro: acta.especieOtro || "",
    genero: acta.genero,
    raza: acta.raza || "",
    fechaNacimiento: toDateInputValue(acta.fechaNacimiento),
    fechaFallecimiento: toDateInputValue(acta.fechaFallecimiento),
    edadTexto: acta.edadTexto || "",
    pesoKg:
      acta.pesoKg !== null && acta.pesoKg !== undefined
        ? Number(acta.pesoKg)
        : null,
    valorServicio: Number(acta.valorServicio),
    adicionales: Array.isArray(acta.adicionales) ? acta.adicionales : [],
    observaciones: acta.observaciones || "",
    firmaCliente: acta.firmaCliente || null,
    firmaReceptor: acta.firmaReceptor || null,
    receptorNombre: acta.receptorNombre,
    creadoPorId: acta.creadoPorId,
    creadoPor: acta.creadoPor
      ? {
          id: acta.creadoPor.id,
          nombre: acta.creadoPor.nombre,
          email: acta.creadoPor.email,
          rol: acta.creadoPor.rol,
        }
      : null,
    actualizadoPor: acta.actualizadoPor
      ? {
          id: acta.actualizadoPor.id,
          nombre: acta.actualizadoPor.nombre,
        }
      : null,
    createdAt: acta.createdAt?.toISOString?.() || acta.createdAt,
    updatedAt: acta.updatedAt?.toISOString?.() || acta.updatedAt,
  };
}

export async function getNextFolio() {
  const prisma = getPrisma();
  const last = await prisma.acta.findFirst({
    orderBy: { folio: "desc" },
    select: { folio: true },
  });
  return last ? last.folio + 1 : DEFAULT_FOLIO_INICIAL;
}

export async function getVeterinariasSugeridas() {
  const prisma = getPrisma();
  const catalogo = await prisma.veterinaria.findMany({
    where: { activa: true },
    orderBy: { nombre: "asc" },
    select: { nombre: true },
  });

  if (catalogo.length > 0) {
    return catalogo.map((v) => v.nombre.trim()).filter(Boolean);
  }

  const rows = await prisma.acta.groupBy({
    by: ["veterinariaNombre"],
    where: {
      retiroEnVeterinaria: true,
      veterinariaNombre: { not: null },
    },
    _count: { id: true },
    orderBy: { _count: { id: "desc" } },
    take: 25,
  });

  return rows
    .map((r) => r.veterinariaNombre?.trim())
    .filter(Boolean);
}

export function buildActasWhere({
  search = "",
  especie = "",
  genero = "",
  estado = "",
  retiro = "",
  usuarioId = "",
  desde = "",
  hasta = "",
} = {}) {
  const where = {};

  if (especie && ["CANINO", "FELINO", "OTRO"].includes(especie)) {
    where.especie = especie;
  }
  if (genero && ["MACHO", "HEMBRA"].includes(genero)) {
    where.genero = genero;
  }
  if (estado && ["ACTIVA", "ANULADA"].includes(estado)) {
    where.estado = estado;
  }
  if (retiro === "si") {
    where.retiroEnVeterinaria = true;
  } else if (retiro === "no") {
    where.retiroEnVeterinaria = false;
  }
  if (usuarioId && usuarioId !== "todos") {
    where.creadoPorId = usuarioId;
  }

  if (desde || hasta) {
    where.fecha = {};
    if (desde && /^\d{4}-\d{2}-\d{2}$/.test(desde)) {
      where.fecha.gte = new Date(`${desde}T00:00:00.000Z`);
    }
    if (hasta && /^\d{4}-\d{2}-\d{2}$/.test(hasta)) {
      where.fecha.lte = new Date(`${hasta}T00:00:00.000Z`);
    }
  }

  const trimmed = search.trim();
  if (trimmed) {
    const numeric = Number(trimmed.replace(/^0+/, "") || "0");
    const or = [
      { mascotaNombre: { contains: trimmed, mode: "insensitive" } },
      { clienteNombre: { contains: trimmed, mode: "insensitive" } },
      { clienteTelefono: { contains: trimmed, mode: "insensitive" } },
      { veterinariaNombre: { contains: trimmed, mode: "insensitive" } },
      { raza: { contains: trimmed, mode: "insensitive" } },
      { receptorNombre: { contains: trimmed, mode: "insensitive" } },
    ];
    if (/^\d+$/.test(trimmed) && numeric > 0) {
      or.push({ folio: numeric });
    }
    where.OR = or;
  }

  return where;
}
