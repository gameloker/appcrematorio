import { getPrisma } from "@/lib/prisma";
import { ADICIONALES_OPTIONS } from "@/lib/constants";

export function slugifyAdicionalClave(nombre) {
  return String(nombre || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 50);
}

export async function ensureDefaultTiposAdicionalIfEmpty() {
  const prisma = getPrisma();
  const count = await prisma.tipoAdicional.count();
  if (count > 0) return;

  for (let i = 0; i < ADICIONALES_OPTIONS.length; i += 1) {
    const opt = ADICIONALES_OPTIONS[i];
    await prisma.tipoAdicional.create({
      data: {
        clave: opt.value,
        nombre: opt.label,
        orden: i + 1,
      },
    });
  }
}

export async function getTiposAdicional() {
  const prisma = getPrisma();
  await ensureDefaultTiposAdicionalIfEmpty();
  return prisma.tipoAdicional.findMany({
    orderBy: [{ orden: "asc" }, { nombre: "asc" }],
  });
}
