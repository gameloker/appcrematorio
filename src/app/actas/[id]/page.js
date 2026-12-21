import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { getSession } from "@/lib/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/prisma";
import { serializeActa } from "@/lib/actas";
import AppShell from "@/components/AppShell";
import ActaPrintView from "@/components/ActaPrintView";
import DbSetupBanner from "@/components/DbSetupBanner";

export const metadata = {
  title: "Detalle de Acta",
};

async function ActaDetailContent({ paramsPromise }) {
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
  if (!user) redirect(`/login?next=/actas/${id}`);

  const prisma = getPrisma();
  const acta = await prisma.acta.findUnique({
    where: { id },
    include: {
      creadoPor: {
        select: { id: true, nombre: true, email: true, rol: true },
      },
      actualizadoPor: {
        select: { id: true, nombre: true },
      },
    },
  });

  if (!acta) notFound();

  const canEdit = user.rol === "ADMIN" || acta.creadoPorId === user.id;

  return (
    <AppShell user={user}>
      <ActaPrintView initialActa={serializeActa(acta)} canEdit={canEdit} />
    </AppShell>
  );
}

export default function ActaDetailPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center text-sm text-muted">
          Cargando acta...
        </div>
      }
    >
      <ActaDetailContent paramsPromise={params} />
    </Suspense>
  );
}
