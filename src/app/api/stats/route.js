import { requireApiSession } from "@/lib/auth";
import { getDashboardStats } from "@/lib/stats";

export async function GET(request) {
  const { error } = await requireApiSession();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const periodo = searchParams.get("periodo") || "mes";
  const usuarioId = searchParams.get("usuarioId") || "todos";
  const desde = searchParams.get("desde") || "";
  const hasta = searchParams.get("hasta") || "";

  try {
    const stats = await getDashboardStats({ periodo, usuarioId, desde, hasta });
    return Response.json(stats);
  } catch (err) {
    console.error("Error obteniendo estadísticas:", err);
    return Response.json(
      { error: "No se pudieron calcular las estadísticas." },
      { status: 500 }
    );
  }
}
