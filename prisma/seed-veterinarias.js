import "dotenv/config";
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

const VETERINARIAS = [
  {
    nombre: "ANIMAL MEDICAL CENTER VALDIVIA",
    direccion: "SAN MARTÍN #475",
    telefono: "63 2 213223",
    contacto: null,
  },
  {
    nombre: "CENTRO CLÍNICO VETERINARIO UPLANI",
    direccion: "BRASIL 320, LOCAL 3, INÉS DE SUÁREZ",
    telefono: "+56 9 7359 8004",
    contacto: null,
  },
  {
    nombre: "CENTRO INTEGRAL VET",
    direccion: "AV. FRANCIA 2565",
    telefono: "63 2 201298",
    contacto: null,
  },
  {
    nombre: "CLÍNICA ESTACIÓN MASCOTAS",
    direccion: "SAN MARTÍN 475",
    telefono: "63 2 213223",
    contacto: null,
  },
  {
    nombre: "CLÍNICA VETERINARIA BOROSCHEK",
    direccion: "HUEMUL 596",
    telefono: "(63) 2211101",
    contacto: null,
  },
  {
    nombre: "CLÍNICA VETERINARIA DE LOS RÍOS",
    direccion: "AV. FRANCIA 0300",
    telefono: "+56 9 9139 6267",
    contacto: null,
  },
  {
    nombre: "CLÍNICA VETERINARIA EL BOSQUE",
    direccion: "AVDA. CIRCUNVALACIÓN #2242",
    telefono: "+56 2 2558 5658",
    contacto: null,
  },
  {
    nombre: "CLÍNICA VETERINARIA PICARTE",
    direccion: "PICARTE 3631",
    telefono: "63 2 204820 | +56 9 6627 5096",
    contacto: null,
  },
  {
    nombre: "CLÍNICA VETERINARIA REGIONAL",
    direccion: "ITALIA 1760",
    telefono: "+56 63 220 4420",
    contacto: null,
  },
  {
    nombre: "CLÍNICA VETERINARIA RUBÉN DARÍO",
    direccion: "RUBÉN DARÍO 146",
    telefono: "(63) 2572547",
    contacto: null,
  },
  {
    nombre: "CLÍNICA VETERINARIA VALDIVIA",
    direccion: "CAMILO HENRÍQUEZ 769",
    telefono: null,
    contacto: null,
  },
  {
    nombre: "CLÍNICA VETERINARIA VETVAL",
    direccion: "P. AGUIRRE CERDA 1102",
    telefono: null,
    contacto: null,
  },
  {
    nombre: "DOGTORCAT VETERINARIA",
    direccion: "RUBÉN DARÍO 180",
    telefono: "(42) 244 8632",
    contacto: null,
  },
  {
    nombre: "DR BOETT",
    direccion: "AV. PICARTE 2876",
    telefono: "+56 9 4926 3017",
    contacto: null,
  },
  {
    nombre: "EL ACUARIO - VALDIVIA",
    direccion: "ANÍBAL PINTO 1646",
    telefono: "+56 9 3635 3739",
    contacto: null,
  },
  {
    nombre: "HOSPITAL CLÍNICO VETERINARIO",
    direccion: "CAMINO FUNDO TEJA NORTE S/N",
    telefono: "+56 9 3775 8382 | +56 63 2221215",
    contacto: null,
  },
  {
    nombre: "LAVET - LABORATORIO CLÍNICO VETERINARIO",
    direccion: "CARAMPANGUE 595",
    telefono: null,
    contacto: null,
  },
  {
    nombre: "PIPE VETERA",
    direccion: null,
    telefono: "+56 9 6167 2043",
    contacto: null,
  },
  {
    nombre: "SAFARI VET LIDER VALDIVIA",
    direccion: "LIDER DE BUERAS - VALDIVIA",
    telefono: null,
    contacto: null,
  },
  {
    nombre: "VALDIPETS - CLÍNICA VETERINARIA Y PELUQUERÍA CANINA",
    direccion: "LOS PELÚES 440",
    telefono: "+56 9 6125 4532",
    contacto: null,
  },
  {
    nombre: "VERVET - VETERINARIA VALDIVIA",
    direccion: "AVDA. RAMÓN PICARTE 2380",
    telefono: "+56 9 7979 2113",
    contacto: null,
  },
  {
    nombre: "VETCHIC VALDIVIA",
    direccion: "AVENIDA ERRÁZURIZ 2169 B",
    telefono: "+56 9 5700 1862",
    contacto: "VETERINARIA PAULINA",
  },
  {
    nombre: "VETERINARIA A DOMICILIO - DRA KHALIA PORRAS",
    direccion: null,
    telefono: "+56 9 9518 5627",
    contacto: "DRA. KHALIA PORRAS",
  },
  {
    nombre: "VETERINARIA A DOMICILIO EN VALDIVIA",
    direccion: null,
    telefono: "+56 9 5993 9352",
    contacto: null,
  },
  {
    nombre: "VETERINARIA CAUPOLICÁN",
    direccion: "CAUPOLICÁN 294",
    telefono: "(63) 2213403",
    contacto: null,
  },
  {
    nombre: "VETERINARIA HAPPY PET",
    direccion: "ERRÁZURIZ 1783",
    telefono: "63 2 298388 | +56 9 9139 4187",
    contacto: null,
  },
  {
    nombre: "VETERINARIA LOS FUNDADORES",
    direccion: "INTENDENTE LUIS DAMANN ASENJO 1053",
    telefono: "+56 9 9797 4734",
    contacto: null,
  },
  {
    nombre: "VETERINARIA MOBIL - VALDIVIA",
    direccion: "CALLE LOS HELECHOS 735",
    telefono: "(63) 2205102",
    contacto: null,
  },
  {
    nombre: "VETERINARIA MUNICIPAL DE VALDIVIA",
    direccion: "STA. BERNARDITA 450, 498",
    telefono: "+56 63 2 295676",
    contacto: null,
  },
  {
    nombre: "VETERINARIA PATITAS PET",
    direccion: "CAMILO HENRÍQUEZ 896 LOCAL 2",
    telefono: "+56 9 5338 4792",
    contacto: null,
  },
  {
    nombre: "VETERINARIA VALDPET",
    direccion: "ERNESTO RIQUELME 323",
    telefono: "+56 9 3775 9964",
    contacto: null,
  },
];

async function main() {
  console.log(`Cargando ${VETERINARIAS.length} veterinarias...`);
  let inserted = 0;

  for (const vet of VETERINARIAS) {
    await prisma.veterinaria.upsert({
      where: { nombre: vet.nombre },
      update: {
        direccion: vet.direccion,
        telefono: vet.telefono,
        contacto: vet.contacto,
        activa: true,
      },
      create: {
        nombre: vet.nombre,
        direccion: vet.direccion,
        telefono: vet.telefono,
        contacto: vet.contacto,
        activa: true,
      },
    });
    inserted += 1;
  }

  console.log(`Listo: ${inserted} veterinarias creadas/actualizadas.`);
}

main()
  .catch((err) => {
    console.error("Error cargando veterinarias:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
