export const BRAND = {
  name: "PetMemories",
  documentTitle: "ACTA DE RECEPCIÓN MASCOTA",
  website: "www.petmemories.cl",
  websiteUrl: "https://www.petmemories.cl",
  phones: ["+569 63603802", "+569 94883420", "+569 99798233"],
  disclaimer:
    "Importante: El peso de la mascota es referencial hasta que sea confirmado en la balanza electrónica de Petmemories.",
};

export const ESPECIES = [
  { value: "CANINO", label: "Canino", color: "#4C6B8A" },
  { value: "FELINO", label: "Felino", color: "#C9932B" },
  { value: "OTRO", label: "Otro", color: "#7C6F64" },
];

export const ESPECIE_LABEL = {
  CANINO: "Canino",
  FELINO: "Felino",
  OTRO: "Otro",
};

export const GENEROS = [
  { value: "MACHO", label: "Macho", color: "#4C6B8A" },
  { value: "HEMBRA", label: "Hembra", color: "#A96E78" },
];

export const GENERO_LABEL = {
  MACHO: "Macho",
  HEMBRA: "Hembra",
};

export const ROLES = [
  { value: "ADMIN", label: "Administrador" },
  { value: "RECEPTOR", label: "Receptor" },
];

export const ROL_LABEL = {
  ADMIN: "Administrador",
  RECEPTOR: "Receptor",
};

export const ESTADOS_ACTA = [
  { value: "ACTIVA", label: "Activa" },
  { value: "ANULADA", label: "Anulada" },
];

export const DEFAULT_FOLIO_INICIAL = Number(
  process.env.NEXT_PUBLIC_FOLIO_INICIAL || 520
);

export const TARIFAS_PESO = [
  { min: 0, max: 1, precio: 135000 },
  { min: 2, max: 7, precio: 175000 },
  { min: 8, max: 13, precio: 195000 },
  { min: 14, max: 19, precio: 215000 },
  { min: 20, max: 25, precio: 235000 },
  { min: 26, max: 31, precio: 255000 },
  { min: 32, max: 37, precio: 290000 },
  { min: 38, max: 43, precio: 335000 },
  { min: 44, max: 50, precio: 360000 },
  { min: 51, max: 60, precio: 410000 },
];

export function getPrecioPorPeso(pesoInput) {
  if (pesoInput === "" || pesoInput === null || pesoInput === undefined) {
    return null;
  }
  const normalized = String(pesoInput).trim().replace(",", ".");
  const peso = Number(normalized);
  if (!Number.isFinite(peso) || peso < 0) return null;
  const tramo = TARIFAS_PESO.find((t) => peso <= t.max);
  return tramo ? tramo.precio : null;
}
