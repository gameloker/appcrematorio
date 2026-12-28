import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";
import { BRAND, ADICIONAL_LABEL } from "@/lib/constants";
import {
  formatCLP,
  formatDateCL,
  formatFolio,
  formatWeight,
} from "@/lib/formatters";

const PAGE_WIDTH = 595.28; // A4 pt
const PAGE_HEIGHT = 841.89; // A4 pt
const OUTER_MARGIN = 28;
const INNER_PADDING = 22;
const LEFT = OUTER_MARGIN + INNER_PADDING;
const RIGHT = PAGE_WIDTH - OUTER_MARGIN - INNER_PADDING;
const CONTENT_WIDTH = RIGHT - LEFT;

const COLORS = {
  white: rgb(1, 1, 1),
  ink: rgb(43 / 255, 36 / 255, 30 / 255),
  muted: rgb(111 / 255, 100 / 255, 89 / 255),
  gold: rgb(201 / 255, 147 / 255, 43 / 255),
  goldDark: rgb(166 / 255, 118 / 255, 28 / 255),
  goldSoft: rgb(251 / 255, 244 / 255, 227 / 255),
  goldBorder: rgb(230 / 255, 207 / 255, 152 / 255),
  creamHeader: rgb(251 / 255, 248 / 255, 241 / 255),
  creamHeaderBorder: rgb(237 / 255, 227 / 255, 206 / 255),
  ribbon: rgb(248 / 255, 235 / 255, 199 / 255),
  borderWarm: rgb(230 / 255, 223 / 255, 209 / 255),
  softPaper: rgb(252 / 255, 251 / 255, 248 / 255),
  anulada: rgb(158 / 255, 79 / 255, 79 / 255),
};

const WIN_ANSI_REPLACEMENTS = {
  "\u2018": "'",
  "\u2019": "'",
  "\u201C": '"',
  "\u201D": '"',
  "\u2026": "...",
  "\u2022": "-",
  "\u00A0": " ",
};

/**
 * Normaliza texto para que siempre pueda codificarse con fuentes estándar PDF (WinAnsi).
 */
function sanitizeText(value) {
  if (value === null || value === undefined) return "";
  let text = String(value).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  for (const [from, to] of Object.entries(WIN_ANSI_REPLACEMENTS)) {
    text = text.replaceAll(from, to);
  }
  // Conserva ASCII imprimible, saltos de línea y caracteres Latin-1 soportados por WinAnsi
  return text.replace(/[^\n\x20-\x7E\xA0-\xFF]/g, "");
}

function truncateText(text, font, size, maxWidth) {
  const clean = sanitizeText(text).replace(/\n/g, " ");
  if (!clean) return "";
  if (font.widthOfTextAtSize(clean, size) <= maxWidth) return clean;
  const suffix = "...";
  let result = clean;
  while (
    result.length > 0 &&
    font.widthOfTextAtSize(result + suffix, size) > maxWidth
  ) {
    result = result.slice(0, -1);
  }
  return result + suffix;
}

function wrapText(text, font, size, maxWidth, maxLines = 4) {
  const clean = sanitizeText(text);
  if (!clean.trim()) return [];

  const lines = [];
  const paragraphs = clean.split("\n");

  for (const paragraph of paragraphs) {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      if (lines.length < maxLines) lines.push("");
      continue;
    }

    let current = "";
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
        current = candidate;
      } else {
        if (current) {
          lines.push(current);
          if (lines.length >= maxLines) return lines;
          current = "";
        }
        // Si una sola palabra supera el ancho, la truncamos para evitar desbordes
        if (font.widthOfTextAtSize(word, size) > maxWidth) {
          lines.push(truncateText(word, font, size, maxWidth));
          if (lines.length >= maxLines) return lines;
        } else {
          current = word;
        }
      }
    }

    if (current) {
      lines.push(current);
      if (lines.length >= maxLines) return lines;
    }
  }

  return lines.slice(0, maxLines);
}

