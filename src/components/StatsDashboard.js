"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from "recharts";
import {
  FileText,
  DollarSign,
  TrendingUp,
  Stethoscope,
  Download,
  Plus,
  Users,
  ChevronRight,
  Scale,
  Loader2,
} from "lucide-react";
import {
  formatCLP,
  formatDateCL,
  formatFolio,
  formatNumber,
} from "@/lib/formatters";
import { ESPECIE_LABEL, GENERO_LABEL } from "@/lib/constants";

const PERIODOS = [
  { value: "hoy", label: "Hoy" },
  { value: "7d", label: "7 días" },
  { value: "mes", label: "Este mes" },
  { value: "anio", label: "Este año" },
  { value: "todo", label: "Todo" },
];

export default function StatsDashboard({ initialStats, user }) {
  const [stats, setStats] = useState(initialStats);
  const [periodo, setPeriodo] = useState(initialStats?.periodo || "mes");
  const [usuarioId, setUsuarioId] = useState(
    initialStats?.usuarioId || "todos"
  );
  const [chartMetric, setChartMetric] = useState("actas");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  async function loadStats(nextPeriodo, nextUsuarioId) {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        periodo: nextPeriodo,
        usuarioId: nextUsuarioId,
      });
      const res = await fetch(`/api/stats?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Error al cargar estadísticas");
      setStats(json);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handlePeriodoChange(val) {
    setPeriodo(val);
    loadStats(val, usuarioId);
  }

  function handleUsuarioChange(val) {
    setUsuarioId(val);
    loadStats(periodo, val);
  }

  const {
    kpis,
    serieTemporal = [],
    porEspecie = [],
    porGenero = [],
    porUsuario = [],
    topVeterinarias = [],
    usuarios = [],
    ultimasActas = [],
  } = stats || { kpis: {} };

  const exportUrl =
    usuarioId && usuarioId !== "todos"
      ? `/api/actas/export?usuarioId=${encodeURIComponent(usuarioId)}`
      : "/api/actas/export";

  const hasSpeciesData = porEspecie.some((s) => s.value > 0);

  return (
    <div className="space-y-5">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-ink tracking-tight">
            Estadísticas
          </h1>
          <p className="text-sm text-muted mt-0.5">
            Resumen general de actas de recepción, ingresos y actividad del equipo.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={exportUrl}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-surface border border-border-warm text-sm font-medium text-ink hover:bg-surface-muted transition"
          >
            <Download className="w-4 h-4 text-muted" />
            Exportar CSV
          </a>
          <Link
            href="/actas/nueva"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-[#3c332b] transition shadow-sm"
          >
            <Plus className="w-4 h-4 text-[#f1cb77]" strokeWidth={2.5} />
            Nueva Acta
          </Link>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface border border-border-warm rounded-2xl p-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
          {PERIODOS.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => handlePeriodoChange(p.value)}
              className={`shrink-0 px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-medium transition cursor-pointer ${
                periodo === p.value
                  ? "bg-ink text-white shadow-xs"
                  : "text-muted hover:bg-surface-muted hover:text-ink"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {loading && (
            <Loader2 className="w-4 h-4 text-gold-dark animate-spin shrink-0" />
          )}
          <select
            value={usuarioId}
            onChange={(e) => handleUsuarioChange(e.target.value)}
            aria-label="Filtrar por usuario creador"
            className="w-full sm:w-auto min-w-[180px] rounded-xl border border-border-warm bg-background px-3 py-1.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gold/40"
          >
            <option value="todos">Todos los usuarios</option>
            {usuarios.map((u) => (
              <option key={u.id} value={u.id}>
                {u.nombre}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#e3b5b5] bg-[#fbf1f1] text-[#8a3a3a] px-4 py-3 text-sm">
          {error}
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <KpiCard
          title="Actas activas"
          value={formatNumber(kpis.totalActas)}
          sub={
            kpis.totalAnuladas > 0
              ? `${kpis.totalAnuladas} anulada${kpis.totalAnuladas > 1 ? "s" : ""}`
              : "Sin actas anuladas"
          }
          icon={FileText}
          accent="gold"
        />
        <KpiCard
          title="Ingresos totales"
          value={formatCLP(kpis.ingresosTotales)}
          sub="Valor servicios activos"
          icon={DollarSign}
          accent="sage"
        />
        <KpiCard
          title="Ticket promedio"
          value={formatCLP(kpis.ticketPromedio)}
          sub={
            kpis.pesoPromedio > 0
              ? `Peso prom: ${kpis.pesoPromedio} kg`
              : "Sin peso registrado"
          }
          icon={TrendingUp}
          accent="slate"
        />
        <KpiCard
          title="Retiro veterinaria"
          value={`${kpis.porcentajeRetirosVet || 0}%`}
          sub={`${formatNumber(kpis.totalRetirosVet)} de ${formatNumber(kpis.totalActas)} actas`}
          icon={Stethoscope}
          accent="amber"
        />
      </div>

      {/* Gráfico principal + Especies */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-surface border border-border-warm rounded-2xl p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-semibold text-base text-ink">
                Evolución en el período
              </h2>
              <p className="text-xs text-muted">
                {chartMetric === "actas"
                  ? "Cantidad de actas registradas"
                  : "Ingresos acumulados en CLP"}
              </p>
            </div>
            <div className="inline-flex rounded-xl bg-surface-muted p-1">
              <button
                type="button"
                onClick={() => setChartMetric("actas")}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                  chartMetric === "actas"
                    ? "bg-white text-ink shadow-xs"
                    : "text-muted hover:text-ink"
                }`}
              >
                Actas
              </button>
              <button
                type="button"
                onClick={() => setChartMetric("ingresos")}
                className={`px-3 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                  chartMetric === "ingresos"
                    ? "bg-white text-ink shadow-xs"
                    : "text-muted hover:text-ink"
                }`}
              >
                Ingresos
              </button>
            </div>
          </div>

          <div className="h-[240px] w-full">
            {mounted && serieTemporal.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={serieTemporal}
                  margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="pmGoldFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#C9932B" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#C9932B" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#ECE5D8"
                  />
                  <XAxis
                    dataKey="label"
                    tick={{ fill: "#6F6459", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "#6F6459", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                    tickFormatter={(v) =>
                      chartMetric === "ingresos"
                        ? v >= 1000
                          ? `$${Math.round(v / 1000)}k`
                          : `$${v}`
                        : v
                    }
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      border: "1px solid #E6DFD1",
                      borderRadius: "12px",
                      fontSize: "12px",
                      color: "#2B241E",
                    }}
                    formatter={(value) => [
                      chartMetric === "ingresos"
                        ? formatCLP(value)
                        : `${value} acta${value === 1 ? "" : "s"}`,
                      chartMetric === "ingresos" ? "Ingresos" : "Actas",
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey={chartMetric}
                    stroke="#B8831E"
                    strokeWidth={2.5}
                    fill="url(#pmGoldFill)"
                    activeDot={{ r: 5, fill: "#2B241E" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-sm text-muted">
                Aún no hay datos para este período.
              </div>
            )}
          </div>
        </div>

        {/* Por especie */}
        <div className="bg-surface border border-border-warm rounded-2xl p-4 sm:p-5 flex flex-col">
          <h2 className="font-semibold text-base text-ink">Por especie</h2>
          <p className="text-xs text-muted mb-3">Distribución de mascotas</p>

          <div className="h-[170px] w-full flex items-center justify-center">
            {mounted && hasSpeciesData ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={porEspecie.filter((s) => s.value > 0)}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={48}
                    outerRadius={72}
                    paddingAngle={3}
                  >
                    {porEspecie
                      .filter((s) => s.value > 0)
                      .map((entry) => (
                        <Cell key={entry.key} fill={entry.color} />
                      ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#FFFFFF",
                      border: "1px solid #E6DFD1",
                      borderRadius: "12px",
                      fontSize: "12px",
                    }}
                    formatter={(val, name) => [`${val} actas`, name]}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted">Sin registros</p>
            )}
          </div>

          <div className="space-y-2.5 mt-auto pt-2">
            {porEspecie.map((s) => (
              <div
                key={s.key}
                className="flex items-center justify-between text-sm"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="text-ink font-medium">{s.name}</span>
                </div>
                <div className="text-right tabular-nums">
                  <span className="font-semibold text-ink">{s.value}</span>
                  <span className="text-xs text-muted ml-1.5">
                    ({s.porcentaje}%)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Por Usuario (Receptor) + Género + Veterinarias */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-surface border border-border-warm rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-gold-dark" />
              <div>
                <h2 className="font-semibold text-base text-ink">
                  Actas por usuario / receptor
                </h2>
                <p className="text-xs text-muted">
                  Trazabilidad de quién registró cada acta
                </p>
              </div>
            </div>
            {user?.rol === "ADMIN" && (
              <Link
                href="/usuarios"
                className="text-xs font-medium text-gold-dark hover:underline"
              >
                Gestionar usuarios
              </Link>
            )}
          </div>

          {porUsuario.length > 0 ? (
            <div className="space-y-4">
              {mounted && (
                <div className="h-[190px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={porUsuario}
                      layout="vertical"
                      margin={{ top: 0, right: 16, left: 0, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        horizontal={false}
                        stroke="#ECE5D8"
                      />
                      <XAxis
                        type="number"
                        allowDecimals={false}
                        tick={{ fill: "#6F6459", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        type="category"
                        dataKey="nombre"
                        width={120}
                        tick={{ fill: "#2B241E", fontSize: 12 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#FFFFFF",
                          border: "1px solid #E6DFD1",
                          borderRadius: "12px",
                          fontSize: "12px",
                        }}
                        formatter={(val) => [`${val} actas`, "Registradas"]}
                      />
                      <Bar
                        dataKey="actas"
                        fill="#2B241E"
                        radius={[0, 8, 8, 0]}
                        barSize={22}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border-warm text-left text-xs text-muted">
                      <th className="py-2 font-medium">Usuario</th>
                      <th className="py-2 font-medium text-right">Actas</th>
                      <th className="py-2 font-medium text-right hidden sm:table-cell">
                        Retiro Vet.
                      </th>
                      <th className="py-2 font-medium text-right">Ingresos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-warm/60">
                    {porUsuario.map((u) => (
                      <tr key={u.id}>
                        <td className="py-2.5 font-medium text-ink">
                          {u.nombre}
                        </td>
                        <td className="py-2.5 text-right tabular-nums text-ink">
                          <span className="font-semibold">{u.actas}</span>
                          <span className="text-xs text-muted ml-1">
                            ({u.porcentaje}%)
                          </span>
                        </td>
                        <td className="py-2.5 text-right tabular-nums text-muted hidden sm:table-cell">
                          {u.retirosVet}
                        </td>
                        <td className="py-2.5 text-right tabular-nums font-medium text-ink">
                          {formatCLP(u.ingresos)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted py-6 text-center">
              Aún no hay actas registradas en este período.
            </p>
          )}
        </div>

        {/* Género + Veterinarias */}
        <div className="space-y-4">
          <div className="bg-surface border border-border-warm rounded-2xl p-4 sm:p-5 space-y-3">
            <h2 className="font-semibold text-base text-ink">Por género</h2>
            <div className="space-y-3">
              {porGenero.map((g) => (
                <div key={g.key} className="space-y-1">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-ink">{g.name}</span>
                    <span className="tabular-nums text-xs text-muted">
                      <strong className="text-ink text-sm">{g.value}</strong> (
                      {g.porcentaje}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-surface-muted overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${g.porcentaje}%`,
                        backgroundColor: g.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-surface border border-border-warm rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-base text-ink">
                Principales veterinarias
              </h2>
              <Stethoscope className="w-4 h-4 text-muted" />
            </div>

            {topVeterinarias.length > 0 ? (
              <ul className="space-y-2.5">
                {topVeterinarias.map((v) => (
                  <li
                    key={v.nombre}
                    className="flex items-center justify-between text-sm"
                  >
                    <span className="text-ink font-medium truncate pr-2">
                      {v.nombre}
                    </span>
                    <span className="shrink-0 tabular-nums text-xs font-semibold px-2 py-0.5 rounded-full bg-gold-soft text-gold-dark border border-[#e6cf98]">
                      {v.actas} {v.actas === 1 ? "acta" : "actas"}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted">
                Sin retiros en veterinaria en este período.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Últimas actas */}
      <div className="bg-surface border border-border-warm rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 sm:px-5 py-4 border-b border-border-warm">
          <div>
            <h2 className="font-semibold text-base text-ink">
              Últimas actas registradas
            </h2>
            <p className="text-xs text-muted">
              Acceso rápido al comprobante e impresión
            </p>
          </div>
          <Link
            href="/actas"
            className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-gold-dark hover:underline"
          >
            Ver todas
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        {ultimasActas.length > 0 ? (
          <div className="divide-y divide-border-warm/70">
            {ultimasActas.map((a) => (
              <Link
                key={a.id}
                href={`/actas/${a.id}`}
                className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 hover:bg-surface-muted/60 transition"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono font-bold text-gold-dark tabular-nums">
                      N°{formatFolio(a.folio)}
                    </span>
                    <span className="font-semibold text-sm text-ink truncate">
                      {a.mascotaNombre}
                    </span>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-surface-muted text-muted font-medium">
                      {ESPECIE_LABEL[a.especie]} · {GENERO_LABEL[a.genero]}
                    </span>
                    {a.estado === "ANULADA" && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#fbf1f1] text-[#9e4f4f] font-semibold">
                        Anulada
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted mt-0.5 truncate">
                    {a.clienteNombre} · {formatDateCL(a.fecha)} {a.hora} · Por{" "}
                    {a.creadoPor?.nombre || a.receptorNombre}
                  </p>
                </div>

                <div className="text-right shrink-0">
                  <p className="text-sm font-semibold text-ink tabular-nums">
                    {formatCLP(a.valorServicio)}
                  </p>
                  <p className="text-[11px] text-muted">
                    {a.retiroEnVeterinaria
                      ? a.veterinariaNombre || "Retiro vet."
                      : "Directo"}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="px-5 py-10 text-center space-y-3">
            <Scale className="w-8 h-8 text-muted/50 mx-auto" />
            <p className="text-sm text-muted">
              Aún no hay actas registradas en este filtro.
            </p>
            <Link
              href="/actas/nueva"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-ink text-white text-sm font-semibold"
            >
              <Plus className="w-4 h-4 text-[#f1cb77]" />
              Crear primera acta
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

function KpiCard({ title, value, sub, icon: Icon, accent }) {
  const accentStyles = {
    gold: "bg-gold-soft text-gold-dark border-[#e8d29c]",
    sage: "bg-[#edf4f0] text-[#3d6b52] border-[#c8dfd1]",
    slate: "bg-[#eef2f6] text-[#3f5e7a] border-[#ccd7e2]",
    amber: "bg-[#fbf1e6] text-[#9e692c] border-[#e8d0b5]",
  };

  return (
    <div className="bg-surface border border-border-warm rounded-2xl p-4 flex flex-col justify-between gap-3">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs sm:text-sm font-medium text-muted leading-snug">
          {title}
        </p>
        <div
          className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${
            accentStyles[accent] || accentStyles.gold
          }`}
        >
          <Icon className="w-4 h-4" />
        </div>
      </div>
      <div>
        <p className="text-xl sm:text-2xl font-bold text-ink tabular-nums tracking-tight leading-none">
          {value}
        </p>
        <p className="text-[11px] sm:text-xs text-muted mt-1.5 truncate">
          {sub}
        </p>
      </div>
    </div>
  );
}
