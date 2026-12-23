import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSession } from "@/lib/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/prisma";
import AppShell from "@/components/AppShell";
import VeterinariasManager from "@/components/VeterinariasManager";
import DbSetupBanner from "@/components/DbSetupBanner";

export const metadata = {
  title: "Veterinarias",
};

async function VeterinariasContent() {
  await connection();
  if (!isDatabaseConfigured()) {
    return (
      <AppShell user={{ nombre: "PetMemories", rol: "ADMIN" }}>
        <DbSetupBanner />
      </AppShell>
    );
  }

  const user = await getSession();
  if (!user) redirect("/login?next=/veterinarias");

  const prisma = getPrisma();
  const items = await prisma.veterinaria.findMany({
    orderBy: { nombre: "asc" },
    include: {
      _count: { select: { actas: true } },
    },
  });

  return (
    <AppShell user={user}>
      <VeterinariasManager initialItems={items} />
    </AppShell>
  );
}

export default function VeterinariasPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center text-sm text-muted">
          Cargando veterinarias...
        </div>
      }
    >
      <VeterinariasContent />
    </Suspense>
  );
}