function parseDataUrl(dataUrl) {
  if (!dataUrl || typeof dataUrl !== "string") return null;
  const match = dataUrl.match(/^data:image\/(png|jpeg|jpg);base64,(.+)$/i);
  if (!match) return null;
  return {
    type: match[1].toLowerCase() === "png" ? "png" : "jpeg",
    bytes: Buffer.from(match[2], "base64"),
  };
}

async function embedSignatureImage(pdfDoc, dataUrl) {
  const parsed = parseDataUrl(dataUrl);
  if (!parsed) return null;
  try {
    return parsed.type === "png"
      ? await pdfDoc.embedPng(parsed.bytes)
      : await pdfDoc.embedJpg(parsed.bytes);
  } catch {
    return null;
  }
}

function drawCheckBox(page, font, label, checked, x, yBaseline, size = 10) {
  const labelText = sanitizeText(label);
  page.drawText(labelText, {
    x,
    y: yBaseline,
    size,
    font,
    color: COLORS.ink,
  });

  const labelWidth = font.widthOfTextAtSize(labelText, size);
  const boxSize = 14;
  const boxX = x + labelWidth + 5;
  const boxY = yBaseline - 3;

  page.drawRectangle({
    x: boxX,
    y: boxY,
    width: boxSize,
    height: boxSize,
    color: checked ? COLORS.goldSoft : COLORS.white,
    borderColor: checked ? COLORS.goldDark : COLORS.borderWarm,
    borderWidth: 1,
  });

  if (checked) {
    // Check dibujado con vectores para compatibilidad universal
    page.drawLine({
      start: { x: boxX + 3, y: boxY + 6.5 },
      end: { x: boxX + 6, y: boxY + 3.2 },
      thickness: 1.8,
      color: COLORS.goldDark,
    });
    page.drawLine({
      start: { x: boxX + 6, y: boxY + 3.2 },
      end: { x: boxX + 11.2, y: boxY + 10.6 },
      thickness: 1.8,
      color: COLORS.goldDark,
    });
  }

  return boxX + boxSize;
}

function drawLineRow(page, fontBold, fontRegular, label, value, y, opts = {}) {
  const {
    x = LEFT,
    width = CONTENT_WIDTH,
    labelSize = 10,
    valueSize = opts.bold ? 12 : 10,
    bold = false,
  } = opts;

  const labelText = `${sanitizeText(label)}:`;
  const labelWidth = fontBold.widthOfTextAtSize(labelText, labelSize);

  page.drawText(labelText, {
    x,
    y,
    size: labelSize,
    font: fontBold,
    color: COLORS.ink,
  });

  const lineStartX = x + labelWidth + 6;
  const lineEndX = x + width;
  const lineWidth = Math.max(20, lineEndX - lineStartX);

  page.drawLine({
    start: { x: lineStartX, y: y - 3 },
    end: { x: lineEndX, y: y - 3 },
    thickness: 0.75,
    color: COLORS.borderWarm,
  });

  const valueText = truncateText(
    value,
    bold ? fontBold : fontRegular,
    valueSize,
    lineWidth - 8
  );
  if (valueText) {
    page.drawText(valueText, {
      x: lineStartX + 4,
      y,
      size: valueSize,
      font: bold ? fontBold : fontRegular,
      color: COLORS.ink,
    });
  }
}

function drawBoxRow(page, fontBold, fontRegular, label, value, x, y, totalWidth) {
  const labelSize = 9.5;
  const labelWidth = 108;
  const boxX = x + labelWidth;
  const boxWidth = totalWidth - labelWidth;
  const boxHeight = 20;
  const boxY = y - 5;

  page.drawText(sanitizeText(label), {
    x,
    y: y + 1,
    size: labelSize,
    font: fontBold,
    color: COLORS.ink,
  });

  page.drawRectangle({
    x: boxX,
    y: boxY,
    width: boxWidth,
    height: boxHeight,
    color: COLORS.white,
    borderColor: COLORS.borderWarm,
    borderWidth: 0.85,
  });

  const valueText = truncateText(value, fontRegular, 9.5, boxWidth - 10);
  if (valueText) {
    page.drawText(valueText, {
      x: boxX + 5,
      y: boxY + 6.5,
      size: 9.5,
      font: fontRegular,
      color: COLORS.ink,
    });
  }
}

