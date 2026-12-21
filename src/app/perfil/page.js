import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSession } from "@/lib/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/prisma";
import AppShell from "@/components/AppShell";
import ProfileClient from "@/components/ProfileClient";
import DbSetupBanner from "@/components/DbSetupBanner";

export const metadata = {
  title: "Mi Perfil",
};

async function ProfileContent() {
  await connection();
  if (!isDatabaseConfigured()) {
    return (
      <AppShell user={{ nombre: "PetMemories", rol: "ADMIN" }}>
        <DbSetupBanner />
      </AppShell>
    );
  }

  const user = await getSession();
  if (!user) redirect("/login?next=/perfil");

  const prisma = getPrisma();
  const agg = await prisma.acta.aggregate({
    where: { creadoPorId: user.id, estado: "ACTIVA" },
    _count: { id: true },
    _sum: { valorServicio: true },
  });

  return (
    <AppShell user={user}>
      <ProfileClient
        initialUser={{
          ...user,
          createdAt: user.createdAt.toISOString(),
        }}
        stats={{
          totalActas: agg._count.id || 0,
          ingresosTotales: Number(agg._sum.valorServicio || 0),
        }}
      />
    </AppShell>
  );
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center text-sm text-muted">
          Cargando perfil...
        </div>
      }
    >
      <ProfileContent />
    </Suspense>
  );
}
