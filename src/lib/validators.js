import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().email("Ingresa un correo válido"),
  password: z.string().min(1, "Ingresa tu contraseña"),
});

export const bootstrapAdminSchema = z.object({
  nombre: z.string().trim().min(2, "Ingresa tu nombre completo").max(120),
  email: z.string().trim().email("Ingresa un correo válido"),
  telefono: z.string().trim().max(40).optional().or(z.literal("")),
  password: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres")
    .max(100),
});

export const createUserSchema = z.object({
  nombre: z.string().trim().min(2, "El nombre es obligatorio").max(120),
  email: z.string().trim().email("Ingresa un correo válido"),
  telefono: z.string().trim().max(40).optional().or(z.literal("")),
  rol: z.enum(["ADMIN", "RECEPTOR"]).default("RECEPTOR"),
  password: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres")
    .max(100),
});

export const updateUserSchema = z.object({
  nombre: z.string().trim().min(2, "El nombre es obligatorio").max(120),
  email: z.string().trim().email("Ingresa un correo válido"),
  telefono: z.string().trim().max(40).optional().or(z.literal("")),
  rol: z.enum(["ADMIN", "RECEPTOR"]),
  activo: z.boolean(),
  password: z
    .string()
    .min(6, "La contraseña debe tener al menos 6 caracteres")
    .max(100)
    .optional()
    .or(z.literal("")),
});

export const updateProfileSchema = z.object({
  nombre: z.string().trim().min(2, "El nombre es obligatorio").max(120),
  telefono: z.string().trim().max(40).optional().or(z.literal("")),
  firmaPredeterminada: z.string().max(500000).nullable().optional(),
  passwordActual: z.string().optional().or(z.literal("")),
  passwordNueva: z
    .string()
    .min(6, "La nueva contraseña debe tener al menos 6 caracteres")
    .max(100)
    .optional()
    .or(z.literal("")),
});

export const actaSchema = z
  .object({
    fecha: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Selecciona una fecha válida"),
    hora: z
      .string()
      .regex(/^\d{2}:\d{2}$/, "Ingresa una hora válida (HH:mm)"),
    clienteNombre: z
      .string()
      .trim()
      .min(2, "El nombre del cliente/tutor es obligatorio")
      .max(160),
    clienteDireccion: z.string().trim().max(240).optional().or(z.literal("")),
    clienteTelefono: z
      .string()
      .trim()
      .min(6, "El teléfono es obligatorio")
      .max(40),
    clienteCorreo: z
      .string()
      .trim()
      .email("Ingresa un correo válido")
      .optional()
      .or(z.literal("")),
    retiroEnVeterinaria: z.boolean().default(false),
    veterinariaNombre: z.string().trim().max(160).optional().or(z.literal("")),
    veterinariaId: z.string().trim().max(64).optional().nullable().or(z.literal("")),
    tipoServicio: z
      .enum(["INDIVIDUAL", "COMUNITARIO"])
      .default("INDIVIDUAL")
      .optional(),
    estadoOperativo: z
      .enum(["RECIBIDA", "EN_CREMACION", "LISTA_PARA_ENTREGA", "ENTREGADA"])
      .default("RECIBIDA")
      .optional(),
    medioPago: z
      .enum(["EFECTIVO", "TRANSFERENCIA", "TARJETA", "OTRO"])
      .optional()
      .nullable()
      .or(z.literal("")),
    estadoPago: z
      .enum(["PENDIENTE", "PAGADO"])
      .default("PENDIENTE")
      .optional(),
    canalLlegada: z.string().trim().max(80).optional().or(z.literal("")),
    mascotaNombre: z
      .string()
      .trim()
      .min(1, "El nombre de la mascota es obligatorio")
      .max(120),
    especie: z.enum(["CANINO", "FELINO", "OTRO"], {
      error: "Selecciona una especie",
    }),
    especieOtro: z.string().trim().max(80).optional().or(z.literal("")),
    genero: z.enum(["MACHO", "HEMBRA"], {
      error: "Selecciona el género",
    }),
    raza: z.string().trim().max(100).optional().or(z.literal("")),
    fechaNacimiento: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha de nacimiento inválida")
      .optional()
      .or(z.literal("")),
    fechaFallecimiento: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha de fallecimiento inválida")
      .optional()
      .or(z.literal("")),
    edadTexto: z.string().trim().max(60).optional().or(z.literal("")),
    pesoKg: z
      .union([z.number(), z.string()])
      .optional()
      .transform((val) => {
        if (val === "" || val === null || val === undefined) return null;
        const normalized = String(val).replace(",", ".");
        const num = Number(normalized);
        return Number.isFinite(num) ? num : NaN;
      })
      .refine((val) => val === null || (val >= 0 && val <= 300), {
        message: "Ingresa un peso válido en kg (0 a 300)",
      }),
    valorServicio: z
      .union([z.number(), z.string()])
      .transform((val) => {
        const cleaned = String(val ?? "").replace(/[^\d]/g, "");
        return cleaned ? Number(cleaned) : NaN;
      })
      .refine((val) => Number.isFinite(val) && val >= 0 && val <= 50000000, {
        message: "Ingresa un valor de servicio válido",
      }),
    adicionales: z
      .array(
        z.object({
          tipo: z.string().trim().min(1, "Tipo de adicional inválido").max(60),
          valor: z
            .union([z.number(), z.string()])
            .transform((val) => {
              const cleaned = String(val ?? "").replace(/[^\d]/g, "");
              return cleaned ? Number(cleaned) : 0;
            })
            .refine(
              (val) => Number.isFinite(val) && val >= 0 && val <= 50000000,
              {
                message: "Ingresa un valor válido para el adicional",
              }
            ),
        })
      )
      .optional()
      .default([]),
    observaciones: z.string().trim().max(2000).optional().or(z.literal("")),
    firmaCliente: z.string().max(600000).nullable().optional(),
    firmaReceptor: z.string().max(600000).nullable().optional(),
    receptorNombre: z.string().trim().max(120).optional().or(z.literal("")),
    folio: z
      .union([z.number(), z.string()])
      .optional()
      .transform((val) => {
        if (val === "" || val === null || val === undefined) return undefined;
        const num = Number(String(val).replace(/[^\d]/g, ""));
        return Number.isInteger(num) && num > 0 ? num : NaN;
      })
      .refine((val) => val === undefined || (val >= 1 && val <= 9999999), {
        message: "El folio debe ser un número entero positivo",
      }),
  })
  .superRefine((data, ctx) => {
    if (data.especie === "OTRO" && !data.especieOtro?.trim()) {
      ctx.addIssue({
        code: "custom",
        path: ["especieOtro"],
        message: "Especifica la especie",
      });
    }
  });

