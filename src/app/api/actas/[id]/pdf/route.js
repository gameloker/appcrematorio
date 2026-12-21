import { getPrisma } from "@/lib/prisma";
import { requireApiSession } from "@/lib/auth";
import { serializeActa } from "@/lib/actas";
import { formatFolio } from "@/lib/formatters";
import { generateActaPdf } from "@/lib/acta-pdf";

export async function GET(request, context) {
  const { error } = await requireApiSession();
  if (error) return error;

  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const asDownload = searchParams.get("download") === "1";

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

    const serialized = serializeActa(acta);
    const pdfBytes = await generateActaPdf(serialized);
    const filename = `Acta-PetMemories-${formatFolio(serialized.folio)}.pdf`;

    return new Response(pdfBytes, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${asDownload ? "attachment" : "inline"}; filename="${filename}"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (err) {
    console.error("Error generando PDF del acta:", err);
    return Response.json(
      { error: "No se pudo generar el PDF del acta." },
      { status: 500 }
    );
  }
}
