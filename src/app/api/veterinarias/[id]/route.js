import { z } from "zod";
import { getPrisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { formatZodError } from "@/lib/validators";

const updateVeterinariaSchema = z.object({
  nombre: z.string().trim().min(2, "El nombre es obligatorio").max(160).optional(),
  telefono: z.string().trim().max(40).optional().or(z.literal("")),
  direccion: z.string().trim().max(240).optional().or(z.literal("")),
  correo: z
    .string()
    .trim()
    .email("Correo inválido")
    .optional()
    .or(z.literal("")),
  contacto: z.string().trim().max(120).optional().or(z.literal("")),
  activa: z.boolean().optional(),
});

export async function PATCH(request, context) {
  const { error } = await requireApiSession();
  if (error) return error;

  const { id } = await context.params;
  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = updateVeterinariaSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "Revisa los campos de la veterinaria.",
        fields: formatZodError(parsed.error),
      },
      { status: 400 }
    );
  }

  const data = parsed.data;
  try {
    const prisma = getPrisma();
    const updated = await prisma.veterinaria.update({
      where: { id },
      data: {
        ...(data.nombre !== undefined ? { nombre: data.nombre } : {}),
        ...(data.telefono !== undefined ? { telefono: data.telefono || null } : {}),
        ...(data.direccion !== undefined ? { direccion: data.direccion || null } : {}),
        ...(data.correo !== undefined ? { correo: data.correo || null } : {}),
        ...(data.contacto !== undefined ? { contacto: data.contacto || null } : {}),
        ...(data.activa !== undefined ? { activa: data.activa } : {}),
      },
      include: {
        _count: { select: { actas: true } },
      },
    });
    return Response.json({ veterinaria: updated });
  } catch (err) {
    if (err?.code === "P2002") {
      return Response.json(
        { error: "Ya existe una veterinaria con ese nombre." },
        { status: 409 }
      );
    }
    console.error("Error actualizando veterinaria:", err);
    return Response.json(
      { error: "No se pudo actualizar la veterinaria." },
      { status: 500 }
    );
  }
}

export async function DELETE(request, context) {
  const { error } = await requireApiSession();
  if (error) return error;

  const { id } = await context.params;
  try {
    const prisma = getPrisma();
    await prisma.veterinaria.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (err) {
    console.error("Error eliminando veterinaria:", err);
    return Response.json(
      { error: "No se pudo eliminar la veterinaria." },
      { status: 500 }
    );
  }
}
