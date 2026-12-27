import { getPrisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { actaSchema, formatZodError } from "@/lib/validators";
import { parseDateOnly } from "@/lib/formatters";
import { buildActasWhere, getNextFolio, serializeActa } from "@/lib/actas";
import { registrarAuditoria } from "@/lib/auditoria";

export async function GET(request) {
  const { error } = await requireApiSession();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const page = Math.max(1, Number(searchParams.get("page") || 1));
  const pageSize = Math.min(
    50,
    Math.max(1, Number(searchParams.get("pageSize") || 15))
  );

  const where = buildActasWhere({
    search: searchParams.get("search") || "",
    especie: searchParams.get("especie") || "",
    genero: searchParams.get("genero") || "",
    estado: searchParams.get("estado") || "",
    retiro: searchParams.get("retiro") || "",
    usuarioId: searchParams.get("usuarioId") || "",
    desde: searchParams.get("desde") || "",
    hasta: searchParams.get("hasta") || "",
  });

  try {
    const prisma = getPrisma();
    const [total, items] = await Promise.all([
      prisma.acta.count({ where }),
      prisma.acta.findMany({
        where,
        orderBy: [{ fecha: "desc" }, { folio: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          creadoPor: {
            select: { id: true, nombre: true, email: true, rol: true },
          },
        },
      }),
    ]);

    return Response.json({
      items: items.map(serializeActa),
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (err) {
    console.error("Error listando actas:", err);
    return Response.json(
      { error: "No se pudieron cargar las actas." },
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

  const parsed = actaSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "Revisa los campos obligatorios del acta.",
        fields: formatZodError(parsed.error),
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const prisma = getPrisma();

  const basePayload = {
    fecha: parseDateOnly(data.fecha),
    hora: data.hora,
    estado: "ACTIVA",
    clienteNombre: data.clienteNombre,
    clienteDireccion: data.clienteDireccion || null,
    clienteTelefono: data.clienteTelefono,
    clienteCorreo: data.clienteCorreo || null,
    retiroEnVeterinaria: Boolean(data.retiroEnVeterinaria),
    veterinariaNombre: data.retiroEnVeterinaria
      ? data.veterinariaNombre || null
      : null,
    veterinariaId:
      data.retiroEnVeterinaria && data.veterinariaId
        ? data.veterinariaId
        : null,
    tipoServicio: data.tipoServicio || "INDIVIDUAL",
    estadoOperativo: data.estadoOperativo || "RECIBIDA",
    medioPago: data.medioPago || null,
    estadoPago: data.estadoPago || "PENDIENTE",
    canalLlegada: data.canalLlegada || null,
    mascotaNombre: data.mascotaNombre,
    especie: data.especie,
    especieOtro: data.especie === "OTRO" ? data.especieOtro || null : null,
    genero: data.genero,
    raza: data.raza || null,
    fechaNacimiento: parseDateOnly(data.fechaNacimiento),
    fechaFallecimiento: parseDateOnly(data.fechaFallecimiento),
    edadTexto: data.edadTexto || null,
    pesoKg: data.pesoKg !== null ? data.pesoKg : null,
    valorServicio: Math.round(data.valorServicio),
    adicionales: data.adicionales || [],
    observaciones: data.observaciones || null,
    firmaCliente: data.firmaCliente || null,
    firmaReceptor: data.firmaReceptor || null,
    receptorNombre: user.nombre,
    creadoPorId: user.id,
  };

  // Reintentos automáticos ante posible colisión de folio concurrente desde 2 teléfonos
  const useCustomFolio = data.folio !== undefined;
  const maxAttempts = useCustomFolio ? 1 : 4;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    try {
      const folio = useCustomFolio ? data.folio : await getNextFolio();
      const created = await prisma.acta.create({
        data: {
          ...basePayload,
          folio,
        },
        include: {
          creadoPor: {
            select: { id: true, nombre: true, email: true, rol: true },
          },
        },
      });
      await registrarAuditoria({
        entidad: "Acta",
        entidadId: created.id,
        accion: "CREADA",
        detalle: {
          folio: created.folio,
          mascotaNombre: created.mascotaNombre,
          valorServicio: created.valorServicio,
          tipoServicio: created.tipoServicio,
        },
        usuarioId: user.id,
        actaId: created.id,
      });
      return Response.json({ acta: serializeActa(created) }, { status: 201 });
    } catch (err) {
      if (err?.code === "P2002") {
        if (useCustomFolio) {
          return Response.json(
            { error: `El folio N°${data.folio} ya existe en el sistema.` },
            { status: 409 }
          );
        }
        continue;
      }
      console.error("Error creando acta:", err);
      return Response.json(
        { error: "No se pudo guardar el acta. Intenta nuevamente." },
        { status: 500 }
      );
    }
  }

  return Response.json(
    { error: "No se pudo asignar un folio único. Intenta nuevamente." },
    { status: 409 }
  );
}
