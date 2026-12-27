import { getPrisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { actaSchema, formatZodError } from "@/lib/validators";
import { parseDateOnly } from "@/lib/formatters";
import { serializeActa } from "@/lib/actas";
import { registrarAuditoria } from "@/lib/auditoria";

export async function GET(request, context) {
  const { error } = await requireApiSession();
  if (error) return error;

  const { id } = await context.params;
  try {
    const prisma = getPrisma();
    const acta = await prisma.acta.findUnique({
      where: { id },
      include: {
        creadoPor: {
          select: { id: true, nombre: true, email: true, rol: true },
        },
        actualizadoPor: {
          select: { id: true, nombre: true },
        },
      },
    });

    if (!acta) {
      return Response.json({ error: "Acta no encontrada." }, { status: 404 });
    }

    return Response.json({ acta: serializeActa(acta) });
  } catch (err) {
    console.error("Error obteniendo acta:", err);
    return Response.json(
      { error: "Error al obtener el acta." },
      { status: 500 }
    );
  }
}

export async function PATCH(request, context) {
  const { user, error } = await requireApiSession();
  if (error) return error;

  const { id } = await context.params;
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const prisma = getPrisma();
  const existing = await prisma.acta.findUnique({ where: { id } });
  if (!existing) {
    return Response.json({ error: "Acta no encontrada." }, { status: 404 });
  }

  if (user.rol !== "ADMIN" && existing.creadoPorId !== user.id) {
    return Response.json(
      { error: "Solo el creador o un administrador puede modificar esta acta." },
      { status: 403 }
    );
  }

  // Acción rápida: anular o reactivar
  if (body?.action === "toggleEstado") {
    const nextEstado = body.estado === "ANULADA" ? "ANULADA" : "ACTIVA";
    const updated = await prisma.acta.update({
      where: { id },
      data: {
        estado: nextEstado,
        actualizadoPorId: user.id,
      },
      include: {
        creadoPor: {
          select: { id: true, nombre: true, email: true, rol: true },
        },
        actualizadoPor: {
          select: { id: true, nombre: true },
        },
      },
    });
    await registrarAuditoria({
      entidad: "Acta",
      entidadId: id,
      accion: nextEstado === "ANULADA" ? "ANULADA" : "REACTIVADA",
      detalle: { folio: existing.folio, estadoAnterior: existing.estado, estadoNuevo: nextEstado },
      usuarioId: user.id,
      actaId: id,
    });
    return Response.json({ acta: serializeActa(updated) });
  }

  // Acción rápida: actualizar estado operativo
  if (body?.action === "updateOperativo") {
    const valid = ["RECIBIDA", "EN_CREMACION", "LISTA_PARA_ENTREGA", "ENTREGADA"];
    if (!valid.includes(body.estadoOperativo)) {
      return Response.json({ error: "Estado operativo inválido." }, { status: 400 });
    }
    const updated = await prisma.acta.update({
      where: { id },
      data: {
        estadoOperativo: body.estadoOperativo,
        fechaEntrega:
          body.estadoOperativo === "ENTREGADA"
            ? existing.fechaEntrega || new Date()
            : existing.fechaEntrega,
        actualizadoPorId: user.id,
      },
      include: {
        creadoPor: {
          select: { id: true, nombre: true, email: true, rol: true },
        },
        actualizadoPor: {
          select: { id: true, nombre: true },
        },
      },
    });
    await registrarAuditoria({
      entidad: "Acta",
      entidadId: id,
      accion: "ESTADO_OPERATIVO",
      detalle: {
        folio: existing.folio,
        anterior: existing.estadoOperativo,
        nuevo: body.estadoOperativo,
      },
      usuarioId: user.id,
      actaId: id,
    });
    return Response.json({ acta: serializeActa(updated) });
  }

  // Acción rápida: actualizar estado/medio de pago
  if (body?.action === "updatePago") {
    const validPago = ["PENDIENTE", "PAGADO"];
    const validMedio = ["EFECTIVO", "TRANSFERENCIA", "TARJETA", "OTRO", null, ""];
    if (!validPago.includes(body.estadoPago)) {
      return Response.json({ error: "Estado de pago inválido." }, { status: 400 });
    }
    if (body.medioPago !== undefined && !validMedio.includes(body.medioPago)) {
      return Response.json({ error: "Medio de pago inválido." }, { status: 400 });
    }
    const updated = await prisma.acta.update({
      where: { id },
      data: {
        estadoPago: body.estadoPago,
        ...(body.medioPago !== undefined
          ? { medioPago: body.medioPago || null }
          : {}),
        actualizadoPorId: user.id,
      },
      include: {
        creadoPor: {
          select: { id: true, nombre: true, email: true, rol: true },
        },
        actualizadoPor: {
          select: { id: true, nombre: true },
        },
      },
    });
    await registrarAuditoria({
      entidad: "Acta",
      entidadId: id,
      accion: "PAGO_ACTUALIZADO",
      detalle: {
        folio: existing.folio,
        estadoPago: body.estadoPago,
        medioPago: body.medioPago ?? existing.medioPago,
      },
      usuarioId: user.id,
      actaId: id,
    });
    return Response.json({ acta: serializeActa(updated) });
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

  try {
    const updated = await prisma.acta.update({
      where: { id },
      data: {
        fecha: parseDateOnly(data.fecha),
        hora: data.hora,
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
        tipoServicio: data.tipoServicio || existing.tipoServicio,
        estadoOperativo: data.estadoOperativo || existing.estadoOperativo,
        medioPago:
          data.medioPago !== undefined
            ? data.medioPago || null
            : existing.medioPago,
        estadoPago: data.estadoPago || existing.estadoPago,
        canalLlegada:
          data.canalLlegada !== undefined
            ? data.canalLlegada || null
            : existing.canalLlegada,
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
        firmaCliente:
          data.firmaCliente !== undefined
            ? data.firmaCliente || null
            : existing.firmaCliente,
        firmaReceptor:
          data.firmaReceptor !== undefined
            ? data.firmaReceptor || null
            : existing.firmaReceptor,
        receptorNombre: existing.receptorNombre,
        actualizadoPorId: user.id,
      },
      include: {
        creadoPor: {
          select: { id: true, nombre: true, email: true, rol: true },
        },
        actualizadoPor: {
          select: { id: true, nombre: true },
        },
      },
    });

    return Response.json({ acta: serializeActa(updated) });
  } catch (err) {
    console.error("Error actualizando acta:", err);
    return Response.json(
      { error: "No se pudo actualizar el acta." },
      { status: 500 }
    );
  }
}

export async function DELETE(request, context) {
  const { user, error } = await requireApiSession();
  if (error) return error;

  const { id } = await context.params;
  const prisma = getPrisma();
  const existing = await prisma.acta.findUnique({ where: { id } });
  if (!existing) {
    return Response.json({ error: "Acta no encontrada." }, { status: 404 });
  }

  if (user.rol !== "ADMIN" && existing.creadoPorId !== user.id) {
    return Response.json(
      { error: "No tienes permisos para anular esta acta." },
      { status: 403 }
    );
  }

  const updated = await prisma.acta.update({
    where: { id },
    data: { estado: "ANULADA", actualizadoPorId: user.id },
  });

  await registrarAuditoria({
    entidad: "Acta",
    entidadId: id,
    accion: "ANULADA",
    detalle: { folio: existing.folio, via: "DELETE" },
    usuarioId: user.id,
    actaId: id,
  });

  return Response.json({ acta: serializeActa(updated) });
}
