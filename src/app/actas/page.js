import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSession } from "@/lib/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/prisma";
import { serializeActa } from "@/lib/actas";
import AppShell from "@/components/AppShell";
import ActasListClient from "@/components/ActasListClient";
import DbSetupBanner from "@/components/DbSetupBanner";

export const metadata = {
  title: "Actas",
};

async function ActasListContent() {
  await connection();
  if (!isDatabaseConfigured()) {
    return (
      <AppShell user={{ nombre: "PetMemories", rol: "ADMIN" }}>
        <DbSetupBanner />
      </AppShell>
    );
  }

  const user = await getSession();
  if (!user) redirect("/login?next=/actas");

  const prisma = getPrisma();
  const pageSize = 15;
  const [total, items, usuarios] = await Promise.all([
    prisma.acta.count(),
    prisma.acta.findMany({
      orderBy: [{ fecha: "desc" }, { folio: "desc" }],
      take: pageSize,
      include: {
        creadoPor: {
          select: { id: true, nombre: true, email: true, rol: true },
        },
      },
    }),
    prisma.usuario.findMany({
      select: { id: true, nombre: true },
      orderBy: { nombre: "asc" },
    }),
  ]);

  return (
    <AppShell user={user}>
      <ActasListClient
        initialData={{
          items: items.map(serializeActa),
          total,
          page: 1,
          pageSize,
          totalPages: Math.max(1, Math.ceil(total / pageSize)),
        }}
        usuarios={usuarios}
      />
    </AppShell>
  );
}

export default function ActasPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center text-sm text-muted">
          Cargando actas...
        </div>
      }
    >
      <ActasListContent />
    </Suspense>
  );
}
