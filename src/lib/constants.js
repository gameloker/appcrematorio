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
