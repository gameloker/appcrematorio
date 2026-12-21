import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getSession } from "@/lib/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/prisma";
import { getVeterinariasSugeridas, serializeActa } from "@/lib/actas";
import AppShell from "@/components/AppShell";
import ActaForm from "@/components/ActaForm";
import DbSetupBanner from "@/components/DbSetupBanner";

export const metadata = {
  title: "Editar Acta",
};

async function EditarActaContent({ paramsPromise }) {
  await connection();
  if (!isDatabaseConfigured()) {
    return (
      <AppShell user={{ nombre: "PetMemories", rol: "ADMIN" }}>
        <DbSetupBanner />
      </AppShell>
    );
  }

  const { id } = await paramsPromise;
  const user = await getSession();
  if (!user) redirect(`/login?next=/actas/${id}/editar`);

  const prisma = getPrisma();
  const [acta, veterinariasSugeridas] = await Promise.all([
    prisma.acta.findUnique({
      where: { id },
      include: {
        creadoPor: {
          select: { id: true, nombre: true, email: true, rol: true },
        },
      },
    }),
    getVeterinariasSugeridas(),
  ]);

  if (!acta) notFound();
  if (user.rol !== "ADMIN" && acta.creadoPorId !== user.id) {
    redirect(`/actas/${id}`);
  }

  return (
    <AppShell user={user}>
      <ActaForm
        mode="edit"
        initialActa={serializeActa(acta)}
        user={user}
        veterinariasSugeridas={veterinariasSugeridas}
      />
    </AppShell>
  );
}

export default function EditarActaPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center text-sm text-muted">
          Cargando editor...
        </div>
      }
    >
      <EditarActaContent paramsPromise={params} />
    </Suspense>
  );
}
