import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSession } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/prisma";
import { getDashboardStats } from "@/lib/stats";
import AppShell from "@/components/AppShell";
import StatsDashboard from "@/components/StatsDashboard";
import DbSetupBanner from "@/components/DbSetupBanner";

export const metadata = {
  title: "Estadísticas",
};

async function DashboardContent() {
  await connection();
  if (!isDatabaseConfigured()) {
    return (
      <AppShell user={{ nombre: "PetMemories", rol: "ADMIN" }}>
        <div className="space-y-4">
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
            Bienvenido a PetMemories
          </h1>
          <DbSetupBanner />
        </div>
      </AppShell>
    );
  }

  const user = await getSession();
  if (!user) {
    redirect("/login");
  }

  const initialStats = await getDashboardStats({
    periodo: "mes",
    usuarioId: "todos",
  });

  return (
    <AppShell user={user}>
      <StatsDashboard initialStats={initialStats} user={user} />
    </AppShell>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center p-6">
          <div className="animate-pulse text-sm text-muted">
            Cargando estadísticas de PetMemories...
          </div>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
