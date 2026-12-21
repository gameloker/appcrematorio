import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSession } from "@/lib/auth";
import { isDatabaseConfigured } from "@/lib/prisma";
import { getNextFolio, getVeterinariasSugeridas } from "@/lib/actas";
import AppShell from "@/components/AppShell";
import ActaForm from "@/components/ActaForm";
import DbSetupBanner from "@/components/DbSetupBanner";

export const metadata = {
  title: "Nueva Acta",
};

async function NuevaActaContent() {
  await connection();
  if (!isDatabaseConfigured()) {
    return (
      <AppShell user={{ nombre: "PetMemories", rol: "ADMIN" }}>
        <DbSetupBanner />
      </AppShell>
    );
  }

  const user = await getSession();
  if (!user) redirect("/login?next=/actas/nueva");

  const [nextFolio, veterinariasSugeridas] = await Promise.all([
    getNextFolio(),
    getVeterinariasSugeridas(),
  ]);

  return (
    <AppShell user={user}>
      <ActaForm
        mode="create"
        nextFolio={nextFolio}
        user={user}
        veterinariasSugeridas={veterinariasSugeridas}
      />
    </AppShell>
  );
}

export default function NuevaActaPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center text-sm text-muted">
          Preparando formulario...
        </div>
      }
    >
      <NuevaActaContent />
    </Suspense>
  );
}
