import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSession } from "@/lib/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/prisma";
import AppShell from "@/components/AppShell";
import UsuariosManager from "@/components/UsuariosManager";
import DbSetupBanner from "@/components/DbSetupBanner";

export const metadata = {
  title: "Usuarios",
};

async function UsuariosContent() {
  await connection();
  if (!isDatabaseConfigured()) {
    return (
      <AppShell user={{ nombre: "PetMemories", rol: "ADMIN" }}>
        <DbSetupBanner />
      </AppShell>
    );
  }

  const user = await getSession();
  if (!user) redirect("/login?next=/usuarios");
  if (user.rol !== "ADMIN") redirect("/");

  const prisma = getPrisma();
  const [usuarios, grouped] = await Promise.all([
    prisma.usuario.findMany({
      select: {
        id: true,
        nombre: true,
        email: true,
        telefono: true,
        rol: true,
        activo: true,
        createdAt: true,
      },
      orderBy: [{ activo: "desc" }, { nombre: "asc" }],
    }),
    prisma.acta.groupBy({
      by: ["creadoPorId"],
      where: { estado: "ACTIVA" },
      _count: { id: true },
      _sum: { valorServicio: true },
    }),
  ]);

  const statMap = new Map(
    grouped.map((g) => [
      g.creadoPorId,
      {
        totalActas: g._count.id,
        ingresosTotales: Number(g._sum.valorServicio || 0),
      },
    ])
  );

  const initialUsuarios = usuarios.map((u) => ({
    ...u,
    createdAt: u.createdAt.toISOString(),
    totalActas: statMap.get(u.id)?.totalActas || 0,
    ingresosTotales: statMap.get(u.id)?.ingresosTotales || 0,
  }));

  return (
    <AppShell user={user}>
      <UsuariosManager
        initialUsuarios={initialUsuarios}
        currentUserId={user.id}
      />
    </AppShell>
  );
}

export default function UsuariosPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center text-sm text-muted">
          Cargando usuarios...
        </div>
      }
    >
      <UsuariosContent />
    </Suspense>
  );
}
