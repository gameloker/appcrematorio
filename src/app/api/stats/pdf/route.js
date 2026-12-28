import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { requireApiSession } from "@/lib/auth";
import { getDashboardStats } from "@/lib/stats";
import { formatCLP, formatNumber, getTodayCL, formatDateCL } from "@/lib/formatters";
import { BRAND } from "@/lib/constants";

const PERIOD_LABELS = {
  hoy: "Hoy",
  "7d": "Últimos 7 días",
  "30d": "Últimos 30 días",
  mes: "Este mes",
  anio: "Este año",
  todo: "Histórico completo",
  personalizado: "Rango personalizado",
};

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN = 40;
const CONTENT_W = PAGE_W - MARGIN * 2;

const C = {
  ink: rgb(43 / 255, 36 / 255, 30 / 255),
  muted: rgb(111 / 255, 100 / 255, 89 / 255),
  gold: rgb(201 / 255, 147 / 255, 43 / 255),
  goldSoft: rgb(251 / 255, 244 / 255, 227 / 255),
  goldBorder: rgb(227 / 255, 205 / 255, 150 / 255),
  border: rgb(230 / 255, 223 / 255, 209 / 255),
  zebra: rgb(250 / 255, 248 / 255, 244 / 255),
  sageBg: rgb(237 / 255, 244 / 255, 240 / 255),
  sageText: rgb(47 / 255, 93 / 255, 67 / 255),
  redBg: rgb(251 / 255, 241 / 255, 241 / 255),
  redText: rgb(158 / 255, 79 / 255, 79 / 255),
  white: rgb(1, 1, 1),
};

function clean(value) {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, "...")
    .replace(/\u2022/g, "-")
    .replace(/\u00A0/g, " ")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
}

