import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSession } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/prisma";
import { getGastosData } from "@/lib/gastos";
import AppShell from "@/components/AppShell";
import GastosClient from "@/components/GastosClient";
import DbSetupBanner from "@/components/DbSetupBanner";

export const metadata = {
  title: "Gastos",
};

async function GastosContent() {
  await connection();
  if (!isDatabaseConfigured()) {
    return (
      <AppShell user={{ nombre: "PetMemories", rol: "ADMIN" }}>
        <DbSetupBanner />
      </AppShell>
    );
  }

  const user = await getSession();
  if (!user) redirect("/login?next=/gastos");

  const initialData = await getGastosData({
    periodo: "mes",
    categoriaId: "todas",
  });

  return (
    <AppShell user={user}>
      <GastosClient initialData={initialData} user={user} />
    </AppShell>
  );
}

export default function GastosPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center text-sm text-muted">
          Cargando gastos...
        </div>
      }
    >
      <GastosContent />
    </Suspense>
  );
}
