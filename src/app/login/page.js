import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getSession } from "@/lib/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/prisma";
import LoginForm from "@/components/LoginForm";

export const metadata = {
  title: "Iniciar sesión",
};

async function LoginContent() {
  await connection();
  const dbConfigured = isDatabaseConfigured();
  let needsBootstrap = false;

  if (dbConfigured) {
    const user = await getSession();
    if (user) {
      redirect("/");
    }

    try {
      const prisma = getPrisma();
      const count = await prisma.usuario.count();
      needsBootstrap = count === 0;
    } catch {
      needsBootstrap = false;
    }
  }

  return (
    <LoginForm dbConfigured={dbConfigured} needsBootstrap={needsBootstrap} />
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center text-sm text-muted">
          Cargando...
        </div>
      }
    >
      <LoginContent />
    </Suspense>
  );
}