export function formatZodError(error) {
  const fields = {};
  for (const issue of error.issues || []) {
    const key = issue.path.join(".") || "general";
    if (!fields[key]) fields[key] = issue.message;
  }
  return fields;
}

export const categoriaGastoSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre de la categoría es obligatorio")
    .max(80),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, "Color hexadecimal inválido")
    .default("#C9932B")
    .optional(),
  activa: z.boolean().optional(),
});

export const subcategoriaGastoSchema = z.object({
  categoriaId: z.string().trim().min(1, "Selecciona una categoría"),
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre de la subcategoría es obligatorio")
    .max(80),
  activa: z.boolean().optional(),
});

export const tipoAdicionalSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(2, "El nombre del adicional es obligatorio")
    .max(60),
  activo: z.boolean().optional(),
});

export const gastoSchema = z.object({
  fecha: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Selecciona una fecha válida"),
  categoriaId: z.string().trim().min(1, "Selecciona una categoría"),
  subcategoriaId: z
    .string()
    .trim()
    .optional()
    .nullable()
    .or(z.literal("")),
  monto: z
    .union([z.number(), z.string()])
    .transform((val) => {
      const cleaned = String(val ?? "").replace(/[^\d]/g, "");
      return cleaned ? Number(cleaned) : NaN;
    })
    .refine((val) => Number.isFinite(val) && val > 0 && val <= 100000000, {
      message: "Ingresa un monto válido mayor a 0",
    }),
  descripcion: z.string().trim().max(200).optional().or(z.literal("")),
  proveedor: z.string().trim().max(120).optional().or(z.literal("")),
  medioPago: z
    .enum(["EFECTIVO", "TRANSFERENCIA", "TARJETA", "OTRO"])
    .optional()
    .nullable()
    .or(z.literal("")),
  comprobante: z.string().trim().max(80).optional().or(z.literal("")),
  notas: z.string().trim().max(1000).optional().or(z.literal("")),
});
