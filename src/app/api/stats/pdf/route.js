import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { requireApiSession } from "@/lib/auth";
import { getDashboardStats } from "@/lib/stats";
import { formatCLP, formatNumber } from "@/lib/formatters";

const PERIOD_LABELS = {
  hoy: "Hoy",
  "7d": "Últimos 7 días",
  "30d": "Últimos 30 días",
  mes: "Este mes",
  anio: "Este año",
  todo: "Histórico completo",
  personalizado: "Rango personalizado",
};

export async function GET(request) {
  const { error } = await requireApiSession();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const periodo = searchParams.get("periodo") || "mes";
  const usuarioId = searchParams.get("usuarioId") || "todos";
  const desde = searchParams.get("desde") || "";
  const hasta = searchParams.get("hasta") || "";

  try {
    const stats = await getDashboardStats({ periodo, usuarioId, desde, hasta });

    const pdf = await PDFDocument.create();
    let page = pdf.addPage([595.28, 841.89]); // A4
    const { width, height } = page.getSize();
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);

    const ink = rgb(0.17, 0.14, 0.12);
    const muted = rgb(0.43, 0.39, 0.35);
    const gold = rgb(0.72, 0.51, 0.12);
    const border = rgb(0.9, 0.87, 0.82);

    let y = height - 48;

    const ensureSpace = (needed = 40) => {
      if (y - needed < 48) {
        page = pdf.addPage([595.28, 841.89]);
        y = height - 48;
      }
    };

    // Header
    page.drawText("PetMemories", { x: 48, y, size: 20, font: fontBold, color: ink });
    page.drawText("Reporte de Estadísticas", {
      x: 48,
      y: y - 18,
      size: 12,
      font,
      color: muted,
    });

    const periodText =
      periodo === "personalizado" && desde && hasta
        ? `${desde} al ${hasta}`
        : PERIOD_LABELS[periodo] || periodo;
    const usuarioLabel =
      usuarioId === "todos"
        ? "Todos los usuarios"
        : stats.usuarios.find((u) => u.id === usuarioId)?.nombre || usuarioId;

    page.drawText(`Período: ${periodText}`, {
      x: width - 220,
      y,
      size: 9.5,
      font: fontBold,
      color: ink,
    });
    page.drawText(`Usuario: ${usuarioLabel}`, {
      x: width - 220,
      y: y - 14,
      size: 9,
      font,
      color: muted,
    });

    y -= 36;
    page.drawLine({
      start: { x: 48, y },
      end: { x: width - 48, y },
      thickness: 1.5,
      color: gold,
    });
    y -= 24;

    // KPIs
    const kpiBoxes = [
      { label: "Actas activas", value: formatNumber(stats.kpis.totalActas) },
      { label: "Ingresos totales", value: formatCLP(stats.kpis.ingresosTotales) },
      { label: "Ticket promedio", value: formatCLP(stats.kpis.ticketPromedio) },
      {
        label: "Retiro veterinaria",
        value: `${stats.kpis.porcentajeRetirosVet || 0}%`,
      },
    ];
    const boxW = (width - 96 - 24) / 4;
    kpiBoxes.forEach((box, idx) => {
      const bx = 48 + idx * (boxW + 8);
      page.drawRectangle({
        x: bx,
        y: y - 48,
        width: boxW,
        height: 48,
        borderColor: border,
        borderWidth: 1,
        color: rgb(0.985, 0.975, 0.955),
      });
      page.drawText(box.label, { x: bx + 8, y: y - 16, size: 8, font, color: muted });
      page.drawText(box.value, { x: bx + 8, y: y - 34, size: 12, font: fontBold, color: ink });
    });

    y -= 72;

    const drawSection = (title, rows) => {
      ensureSpace(40 + rows.length * 16);
      page.drawText(title, { x: 48, y, size: 11, font: fontBold, color: ink });
      y -= 8;
      page.drawLine({
        start: { x: 48, y },
        end: { x: width - 48, y },
        thickness: 0.75,
        color: border,
      });
      y -= 14;
      if (rows.length === 0) {
        page.drawText("Sin registros en este período.", { x: 48, y, size: 9, font, color: muted });
        y -= 20;
        return;
      }
      for (const [left, right] of rows) {
        ensureSpace(18);
        page.drawText(String(left), { x: 48, y, size: 9.5, font, color: ink });
        page.drawText(String(right), {
          x: width - 220,
          y,
          size: 9.5,
          font: fontBold,
          color: ink,
        });
        y -= 16;
      }
      y -= 10;
    };

    drawSection(
      "Resumen adicional",
      [
        ["Actas anuladas", `${stats.kpis.totalAnuladas} (${stats.kpis.tasaAnulacion}%)`],
        ["Peso promedio", stats.kpis.pesoPromedio > 0 ? `${stats.kpis.pesoPromedio} kg` : "Sin datos"],
        ["Retiros en veterinaria", `${stats.kpis.totalRetirosVet} actas`],
      ]
    );

    if (stats.egresos) {
      drawSection(
        "Gastos / Egresos y balance",
        [
          ["Ingresos (actas activas)", formatCLP(stats.kpis.ingresosTotales)],
          [
            `Egresos (${stats.egresos.cantidadGastos} reg.)`,
            formatCLP(stats.egresos.totalGastos),
          ],
          [
            "Resultado neto",
            `${formatCLP(stats.egresos.utilidadNeta)}${
              stats.kpis.ingresosTotales > 0
                ? ` (Margen ${stats.egresos.margenPct}%)`
                : ""
            }`,
          ],
        ]
      );

      if (stats.egresos.porCategoria.length > 0) {
        drawSection(
          "Gastos por categoría",
          stats.egresos.porCategoria.map((c) => [
            `${c.nombre} (${c.cantidad})`,
            `${formatCLP(c.monto)} (${c.porcentaje}%)`,
          ])
        );
      }

      if (stats.egresos.porSubcategoria.length > 0) {
        drawSection(
          "Gastos por subcategoría",
          stats.egresos.porSubcategoria.map((s) => [
            `${s.nombre} · ${s.categoriaNombre} (${s.cantidad})`,
            `${formatCLP(s.monto)} (${s.porcentaje}%)`,
          ])
        );
      }
    }

    drawSection(
      "Por especie",
      stats.porEspecie.map((s) => [
        s.name,
        `${s.value} actas (${s.porcentaje}%) · ${formatCLP(s.ingresos)}`,
      ])
    );

    drawSection(
      "Distribución por rango de peso",
      stats.porPeso.map((p) => [p.label, `${p.actas} actas (${p.porcentaje}%)`])
    );

    drawSection(
      "Por día de la semana",
      stats.porDiaSemana.map((d) => [d.label, `${d.actas} actas`])
    );

    drawSection(
      "Actas por usuario / receptor",
      stats.porUsuario.map((u) => [
        `${u.nombre}${u.anuladas > 0 ? ` (${u.anuladas} anul.)` : ""}`,
        `${u.actas} actas · ${formatCLP(u.ingresos)}`,
      ])
    );

    drawSection(
      "Principales veterinarias",
      stats.topVeterinarias.map((v) => [
        v.nombre,
        `${v.actas} actas · ${formatCLP(v.ingresos)}`,
      ])
    );

    drawSection(
      "Principales razas",
      stats.topRazas.map((r) => [r.nombre, `${r.actas} actas`])
    );

    const bytes = await pdf.save();
    const filename = `estadisticas-petmemories-${periodo}.pdf`;

    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    console.error("Error generando PDF de estadísticas:", err);
    return Response.json(
      { error: "No se pudo generar el reporte PDF." },
      { status: 500 }
    );
  }
}

