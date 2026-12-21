export function formatFolio(folio) {
  if (folio === null || folio === undefined || Number.isNaN(Number(folio))) {
    return "000000";
  }
  return String(folio).padStart(6, "0");
}

export function formatCLP(amount) {
  const value = Number(amount) || 0;
  return new Intl.NumberFormat("es-CL", {
    style: "currency",
    currency: "CLP",
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(amount) {
  const value = Number(amount) || 0;
  return new Intl.NumberFormat("es-CL", {
    maximumFractionDigits: 0,
  }).format(value);
}

/**
 * Formatea una fecha ISO/Date (solo parte de fecha) a DD-MM-YYYY evitando desfase por zona horaria.
 */
export function formatDateCL(value) {
  if (!value) return "";
  const str = typeof value === "string" ? value : value.toISOString();
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return "";
  const [, year, month, day] = match;
  return `${day}-${month}-${year}`;
}

/**
 * Convierte una fecha a YYYY-MM-DD para inputs <input type="date" />.
 */
export function toDateInputValue(value) {
  if (!value) return "";
  const str = typeof value === "string" ? value : value.toISOString();
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[1]}-${match[2]}-${match[3]}` : "";
}

/**
 * Fecha actual en zona horaria de Chile (YYYY-MM-DD).
 */
export function getTodayCL() {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Santiago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(new Date());
}

/**
 * Hora actual en zona horaria de Chile (HH:mm).
 */
export function getNowTimeCL() {
  const formatter = new Intl.DateTimeFormat("es-CL", {
    timeZone: "America/Santiago",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  return formatter.format(new Date());
}

/**
 * Calcula una edad legible ("1 año", "8 meses", "5 años 3 meses", "2 semanas")
 * entre fecha de nacimiento y fallecimiento (o hoy si no hay fecha de fallecimiento).
 */
export function calculateAgeText(birthDateStr, endDateStr) {
  if (!birthDateStr) return "";
  const bMatch = birthDateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!bMatch) return "";

  const endStr = endDateStr || getTodayCL();
  const eMatch = endStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!eMatch) return "";

  const bYear = Number(bMatch[1]);
  const bMonth = Number(bMatch[2]) - 1;
  const bDay = Number(bMatch[3]);
  const eYear = Number(eMatch[1]);
  const eMonth = Number(eMatch[2]) - 1;
  const eDay = Number(eMatch[3]);

  const birth = new Date(Date.UTC(bYear, bMonth, bDay));
  const end = new Date(Date.UTC(eYear, eMonth, eDay));
  if (end < birth) return "";

  let years = eYear - bYear;
  let months = eMonth - bMonth;
  let days = eDay - bDay;

  if (days < 0) {
    months -= 1;
    const prevMonth = new Date(Date.UTC(eYear, eMonth, 0));
    days += prevMonth.getUTCDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  if (years >= 1) {
    const yearLabel = years === 1 ? "1 año" : `${years} años`;
    if (months > 0) {
      const monthLabel = months === 1 ? "1 mes" : `${months} meses`;
      return `${yearLabel} ${monthLabel}`;
    }
    return yearLabel;
  }
  if (months >= 1) {
    return months === 1 ? "1 mes" : `${months} meses`;
  }
  if (days >= 7) {
    const weeks = Math.floor(days / 7);
    return weeks === 1 ? "1 semana" : `${weeks} semanas`;
  }
  return days === 1 ? "1 día" : `${days} días`;
}

/**
 * Construye una fecha UTC medianoche desde YYYY-MM-DD para columnas @db.Date en Prisma.
 */
export function parseDateOnly(dateStr) {
  if (!dateStr) return null;
  const match = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const [, year, month, day] = match;
  return new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
}

export function formatWeight(peso) {
  if (peso === null || peso === undefined || peso === "") return "—";
  const num = Number(peso);
  if (Number.isNaN(num)) return "—";
  return `${num.toLocaleString("es-CL", { maximumFractionDigits: 2 })} kg`;
}

export function getInitials(name) {
  if (!name) return "PM";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

export function buildWhatsAppLink(acta) {
  const digits = String(acta.clienteTelefono || "").replace(/\D/g, "");
  if (!digits) return null;
  const phone = digits.startsWith("56") ? digits : `56${digits}`;
  const msg = [
    `Hola ${acta.clienteNombre},`,
    `Desde *PetMemories* le enviamos el resumen de su Acta de Recepción:`,
    `• Folio: N°${formatFolio(acta.folio)}`,
    `• Fecha: ${formatDateCL(acta.fecha)} ${acta.hora}`,
    `• Mascota: ${acta.mascotaNombre}`,
    `• Valor Servicio: ${formatCLP(acta.valorServicio)}`,
    ``,
    `El peso registrado es referencial hasta su confirmación en la balanza electrónica de PetMemories.`,
    `Acompañándolos con cariño, equipo PetMemories.`,
  ].join("\n");
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
}

export function escapeCsvCell(value) {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (/[;"\n\r,]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
