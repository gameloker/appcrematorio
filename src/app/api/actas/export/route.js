import { getPrisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { buildActasWhere } from "@/lib/actas";
import { ESPECIE_LABEL, GENERO_LABEL } from "@/lib/constants";
import {
  escapeCsvCell,
  formatDateCL,
  formatFolio,
} from "@/lib/formatters";

export async function GET(request) {
  const { error } = await requireApiSession();
  if (error) return error;

  const { searchParams } = new URL(request.url);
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
    const actas = await prisma.acta.findMany({
      where,
      orderBy: [{ fecha: "desc" }, { folio: "desc" }],
      include: {
        creadoPor: { select: { nombre: true, email: true } },
      },
    });

    const headers = [
      "Folio",
      "Fecha",
      "Hora",
      "Estado",
      "Cliente/Tutor",
      "Dirección",
      "Teléfono",
      "Correo",
      "Retiro Veterinaria",
      "Nombre Veterinaria",
      "Mascota",
      "Especie",
      "Especie Otro",
      "Género",
      "Raza",
      "Fecha Nacimiento",
      "Fecha Fallecimiento",
      "Edad",
      "Peso (kg)",
      "Valor Servicio (CLP)",
      "Observaciones",
      "Receptor",
      "Usuario Creador",
    ];

    const lines = [headers.map(escapeCsvCell).join(";")];

    for (const a of actas) {
      lines.push(
        [
          `N°${formatFolio(a.folio)}`,
          formatDateCL(a.fecha),
          a.hora,
          a.estado,
          a.clienteNombre,
          a.clienteDireccion || "",
          a.clienteTelefono,
          a.clienteCorreo || "",
          a.retiroEnVeterinaria ? "Sí" : "No",
          a.veterinariaNombre || "",
          a.mascotaNombre,
          ESPECIE_LABEL[a.especie] || a.especie,
          a.especieOtro || "",
          GENERO_LABEL[a.genero] || a.genero,
          a.raza || "",
          formatDateCL(a.fechaNacimiento),
          formatDateCL(a.fechaFallecimiento),
          a.edadTexto || "",
          a.pesoKg !== null ? Number(a.pesoKg) : "",
          a.valorServicio,
          a.observaciones || "",
          a.receptorNombre,
          a.creadoPor?.nombre || "",
        ]
          .map(escapeCsvCell)
          .join(";")
      );
    }

    const csv = "\uFEFF" + lines.join("\r\n");

    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="petmemories-actas.csv"`,
      },
    });
  } catch (err) {
    console.error("Error exportando CSV:", err);
    return Response.json(
      { error: "No se pudo exportar el archivo CSV." },
      { status: 500 }
    );
  }
}
