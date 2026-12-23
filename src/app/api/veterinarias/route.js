import { z } from "zod";
import { getPrisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { registrarAuditoria } from "@/lib/auditoria";
import { formatZodError } from "@/lib/validators";

const veterinariaSchema = z.object({
  nombre: z.string().trim().min(2, "El nombre es obligatorio").max(160),
  telefono: z.string().trim().max(40).optional().or(z.literal("")),
  direccion: z.string().trim().max(240).optional().or(z.literal("")),
  correo: z
    .string()
    .trim()
    .email("Correo inválido")
    .optional()
    .or(z.literal("")),
  contacto: z.string().trim().max(120).optional().or(z.literal("")),
  activa: z.boolean().default(true).optional(),
});

export async function GET(request) {
  const { error } = await requireApiSession();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const search = (searchParams.get("search") || "").trim();
  const incluirInactivas = searchParams.get("todas") === "1";

  const where = {
    ...(incluirInactivas ? {} : { activa: true }),
    ...(search
      ? {
          nombre: {
            contains: search,
            mode: "insensitive",
          },
        }
      : {}),
  };

  try {
    const prisma = getPrisma();
    const items = await prisma.veterinaria.findMany({
      where,
      orderBy: { nombre: "asc" },
      include: {
        _count: { select: { actas: true } },
      },
    });
    return Response.json({ items });
  } catch (err) {
    console.error("Error listando veterinarias:", err);
    return Response.json(
      { error: "No se pudieron cargar las veterinarias." },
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

  const parsed = veterinariaSchema.safeParse(body);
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
    const created = await prisma.veterinaria.create({
      data: {
        nombre: data.nombre,
        telefono: data.telefono || null,
        direccion: data.direccion || null,
        correo: data.correo || null,
        contacto: data.contacto || null,
        activa: data.activa ?? true,
      },
    });

    await registrarAuditoria({
      entidad: "Veterinaria",
      entidadId: created.id,
      accion: "CREADA",
      detalle: { nombre: created.nombre },
      usuarioId: user.id,
    });

    return Response.json({ veterinaria: created }, { status: 201 });
  } catch (err) {
    if (err?.code === "P2002") {
      return Response.json(
        { error: "Ya existe una veterinaria con ese nombre." },
        { status: 409 }
      );
    }
    console.error("Error creando veterinaria:", err);
    return Response.json(
      { error: "No se pudo guardar la veterinaria." },
      { status: 500 }
    );
  }
}

