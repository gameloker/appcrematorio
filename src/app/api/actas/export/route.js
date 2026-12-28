import { getPrisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { buildActasWhere } from "@/lib/actas";
import {
  ADICIONAL_LABEL,
  ESPECIE_LABEL,
  GENERO_LABEL,
} from "@/lib/constants";
import {
  escapeCsvCell,
  formatCLP,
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
      "Valor Cremación (CLP)",
      "Adicionales Detalle",
      "Total Adicionales (CLP)",
      "Total General (CLP)",
      "Observaciones",
      "Receptor",
      "Usuario Creador",
    ];

    const lines = [headers.map(escapeCsvCell).join(";")];
    let sumCremaciones = 0;
    let sumAdicionales = 0;
    let sumTotal = 0;

    for (const a of actas) {
      const adicList = Array.isArray(a.adicionales) ? a.adicionales : [];
      const totalAdic = adicList.reduce(
        (s, item) => s + (Number(item?.valor) || 0),
        0
      );
      const detalleAdic = adicList
        .map((item) => {
          const nombre = ADICIONAL_LABEL[item?.tipo] || item?.tipo || "Adicional";
          return `${nombre} (${formatCLP(item?.valor || 0)})`;
        })
        .join(", ");
      const valorCremacion = Number(a.valorServicio || 0);
      const totalGeneral = valorCremacion + totalAdic;

      if (a.estado === "ACTIVA") {
        sumCremaciones += valorCremacion;
        sumAdicionales += totalAdic;
        sumTotal += totalGeneral;
      }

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
          valorCremacion,
          detalleAdic,
          totalAdic,
          totalGeneral,
          a.observaciones || "",
          a.receptorNombre,
          a.creadoPor?.nombre || "",
        ]
          .map(escapeCsvCell)
          .join(";")
      );
    }

    lines.push(
      [
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "",
        "TOTALES ACTIVAS",
        sumCremaciones,
        "",
        sumAdicionales,
        sumTotal,
        "",
        "",
        "",
      ]
        .map(escapeCsvCell)
        .join(";")
    );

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
