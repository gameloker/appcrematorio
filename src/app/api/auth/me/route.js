import { connection } from "next/server";
import { getSession } from "@/lib/auth";
import { getPrisma, isDatabaseConfigured } from "@/lib/prisma";

export async function GET() {
  await connection();
  if (!isDatabaseConfigured()) {
    return Response.json({
      dbConfigured: false,
      needsBootstrap: false,
      user: null,
    });
  }

  const user = await getSession();
  let needsBootstrap = false;

  if (!user) {
    try {
      const prisma = getPrisma();
      const count = await prisma.usuario.count();
      needsBootstrap = count === 0;
    } catch {
      needsBootstrap = false;
    }
  }

  return Response.json({
    dbConfigured: true,
    needsBootstrap,
    user,
  });
}
