import { getPrisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { tipoAdicionalSchema, formatZodError } from "@/lib/validators";
import {
  getTiposAdicional,
  slugifyAdicionalClave,
} from "@/lib/adicionales";

export async function GET() {
  const { error } = await requireApiSession();
  if (error) return error;

  try {
    const tipos = await getTiposAdicional();
    return Response.json({ tipos });
  } catch (err) {
    console.error("Error listando tipos de adicional:", err);
    return Response.json(
      { error: "No se pudieron obtener los adicionales." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  const { user, error } = await requireApiSession();
  if (error) return error;

  if (user.rol !== "ADMIN") {
    return Response.json(
      { error: "Solo un administrador puede crear adicionales." },
      { status: 403 }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Solicitud inválida" }, { status: 400 });
  }

  const parsed = tipoAdicionalSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        error: "Revisa el nombre del adicional.",
        fields: formatZodError(parsed.error),
      },
      { status: 400 }
    );
  }

  const clave = slugifyAdicionalClave(parsed.data.nombre);
  if (!clave) {
    return Response.json(
      { error: "Ingresa un nombre válido para el adicional." },
      { status: 400 }
    );
  }

  try {
    const prisma = getPrisma();
    const count = await prisma.tipoAdicional.count();
    const tipo = await prisma.tipoAdicional.create({
      data: {
        clave,
        nombre: parsed.data.nombre,
        orden: count + 1,
      },
    });
    return Response.json({ tipo }, { status: 201 });
  } catch (err) {
    if (err?.code === "P2002") {
      return Response.json(
        { error: "Ya existe un adicional con ese nombre." },
        { status: 409 }
      );
    }
    console.error("Error creando adicional:", err);
    return Response.json(
      { error: "No se pudo crear el adicional." },
      { status: 500 }
    );
  }
}