function drawLogoBadge(page, serifBold, centerX, centerY, radius = 26) {
  // Fondo crema y aros dorados
  page.drawCircle({
    x: centerX,
    y: centerY,
    size: radius,
    color: COLORS.goldSoft,
    borderColor: COLORS.gold,
    borderWidth: 2.5,
  });
  page.drawCircle({
    x: centerX,
    y: centerY,
    size: radius - 3.2,
    borderColor: rgb(228 / 255, 198 / 255, 128 / 255),
    borderWidth: 0.8,
  });

  // Cinta central
  const ribbonW = radius * 1.92;
  const ribbonH = 13.5;
  page.drawRectangle({
    x: centerX - ribbonW / 2,
    y: centerY - ribbonH / 2,
    width: ribbonW,
    height: ribbonH,
    color: COLORS.ribbon,
    borderColor: COLORS.gold,
    borderWidth: 1.2,
  });

  const brandText = "PetMemories";
  const fontSize = 7.4;
  const textW = serifBold.widthOfTextAtSize(brandText, fontSize);
  page.drawText(brandText, {
    x: centerX - textW / 2,
    y: centerY - fontSize / 2 + 0.8,
    size: fontSize,
    font: serifBold,
    color: COLORS.ink,
  });

  page.drawCircle({
    x: centerX,
    y: centerY - 12.5,
    size: 1.4,
    color: COLORS.gold,
  });
}

