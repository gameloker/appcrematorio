import { getPrisma } from "@/lib/prisma";
import { requireApiAdmin, hashPassword } from "@/lib/auth";
import { createUserSchema, formatZodError } from "@/lib/validators";

export async function GET() {
  const { error } = await requireApiAdmin();
  if (error) return error;

  try {
    const prisma = getPrisma();
    const [usuarios, groupedStats] = await Promise.all([
      prisma.usuario.findMany({
        select: {
          id: true,
          nombre: true,
          email: true,
          telefono: true,
          rol: true,
          activo: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: [{ activo: "desc" }, { nombre: "asc" }],
      }),
      prisma.acta.groupBy({
        by: ["creadoPorId"],
        where: { estado: "ACTIVA" },
        _count: { id: true },
        _sum: { valorServicio: true },
      }),
    ]);

    const statMap = new Map(
      groupedStats.map((g) => [
        g.creadoPorId,
        {
          totalActas: g._count.id,
          ingresosTotales: Number(g._sum.valorServicio || 0),
        },
      ])
    );

    const data = usuarios.map((u) => ({
      ...u,
      totalActas: statMap.get(u.id)?.totalActas || 0,
      ingresosTotales: statMap.get(u.id)?.ingresosTotales || 0,
    }));

    return Response.json({ usuarios: data });
  } catch (err) {
    console.error("Error listando usuarios:", err);
    return Response.json(
      { error: "No se pudieron cargar los usuarios." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const { error } = await requireApiAdmin();
  if (error) return error;

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "Revisa los datos del usuario",
        fields: formatZodError(parsed.error),
      },
      { status: 400 }
    );
  }

  try {
    const prisma = getPrisma();
    const email = parsed.data.email.toLowerCase();
    const exists = await prisma.usuario.findUnique({ where: { email } });
    if (exists) {
      return Response.json(
        { error: "Ya existe un usuario con ese correo." },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const usuario = await prisma.usuario.create({
      data: {
        nombre: parsed.data.nombre,
        email,
        telefono: parsed.data.telefono || null,
        rol: parsed.data.rol,
        passwordHash,
        activo: true,
      },
      select: {
        id: true,
        nombre: true,
        email: true,
        telefono: true,
        rol: true,
        activo: true,
        createdAt: true,
      },
    });

    return Response.json({ usuario }, { status: 201 });
  } catch (err) {
    console.error("Error creando usuario:", err);
    return Response.json(
      { error: "No se pudo crear el usuario." },
      { status: 500 }
    );
  }
}
