import { getPrisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { actaSchema, formatZodError } from "@/lib/validators";
import { parseDateOnly } from "@/lib/formatters";
import { serializeActa } from "@/lib/actas";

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
        observaciones: data.observaciones || null,
        firmaCliente:
          data.firmaCliente !== undefined
            ? data.firmaCliente || null
            : existing.firmaCliente,
        firmaReceptor:
          data.firmaReceptor !== undefined
            ? data.firmaReceptor || null
            : existing.firmaReceptor,
        receptorNombre: data.receptorNombre?.trim() || existing.receptorNombre,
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

  return Response.json({ acta: serializeActa(updated) });
}