function fitText(text, font, size, maxW) {
  const s = clean(text);
  if (!s) return "";
  if (font.widthOfTextAtSize(s, size) <= maxW) return s;
  let out = s;
  while (out.length > 0 && font.widthOfTextAtSize(`${out}...`, size) > maxW) {
    out = out.slice(0, -1);
  }
  return `${out}...`;
}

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
    pdf.setTitle("PetMemories — Reporte de Estadísticas");
    pdf.setAuthor("PetMemories");

    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const fontSerifBold = await pdf.embedFont(StandardFonts.TimesRomanBold);

    const pages = [];
    let page = null;
    let y = 0;

    const periodText =
      periodo === "personalizado" && desde && hasta
        ? `${desde} al ${hasta}`
        : PERIOD_LABELS[periodo] || periodo;
    const usuarioLabel =
      usuarioId === "todos"
        ? "Todos los usuarios"
        : stats.usuarios.find((u) => u.id === usuarioId)?.nombre || usuarioId;
    const fechaGen = formatDateCL(getTodayCL());

    const startPage = (isFirst = false) => {
      page = pdf.addPage([PAGE_W, PAGE_H]);
      pages.push(page);

      if (isFirst) {
        // Banner superior oscuro con acento dorado
        page.drawRectangle({
          x: 0,
          y: PAGE_H - 96,
          width: PAGE_W,
          height: 96,
          color: C.ink,
        });
        page.drawRectangle({
          x: 0,
          y: PAGE_H - 100,
          width: PAGE_W,
          height: 4,
          color: C.gold,
        });

        page.drawText("PetMemories", {
          x: MARGIN,
          y: PAGE_H - 46,
          size: 24,
          font: fontSerifBold,
          color: C.white,
        });
        page.drawText("REPORTE EJECUTIVO DE ESTADÍSTICAS", {
          x: MARGIN,
          y: PAGE_H - 66,
          size: 8.5,
          font: fontBold,
          color: C.goldBorder,
        });

        const metaX = PAGE_W - MARGIN;
        const pLine = clean(`Período: ${periodText}`);
        const uLine = clean(`Usuario: ${usuarioLabel}`);
        const dLine = clean(`Generado: ${fechaGen}`);
        page.drawText(pLine, {
          x: metaX - fontBold.widthOfTextAtSize(pLine, 9.5),
          y: PAGE_H - 42,
          size: 9.5,
          font: fontBold,
          color: C.white,
        });
        page.drawText(uLine, {
          x: metaX - font.widthOfTextAtSize(uLine, 8.5),
          y: PAGE_H - 57,
          size: 8.5,
          font,
          color: C.goldBorder,
        });
        page.drawText(dLine, {
          x: metaX - font.widthOfTextAtSize(dLine, 8),
          y: PAGE_H - 71,
          size: 8,
          font,
          color: C.goldBorder,
        });

        y = PAGE_H - 120;
      } else {
        page.drawRectangle({
          x: 0,
          y: PAGE_H - 36,
          width: PAGE_W,
          height: 36,
          color: C.ink,
        });
        page.drawRectangle({
          x: 0,
          y: PAGE_H - 39,
          width: PAGE_W,
          height: 3,
          color: C.gold,
        });
        page.drawText("PetMemories — Reporte de Estadísticas", {
          x: MARGIN,
          y: PAGE_H - 22,
          size: 9.5,
          font: fontBold,
          color: C.white,
        });
        const pRight = clean(periodText);
        page.drawText(pRight, {
          x: PAGE_W - MARGIN - font.widthOfTextAtSize(pRight, 8.5),
          y: PAGE_H - 22,
          size: 8.5,
          font,
          color: C.goldBorder,
        });
        y = PAGE_H - 60;
      }
    };

    const ensureSpace = (needed = 40) => {
      if (y - needed < 46) {
        startPage(false);
      }
    };

    startPage(true);

    // === 4 KPI Cards ===
    const egresos = stats.egresos || {
      totalGastos: 0,
      cantidadGastos: 0,
      utilidadNeta: stats.kpis.ingresosTotales || 0,
      margenPct: 0,
      porCategoria: [],
      porSubcategoria: [],
    };

    const kpiCards = [
      {
        label: "ACTAS ACTIVAS",
        value: formatNumber(stats.kpis.totalActas),
        sub: `${stats.kpis.totalAnuladas || 0} anuladas`,
        bg: C.goldSoft,
        bd: C.goldBorder,
        valColor: C.ink,
      },
      {
        label: "INGRESOS TOTALES",
        value: formatCLP(stats.kpis.ingresosTotales),
        sub: "Cremaciones + adicionales",
        bg: C.sageBg,
        bd: rgb(200 / 255, 223 / 255, 209 / 255),
        valColor: C.sageText,
      },
      {
        label: "EGRESOS (GASTOS)",
        value: formatCLP(egresos.totalGastos),
        sub: `${egresos.cantidadGastos} registro(s)`,
        bg: C.redBg,
        bd: rgb(227 / 255, 181 / 255, 181 / 255),
        valColor: C.redText,
      },
      {
        label: "RESULTADO NETO",
        value: formatCLP(egresos.utilidadNeta),
        sub:
          stats.kpis.ingresosTotales > 0
            ? `Margen ${egresos.margenPct}%`
            : "Sin ingresos",
        bg: C.goldSoft,
        bd: C.goldBorder,
        valColor: egresos.utilidadNeta < 0 ? C.redText : C.ink,
      },
    ];

    const gap = 8;
    const cardW = (CONTENT_W - gap * 3) / 4;
    const cardH = 58;
    kpiCards.forEach((card, i) => {
      const bx = MARGIN + i * (cardW + gap);
      page.drawRectangle({
        x: bx,
        y: y - cardH,
        width: cardW,
        height: cardH,
        color: card.bg,
        borderColor: card.bd,
        borderWidth: 1,
      });
      page.drawText(clean(card.label), {
        x: bx + 9,
        y: y - 15,
        size: 6.5,
        font: fontBold,
        color: C.muted,
      });
      page.drawText(fitText(card.value, fontBold, 12.5, cardW - 18), {
        x: bx + 9,
        y: y - 34,
        size: 12.5,
        font: fontBold,
        color: card.valColor,
      });
      page.drawText(fitText(card.sub, font, 7, cardW - 18), {
        x: bx + 9,
        y: y - 48,
        size: 7,
        font,
        color: C.muted,
      });
    });

    y -= cardH + 22;

    // === Helper de tabla profesional ===
    const drawSection = (title, rows, opts = {}) => {
      const rowH = 18;
      ensureSpace(34 + Math.min(rows.length, 3) * rowH);

      // Barra lateral dorada + título
      page.drawRectangle({
        x: MARGIN,
        y: y - 2,
        width: 3.5,
        height: 13,
        color: C.gold,
      });
      page.drawText(clean(title.toUpperCase()), {
        x: MARGIN + 9,
        y: y + 1,
        size: 9.5,
        font: fontBold,
        color: C.ink,
      });
      y -= 8;
      page.drawLine({
        start: { x: MARGIN, y },
        end: { x: PAGE_W - MARGIN, y },
        thickness: 0.9,
        color: C.border,
      });
      y -= 4;

      if (!rows || rows.length === 0) {
        page.drawText("Sin registros en este período.", {
          x: MARGIN + 8,
          y: y - 12,
          size: 8.5,
          font,
          color: C.muted,
        });
        y -= 26;
        return;
      }

      rows.forEach(([left, right], idx) => {
        const isTotal = opts.highlightLast && idx === rows.length - 1;
        ensureSpace(rowH + 4);

        if (isTotal) {
          page.drawRectangle({
            x: MARGIN,
            y: y - rowH,
            width: CONTENT_W,
            height: rowH,
            color: C.goldSoft,
            borderColor: C.goldBorder,
            borderWidth: 0.8,
          });
        } else if (idx % 2 === 1) {
          page.drawRectangle({
            x: MARGIN,
            y: y - rowH,
            width: CONTENT_W,
            height: rowH,
            color: C.zebra,
          });
        }

        const lStr = fitText(left, isTotal ? fontBold : font, 8.8, CONTENT_W - 180);
        const rStr = clean(right);
        const rFont = fontBold;
        const rW = rFont.widthOfTextAtSize(rStr, 8.8);

        page.drawText(lStr, {
          x: MARGIN + 8,
          y: y - 12.5,
          size: 8.8,
          font: isTotal ? fontBold : font,
          color: C.ink,
        });
        page.drawText(rStr, {
          x: PAGE_W - MARGIN - 8 - rW,
          y: y - 12.5,
          size: 8.8,
          font: rFont,
          color: C.ink,
        });

        y -= rowH;
      });

      y -= 14;
    };

    // === Desglose de ingresos (Cremaciones + Adicionales = Total) ===
    const ingCrem =
      stats.kpis.ingresosCremaciones ?? stats.kpis.ingresosTotales ?? 0;
    const ingAdic =
      stats.kpis.ingresosAdicionales ??
      stats.adicionalesVendidos?.totalMonto ??
      0;

    drawSection(
      "Desglose de ingresos",
      [
        ["Ingresos por cremaciones", formatCLP(ingCrem)],
        ["Ingresos por adicionales", formatCLP(ingAdic)],
        ["TOTAL INGRESOS", formatCLP(stats.kpis.ingresosTotales)],
      ],
      { highlightLast: true }
    );

    // === Adicionales vendidos ===
    if (stats.adicionalesVendidos?.porTipo?.length > 0) {
      drawSection(
        "Adicionales vendidos",
        [
          ...stats.adicionalesVendidos.porTipo.map((item) => [
            `${item.nombre} (${item.porcentaje}%)`,
            `${item.cantidad} u.  |  ${formatCLP(item.monto)}`,
          ]),
          [
            "TOTAL ADICIONALES",
            `${stats.adicionalesVendidos.totalCantidad} u.  |  ${formatCLP(
              stats.adicionalesVendidos.totalMonto
            )}`,
          ],
        ],
        { highlightLast: true }
      );
    }

    // === Gastos / Egresos ===
    if (egresos.porCategoria.length > 0) {
      drawSection(
        "Gastos por categoría",
        [
          ...egresos.porCategoria.map((c) => [
            `${c.nombre} (${c.cantidad} reg.)`,
            `${formatCLP(c.monto)}  (${c.porcentaje}%)`,
          ]),
          ["TOTAL EGRESOS", formatCLP(egresos.totalGastos)],
        ],
        { highlightLast: true }
      );
    }

    if (egresos.porSubcategoria.length > 0) {
      drawSection(
        "Gastos por subcategoría",
        egresos.porSubcategoria.map((s) => [
          `${s.nombre} - ${s.categoriaNombre} (${s.cantidad} reg.)`,
          `${formatCLP(s.monto)}  (${s.porcentaje}%)`,
        ])
      );
    }

    drawSection("Resumen operativo", [
      [
        "Ticket promedio (incl. adicionales)",
        formatCLP(stats.kpis.ticketPromedio),
      ],
      [
        "Actas anuladas",
        `${stats.kpis.totalAnuladas} (${stats.kpis.tasaAnulacion}%)`,
      ],
      [
        "Peso promedio",
        stats.kpis.pesoPromedio > 0
          ? `${stats.kpis.pesoPromedio} kg`
          : "Sin datos",
      ],
      [
        "Retiros en veterinaria",
        `${stats.kpis.totalRetirosVet} actas (${stats.kpis.porcentajeRetirosVet || 0}%)`,
      ],
    ]);

    drawSection(
      "Por especie",
      stats.porEspecie.map((s) => [
        `${s.name} (${s.porcentaje}%)`,
        `${s.value} actas  |  ${formatCLP(s.ingresos)}`,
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
        `${u.actas} actas  |  ${formatCLP(u.ingresos)}`,
      ])
    );

    drawSection(
      "Principales veterinarias",
      stats.topVeterinarias.map((v) => [
        v.nombre,
        `${v.actas} actas  |  ${formatCLP(v.ingresos)}`,
      ])
    );

    drawSection(
      "Principales razas",
      stats.topRazas.map((r) => [r.nombre, `${r.actas} actas`])
    );

    // Pie de página en todas las hojas
    const totalPages = pages.length;
    pages.forEach((p, idx) => {
      p.drawLine({
        start: { x: MARGIN, y: 30 },
        end: { x: PAGE_W - MARGIN, y: 30 },
        thickness: 0.6,
        color: C.border,
      });
      p.drawText(clean(`${BRAND.name}  |  ${BRAND.website}`), {
        x: MARGIN,
        y: 18,
        size: 7.5,
        font,
        color: C.muted,
      });
      const pgText = `Página ${idx + 1} de ${totalPages}`;
      p.drawText(pgText, {
        x: PAGE_W - MARGIN - font.widthOfTextAtSize(pgText, 7.5),
        y: 18,
        size: 7.5,
        font,
        color: C.muted,
      });
    });

    const bytes = await pdf.save();
    const filename = `estadisticas-petmemories-${periodo}.pdf`;

    return new Response(bytes, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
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
