import { getPrisma } from "@/lib/prisma";

/**
 * Registra una acción en la tabla de auditoría sin interrumpir el flujo principal.
 */
export async function registrarAuditoria({
  entidad = "Acta",
  entidadId,
  accion,
  detalle = null,
  usuarioId,
  actaId = null,
}) {
  if (!usuarioId || !entidadId || !accion) return;
  try {
    const prisma = getPrisma();
    await prisma.auditoria.create({
      data: {
        entidad,
        entidadId,
        accion,
        detalle,
        usuarioId,
        actaId,
      },
    });
  } catch (err) {
    console.error("Error registrando auditoría:", err);
  }
}

