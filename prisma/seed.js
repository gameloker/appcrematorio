import "dotenv/config";
import bcrypt from "bcryptjs";
import pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  console.error("Error: DATABASE_URL no está definida en .env");
  process.exit(1);
}

const pool = new pg.Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

function d(iso) {
  return new Date(`${iso}T00:00:00.000Z`);
}

function daysAgoIso(days) {
  const dt = new Date();
  dt.setUTCDate(dt.getUTCDate() - days);
  return dt.toISOString().slice(0, 10);
}

async function main() {
  console.log("Sembrando datos iniciales de PetMemories...");

  const adminPassword = await bcrypt.hash("Admin1234!", 10);
  const receptorPassword = await bcrypt.hash("Pet1234!", 10);

  const admin = await prisma.usuario.upsert({
    where: { email: "admin@petmemories.cl" },
    update: {},
    create: {
      nombre: "Administrador PetMemories",
      email: "admin@petmemories.cl",
      passwordHash: adminPassword,
      telefono: "+569 63603802",
      rol: "ADMIN",
      activo: true,
    },
  });

  const camila = await prisma.usuario.upsert({
    where: { email: "camila@petmemories.cl" },
    update: {},
    create: {
      nombre: "Camila Morales",
      email: "camila@petmemories.cl",
      passwordHash: receptorPassword,
      telefono: "+569 94883420",
      rol: "RECEPTOR",
      activo: true,
    },
  });

  const matias = await prisma.usuario.upsert({
    where: { email: "matias@petmemories.cl" },
    update: {},
    create: {
      nombre: "Matías Rojas",
      email: "matias@petmemories.cl",
      passwordHash: receptorPassword,
      telefono: "+569 99798233",
      rol: "RECEPTOR",
      activo: true,
    },
  });

  const existingActas = await prisma.acta.count();
  if (existingActas > 0) {
    console.log(`Ya existen ${existingActas} actas. Se omite creación de ejemplos.`);
    return;
  }

  const samples = [
    {
      folio: 519,
      fecha: d(daysAgoIso(0)),
      hora: "12:00",
      clienteNombre: "Lesly Muñoz",
      clienteDireccion: "Pasaje Oviedo 190 Villa Asturias",
      clienteTelefono: "+56997436993",
      clienteCorreo: "",
      retiroEnVeterinaria: true,
      veterinariaNombre: "REGIONAL",
      mascotaNombre: "Yuki",
      especie: "FELINO",
      genero: "HEMBRA",
      raza: "Doméstico pelo corto",
      fechaNacimiento: d("2025-11-17"),
      fechaFallecimiento: d(daysAgoIso(0)),
      edadTexto: "1 año",
      pesoKg: 4,
      valorServicio: 175000,
      observaciones: "Registro de ejemplo basado en acta física N°000519.",
      receptorNombre: camila.nombre,
      creadoPorId: camila.id,
    },
    {
      folio: 520,
      fecha: d(daysAgoIso(1)),
      hora: "10:30",
      clienteNombre: "Francisca Aguilera",
      clienteDireccion: "Camino Santa Elvira s/n Parcela 3",
      clienteTelefono: "+56982341122",
      clienteCorreo: "francisca.a@ejemplo.cl",
      retiroEnVeterinaria: true,
      veterinariaNombre: "Vet Central",
      mascotaNombre: "Toby",
      especie: "CANINO",
      genero: "MACHO",
      raza: "Golden Retriever",
      fechaNacimiento: d("2014-05-12"),
      fechaFallecimiento: d(daysAgoIso(1)),
      edadTexto: "12 años",
      pesoKg: 28.5,
      valorServicio: 245000,
      observaciones: "Entrega de urna de madera solicitada.",
      receptorNombre: matias.nombre,
      creadoPorId: matias.id,
    },
    {
      folio: 521,
      fecha: d(daysAgoIso(3)),
      hora: "16:15",
      clienteNombre: "Diego Contreras",
      clienteDireccion: "Av. España 845 Depto 402",
      clienteTelefono: "+56971122334",
      clienteCorreo: "diego.c@ejemplo.cl",
      retiroEnVeterinaria: false,
      veterinariaNombre: null,
      mascotaNombre: "Luna",
      especie: "FELINO",
      genero: "HEMBRA",
      raza: "Siamés",
      fechaNacimiento: d("2018-02-10"),
      fechaFallecimiento: d(daysAgoIso(3)),
      edadTexto: "8 años",
      pesoKg: 3.8,
      valorServicio: 165000,
      observaciones: "",
      receptorNombre: camila.nombre,
      creadoPorId: camila.id,
    },
    {
      folio: 522,
      fecha: d(daysAgoIso(5)),
      hora: "09:45",
      clienteNombre: "Carolina Vega",
      clienteDireccion: "Los Aromos 128",
      clienteTelefono: "+56966554433",
      clienteCorreo: null,
      retiroEnVeterinaria: true,
      veterinariaNombre: "REGIONAL",
      mascotaNombre: "Rocky",
      especie: "CANINO",
      genero: "MACHO",
      raza: "Mestizo",
      fechaNacimiento: d("2012-08-01"),
      fechaFallecimiento: d(daysAgoIso(5)),
      edadTexto: "14 años",
      pesoKg: 19.2,
      valorServicio: 215000,
      observaciones: "Se incluye huella conmemorativa.",
      receptorNombre: admin.nombre,
      creadoPorId: admin.id,
    },
    {
      folio: 523,
      fecha: d(daysAgoIso(8)),
      hora: "14:20",
      clienteNombre: "Tomás Herrera",
      clienteDireccion: "Las Encinas 512",
      clienteTelefono: "+56993322110",
      clienteCorreo: "tomas.h@ejemplo.cl",
      retiroEnVeterinaria: false,
      veterinariaNombre: null,
      mascotaNombre: "Copito",
      especie: "OTRO",
      especieOtro: "Conejo",
      genero: "MACHO",
      raza: "Enano holandés",
      fechaNacimiento: d("2021-04-15"),
      fechaFallecimiento: d(daysAgoIso(8)),
      edadTexto: "5 años",
      pesoKg: 1.6,
      valorServicio: 135000,
      observaciones: "Retiro a domicilio coordinado por WhatsApp.",
      receptorNombre: matias.nombre,
      creadoPorId: matias.id,
    },
    {
      folio: 524,
      fecha: d(daysAgoIso(14)),
      hora: "11:10",
      clienteNombre: "Valentina Soto",
      clienteDireccion: "Calle Larga 2310",
      clienteTelefono: "+56955443322",
      clienteCorreo: "vale.soto@ejemplo.cl",
      retiroEnVeterinaria: true,
      veterinariaNombre: "Clínica Huellas",
      mascotaNombre: "Kira",
      especie: "CANINO",
      genero: "HEMBRA",
      raza: "Poodle",
      fechaNacimiento: d("2015-09-20"),
      fechaFallecimiento: d(daysAgoIso(14)),
      edadTexto: "11 años",
      pesoKg: 6.4,
      valorServicio: 185000,
      observaciones: "",
      receptorNombre: camila.nombre,
      creadoPorId: camila.id,
    },
  ];

  for (const item of samples) {
    await prisma.acta.create({ data: item });
  }

  console.log("Datos iniciales creados correctamente.");
  console.log("Admin: admin@petmemories.cl / Admin1234!");
  console.log("Receptores: camila@petmemories.cl, matias@petmemories.cl / Pet1234!");
}

main()
  .catch((err) => {
    console.error("Error al sembrar datos:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