export async function generateActaPdf(acta) {
  const pdfDoc = await PDFDocument.create();
  const folio = formatFolio(acta.folio);
  pdfDoc.setTitle(`Acta PetMemories N°${folio}`);
  pdfDoc.setAuthor("PetMemories");
  pdfDoc.setSubject(`Acta de Recepción Mascota - ${sanitizeText(acta.mascotaNombre)}`);
  pdfDoc.setCreator("PetMemories");

  const page = pdfDoc.addPage([PAGE_WIDTH, PAGE_HEIGHT]);

  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
  const fontSerifBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const fontMonoBold = await pdfDoc.embedFont(StandardFonts.CourierBold);

  // Hoja blanca con marco suave cálido + acento superior dorado
  page.drawRectangle({
    x: OUTER_MARGIN,
    y: OUTER_MARGIN,
    width: PAGE_WIDTH - OUTER_MARGIN * 2,
    height: PAGE_HEIGHT - OUTER_MARGIN * 2,
    color: COLORS.white,
    borderColor: COLORS.borderWarm,
    borderWidth: 1.2,
  });
  page.drawRectangle({
    x: OUTER_MARGIN,
    y: PAGE_HEIGHT - OUTER_MARGIN - 5,
    width: PAGE_WIDTH - OUTER_MARGIN * 2,
    height: 5,
    color: COLORS.gold,
  });

  // === Encabezado memorial en crema ===
  const headerTop = PAGE_HEIGHT - OUTER_MARGIN - 18;
  const headerHeight = 82;
  const headerBottom = headerTop - headerHeight;
  page.drawRectangle({
    x: LEFT,
    y: headerBottom,
    width: CONTENT_WIDTH,
    height: headerHeight,
    color: COLORS.creamHeader,
    borderColor: COLORS.creamHeaderBorder,
    borderWidth: 1,
  });

  const eyebrow = sanitizeText(BRAND.name.toUpperCase());
  const eyebrowSize = 8.5;
  const eyebrowW = fontBold.widthOfTextAtSize(eyebrow, eyebrowSize);
  page.drawText(eyebrow, {
    x: (PAGE_WIDTH - eyebrowW) / 2,
    y: headerTop - 20,
    size: eyebrowSize,
    font: fontBold,
    color: COLORS.goldDark,
  });

  const titleText = sanitizeText(BRAND.documentTitle);
  const titleSize = 16;
  const titleWidth = fontSerifBold.widthOfTextAtSize(titleText, titleSize);
  page.drawText(titleText, {
    x: (PAGE_WIDTH - titleWidth) / 2,
    y: headerTop - 42,
    size: titleSize,
    font: fontSerifBold,
    color: COLORS.ink,
  });

  // Badges de Fecha, Hora y Folio
  const pillY = headerBottom + 12;
  const pillH = 19;
  const fechaPillText = `Fecha: ${formatDateCL(acta.fecha)}`;
  const horaPillText = `Hora: ${sanitizeText(acta.hora)}`;
  const folioPillText = `Folio N°${folio}`;

  const fechaPillW = fontBold.widthOfTextAtSize(fechaPillText, 8.8) + 18;
  const horaPillW = fontBold.widthOfTextAtSize(horaPillText, 8.8) + 18;
  const folioPillW = fontBold.widthOfTextAtSize(folioPillText, 8.8) + 18;
  const pillsGap = 10;
  const totalPillsW = fechaPillW + horaPillW + folioPillW + pillsGap * 2;
  let pillX = (PAGE_WIDTH - totalPillsW) / 2;

  const drawPill = (text, w, bg, border, textColor) => {
    page.drawRectangle({
      x: pillX,
      y: pillY,
      width: w,
      height: pillH,
      color: bg,
      borderColor: border,
      borderWidth: 0.85,
    });
    const tw = fontBold.widthOfTextAtSize(text, 8.8);
    page.drawText(text, {
      x: pillX + (w - tw) / 2,
      y: pillY + 6,
      size: 8.8,
      font: fontBold,
      color: textColor,
    });
    pillX += w + pillsGap;
  };

  drawPill(fechaPillText, fechaPillW, COLORS.white, COLORS.borderWarm, COLORS.ink);
  drawPill(horaPillText, horaPillW, COLORS.white, COLORS.borderWarm, COLORS.ink);
  drawPill(folioPillText, folioPillW, COLORS.goldSoft, COLORS.goldBorder, COLORS.goldDark);

  let y = headerBottom - 20;

  // === Bloque Cliente / Tutor ===
  page.drawText("DATOS DEL CLIENTE / TUTOR", {
    x: LEFT,
    y,
    size: 8,
    font: fontBold,
    color: COLORS.goldDark,
  });
  y -= 5;
  page.drawLine({
    start: { x: LEFT, y },
    end: { x: RIGHT, y },
    thickness: 0.8,
    color: COLORS.borderWarm,
  });

  y -= 22;
  drawLineRow(page, fontBold, fontRegular, "Cliente/Tutor", acta.clienteNombre, y);
  y -= 26;
  drawLineRow(page, fontBold, fontRegular, "Dirección", acta.clienteDireccion, y);
  y -= 26;
  drawLineRow(page, fontBold, fontRegular, "Teléfono", acta.clienteTelefono, y);
  y -= 26;
  drawLineRow(page, fontBold, fontRegular, "Correo@", acta.clienteCorreo, y);

  y -= 28;
  const retiroLabel = "Retiro en veterinaria";
  page.drawText(retiroLabel, {
    x: LEFT,
    y,
    size: 10,
    font: fontBold,
    color: COLORS.ink,
  });
  let cursorX = LEFT + fontBold.widthOfTextAtSize(retiroLabel, 10) + 12;
  cursorX = drawCheckBox(page, fontRegular, "Sí", Boolean(acta.retiroEnVeterinaria), cursorX, y, 10);

  const noBlockWidth = 34;
  const vetLineStart = cursorX + 10;
  const vetLineEnd = RIGHT - noBlockWidth - 10;
  page.drawLine({
    start: { x: vetLineStart, y: y - 3 },
    end: { x: vetLineEnd, y: y - 3 },
    thickness: 0.9,
    color: COLORS.ink,
  });
  if (acta.retiroEnVeterinaria && acta.veterinariaNombre) {
    const vetName = truncateText(
      String(acta.veterinariaNombre).toUpperCase(),
      fontRegular,
      9.5,
      vetLineEnd - vetLineStart - 8
    );
    page.drawText(vetName, {
      x: vetLineStart + 4,
      y,
      size: 9.5,
      font: fontRegular,
      color: COLORS.ink,
    });
  }
  drawCheckBox(page, fontRegular, "No", !acta.retiroEnVeterinaria, vetLineEnd + 10, y, 10);

  // === Bloque Mascota ===
  y -= 20;
  const petBoxTop = y;
  const petBoxHeight = 220;
  const petBoxBottom = petBoxTop - petBoxHeight;

  page.drawRectangle({
    x: LEFT,
    y: petBoxBottom,
    width: CONTENT_WIDTH,
    height: petBoxHeight,
    color: COLORS.softPaper,
    borderColor: COLORS.borderWarm,
    borderWidth: 1,
  });

  const petLeft = LEFT + 14;
  const petWidth = CONTENT_WIDTH - 28;
  let py = petBoxTop - 18;

  page.drawText("DATOS DE LA MASCOTA", {
    x: petLeft,
    y: py,
    size: 8,
    font: fontBold,
    color: COLORS.goldDark,
  });
  py -= 5;
  page.drawLine({
    start: { x: petLeft, y: py },
    end: { x: petLeft + petWidth, y: py },
    thickness: 0.8,
    color: COLORS.borderWarm,
  });

  py -= 20;

  drawLineRow(page, fontBold, fontRegular, "Nombre mascota", acta.mascotaNombre, py, {
    x: petLeft,
    width: petWidth,
    bold: true,
    valueSize: 12,
  });

  // Especie
  py -= 32;
  page.drawText("Especie:", {
    x: petLeft,
    y: py,
    size: 10,
    font: fontBold,
    color: COLORS.ink,
  });
  drawCheckBox(page, fontRegular, "Canino", acta.especie === "CANINO", petLeft + 62, py, 10);
  drawCheckBox(page, fontRegular, "Felino", acta.especie === "FELINO", petLeft + 142, py, 10);

  const otroX = petLeft + 250;
  page.drawText("Otro", {
    x: otroX,
    y: py,
    size: 10,
    font: fontBold,
    color: COLORS.ink,
  });
  const otroBoxX = otroX + 32;
  const otroBoxW = petLeft + petWidth - otroBoxX;
  page.drawRectangle({
    x: otroBoxX,
    y: py - 5,
    width: otroBoxW,
    height: 20,
    borderColor: COLORS.ink,
    borderWidth: 0.9,
  });
  if (acta.especie === "OTRO" && acta.especieOtro) {
    page.drawText(truncateText(acta.especieOtro, fontRegular, 9.5, otroBoxW - 10), {
      x: otroBoxX + 5,
      y: py + 1.5,
      size: 9.5,
      font: fontRegular,
      color: COLORS.ink,
    });
  }

  // Género y Raza
  py -= 32;
  page.drawText("Género:", {
    x: petLeft,
    y: py,
    size: 10,
    font: fontBold,
    color: COLORS.ink,
  });
  drawCheckBox(page, fontRegular, "Macho", acta.genero === "MACHO", petLeft + 62, py, 10);
  drawCheckBox(page, fontRegular, "Hembra", acta.genero === "HEMBRA", petLeft + 142, py, 10);

  const razaX = petLeft + 250;
  page.drawText("Raza", {
    x: razaX,
    y: py,
    size: 10,
    font: fontBold,
    color: COLORS.ink,
  });
  const razaBoxX = razaX + 32;
  const razaBoxW = petLeft + petWidth - razaBoxX;
  page.drawRectangle({
    x: razaBoxX,
    y: py - 5,
    width: razaBoxW,
    height: 20,
    borderColor: COLORS.ink,
    borderWidth: 0.9,
  });
  if (acta.raza) {
    page.drawText(truncateText(acta.raza, fontRegular, 9.5, razaBoxW - 10), {
      x: razaBoxX + 5,
      y: py + 1.5,
      size: 9.5,
      font: fontRegular,
      color: COLORS.ink,
    });
  }

  // Fechas / Edad vs Peso / Valor
  const leftColW = 258;
  const rightColX = petLeft + leftColW + 18;
  const rightColW = petWidth - leftColW - 18;

  py -= 33;
  drawBoxRow(
    page,
    fontBold,
    fontRegular,
    "Fecha nacimiento:",
    formatDateCL(acta.fechaNacimiento),
    petLeft,
    py,
    leftColW
  );

  // Peso en la columna derecha (misma altura)
  const pesoLabelW = 30;
  const pesoUnitW = 26;
  const pesoBoxX = rightColX + pesoLabelW;
  const pesoBoxW = rightColW - pesoLabelW - pesoUnitW - 6;
  page.drawText("Peso", {
    x: rightColX,
    y: py + 1,
    size: 10,
    font: fontBold,
    color: COLORS.ink,
  });
  page.drawRectangle({
    x: pesoBoxX,
    y: py - 5,
    width: pesoBoxW,
    height: 20,
    borderColor: COLORS.ink,
    borderWidth: 0.9,
  });
  const pesoText =
    acta.pesoKg !== null && acta.pesoKg !== undefined
      ? sanitizeText(formatWeight(acta.pesoKg).replace(" kg", ""))
      : "";
  if (pesoText) {
    const pesoTextW = fontBold.widthOfTextAtSize(pesoText, 10);
    page.drawText(pesoText, {
      x: pesoBoxX + (pesoBoxW - pesoTextW) / 2,
      y: py + 1.5,
      size: 10,
      font: fontBold,
      color: COLORS.ink,
    });
  }
  page.drawText("Kgs.", {
    x: pesoBoxX + pesoBoxW + 6,
    y: py + 1,
    size: 10,
    font: fontBold,
    color: COLORS.ink,
  });

  py -= 28;
  drawBoxRow(
    page,
    fontBold,
    fontRegular,
    "Fecha fallecimiento:",
    formatDateCL(acta.fechaFallecimiento),
    petLeft,
    py,
    leftColW
  );

  py -= 28;
  drawBoxRow(
    page,
    fontBold,
    fontRegular,
    "Edad:",
    acta.edadTexto || "",
    petLeft,
    py,
    leftColW
  );

  // Valor Servicio en columna derecha (alineado con Edad)
  const valorLabel = "Valor Servicio:";
  page.drawText(valorLabel, {
    x: rightColX,
    y: py + 1,
    size: 9.5,
    font: fontBold,
    color: COLORS.ink,
  });
  const valorBoxX = rightColX + 74;
  const valorBoxW = rightColW - 74;
  page.drawRectangle({
    x: valorBoxX,
    y: py - 7,
    width: valorBoxW,
    height: 24,
    color: COLORS.white,
    borderColor: COLORS.ink,
    borderWidth: 1.5,
  });
  const valorText = sanitizeText(`${formatCLP(acta.valorServicio)}.-`);
  const valorTextW = fontBold.widthOfTextAtSize(valorText, 11.5);
  page.drawText(valorText, {
    x: valorBoxX + Math.max(4, (valorBoxW - valorTextW) / 2),
    y: py + 1,
    size: 11.5,
    font: fontBold,
    color: COLORS.ink,
  });

  // === Nota importante ===
  y = petBoxBottom - 14;
  const disclaimerBody = BRAND.disclaimer.replace(/^Importante:\s*/i, "");
  const disclaimerFontSize = 8;
  const disclaimerLines = wrapText(
    `Importante: ${disclaimerBody}`,
    fontBold,
    disclaimerFontSize,
    CONTENT_WIDTH - 28,
    3
  );
  const noteHeight = Math.max(28, disclaimerLines.length * 12 + 12);
  page.drawRectangle({
    x: LEFT,
    y: y - noteHeight,
    width: CONTENT_WIDTH,
    height: noteHeight,
    color: COLORS.goldSoft,
    borderColor: COLORS.goldBorder,
    borderWidth: 0.9,
  });
  disclaimerLines.forEach((line, idx) => {
    const f = idx === 0 ? fontBold : fontRegular;
    const lineW = f.widthOfTextAtSize(line, disclaimerFontSize);
    page.drawText(line, {
      x: LEFT + (CONTENT_WIDTH - lineW) / 2,
      y: y - 15 - idx * 12,
      size: disclaimerFontSize,
      font: f,
      color: COLORS.ink,
    });
  });

  // === Observaciones adicionales ===
  const adicionalesList = Array.isArray(acta.adicionales)
    ? acta.adicionales
    : [];
  const hasAdicionales = adicionalesList.length > 0;

  y -= noteHeight + 18;
  page.drawText("OBSERVACIONES ADICIONALES:", {
    x: LEFT,
    y,
    size: 8.5,
    font: fontBold,
    color: COLORS.ink,
  });

  const obsLines = wrapText(
    acta.observaciones || "",
    fontRegular,
    9,
    CONTENT_WIDTH - 8,
    hasAdicionales ? 2 : 4
  );
  const obsLineHeight = 12;
  const obsMinRows = hasAdicionales ? 1 : 3;
  const obsRows = Math.max(obsMinRows, obsLines.length);
  const obsBottomY = y - 10 - obsRows * obsLineHeight;

  obsLines.forEach((line, idx) => {
    page.drawText(line, {
      x: LEFT + 2,
      y: y - 16 - idx * obsLineHeight,
      size: 9,
      font: fontRegular,
      color: COLORS.ink,
    });
  });

  page.drawLine({
    start: { x: LEFT, y: obsBottomY },
    end: { x: RIGHT, y: obsBottomY },
    thickness: 0.8,
    color: COLORS.ink,
  });

  // === Detalle de valores (si incluye adicionales) ===
  let afterObsY = obsBottomY;
  if (hasAdicionales) {
    const detTopY = obsBottomY - 10;
    const rowH = 12.5;
    const totalRows = 1 + adicionalesList.length; // servicio + adicionales
    const detHeight = 18 + totalRows * rowH + 18;
    const detBottomY = detTopY - detHeight;

    page.drawRectangle({
      x: LEFT,
      y: detBottomY,
      width: CONTENT_WIDTH,
      height: detHeight,
      color: COLORS.goldSoft,
      borderColor: COLORS.ink,
      borderWidth: 1.1,
    });

    page.drawText("DETALLE DE VALORES", {
      x: LEFT + 12,
      y: detTopY - 12,
      size: 7.5,
      font: fontBold,
      color: COLORS.ink,
    });

    let dy = detTopY - 25;
    const drawDetRow = (label, amount, bold = false) => {
      const f = bold ? fontBold : fontRegular;
      const sz = bold ? 9 : 8.2;
      const lText = sanitizeText(label);
      const aText = sanitizeText(`${formatCLP(amount)}.-`);
      page.drawText(lText, { x: LEFT + 12, y: dy, size: sz, font: f, color: COLORS.ink });
      const aw = f.widthOfTextAtSize(aText, sz);
      page.drawText(aText, { x: RIGHT - 12 - aw, y: dy, size: sz, font: f, color: COLORS.ink });
    };

    drawDetRow("Servicio de cremación", Number(acta.valorServicio) || 0);
    dy -= rowH;

    let totalAdic = 0;
    for (const item of adicionalesList) {
      const val = Number(item?.valor) || 0;
      totalAdic += val;
      drawDetRow(ADICIONAL_LABEL[item.tipo] || item.tipo, val);
      dy -= rowH;
    }

    page.drawLine({
      start: { x: LEFT + 12, y: dy + 7 },
      end: { x: RIGHT - 12, y: dy + 7 },
      thickness: 1,
      color: COLORS.ink,
    });
    dy -= 4;
    drawDetRow("TOTAL", (Number(acta.valorServicio) || 0) + totalAdic, true);

    afterObsY = detBottomY;
  }

  // === Firmas ===
  const sigColGap = 44;
  const sigColW = (CONTENT_WIDTH - sigColGap) / 2;
  const sigLeftX = LEFT;
  const sigRightX = LEFT + sigColW + sigColGap;
  const footerLineY = OUTER_MARGIN + 58; // ~86 pt
  const sigLineY = footerLineY + 28; // ~114 pt
  const availableAboveSig = Math.max(24, afterObsY - sigLineY - 12);
  const imgBoxH = Math.min(hasAdicionales ? 46 : 62, availableAboveSig);

  const [clientSigImg, receptorSigImg] = await Promise.all([
    embedSignatureImage(pdfDoc, acta.firmaCliente),
    embedSignatureImage(pdfDoc, acta.firmaReceptor),
  ]);

  function drawSignatureBlock(x, image, title, subtitle) {
    const imgBoxW = sigColW - 12;
    if (image) {
      const scaled = image.scaleToFit(imgBoxW, imgBoxH);
      page.drawImage(image, {
        x: x + (sigColW - scaled.width) / 2,
        y: sigLineY + 5,
        width: scaled.width,
        height: scaled.height,
      });
    } else {
      const noSig = "Sin firma";
      const noSigW = fontItalic.widthOfTextAtSize(noSig, 9);
      page.drawText(noSig, {
        x: x + (sigColW - noSigW) / 2,
        y: sigLineY + 24,
        size: 9,
        font: fontItalic,
        color: COLORS.muted,
      });
    }

    page.drawLine({
      start: { x, y: sigLineY },
      end: { x: x + sigColW, y: sigLineY },
      thickness: 0.9,
      color: COLORS.ink,
    });

    const titleW = fontBold.widthOfTextAtSize(title, 9);
    page.drawText(title, {
      x: x + (sigColW - titleW) / 2,
      y: sigLineY - 13,
      size: 9,
      font: fontBold,
      color: COLORS.ink,
    });

    const sub = truncateText(subtitle, fontRegular, 8, sigColW);
    const subW = fontRegular.widthOfTextAtSize(sub, 8);
    page.drawText(sub, {
      x: x + (sigColW - subW) / 2,
      y: sigLineY - 24,
      size: 8,
      font: fontRegular,
      color: COLORS.muted,
    });
  }

  drawSignatureBlock(
    sigLeftX,
    clientSigImg,
    "Firma Cliente/Tutor",
    acta.clienteNombre
  );
  drawSignatureBlock(
    sigRightX,
    receptorSigImg,
    "Firma Receptor PetMemories",
    `Nombre: ${acta.receptorNombre || ""}`
  );

  // === Footer de marca + Folio ===
  page.drawLine({
    start: { x: LEFT, y: footerLineY },
    end: { x: RIGHT, y: footerLineY },
    thickness: 0.9,
    color: COLORS.borderWarm,
  });

  const phonesText = BRAND.phones.join("   |   ");
  page.drawText(sanitizeText(phonesText), {
    x: LEFT,
    y: footerLineY - 26,
    size: 8.5,
    font: fontBold,
    color: COLORS.ink,
  });
  page.drawText(sanitizeText(BRAND.website), {
    x: LEFT,
    y: footerLineY - 43,
    size: 8.5,
    font: fontRegular,
    color: COLORS.muted,
  });

  drawLogoBadge(page, fontSerifBold, RIGHT - 122, footerLineY - 33, 24);

  const folioLabel = "ACTA N°";
  const folioLabelW = fontBold.widthOfTextAtSize(folioLabel, 8);
  page.drawText(folioLabel, {
    x: RIGHT - folioLabelW,
    y: footerLineY - 23,
    size: 8,
    font: fontBold,
    color: COLORS.muted,
  });

  const folioSize = 20;
  const folioW = fontMonoBold.widthOfTextAtSize(folio, folioSize);
  page.drawText(folio, {
    x: RIGHT - folioW,
    y: footerLineY - 45,
    size: folioSize,
    font: fontMonoBold,
    color: COLORS.ink,
  });

  // === Sello ANULADA ===
  if (acta.estado === "ANULADA") {
    const stampText = "ANULADA";
    const stampSize = 54;
    const textW = fontBold.widthOfTextAtSize(stampText, stampSize);
    page.drawText(stampText, {
      x: PAGE_WIDTH / 2 - textW / 2 + 12,
      y: PAGE_HEIGHT / 2 - 48,
      size: stampSize,
      font: fontBold,
      color: COLORS.anulada,
      opacity: 0.16,
      rotate: degrees(24),
    });
  }

  return pdfDoc.save();
}
