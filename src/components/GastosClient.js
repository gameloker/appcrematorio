"use client";

import { useCallback, useState } from "react";
import {
  Plus,
  Tags,
  Trash2,
  X,
  Search,
  Wallet,
  Receipt,
  TrendingUp,
  Layers,
  Loader2,
  Eye,
  EyeOff,
  Download,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from "recharts";
import { formatCLP, formatDateCL, getTodayCL } from "@/lib/formatters";
import { useRealtimeSync, emitDataChange } from "@/lib/realtime";
import { MEDIO_PAGO_LABEL } from "@/lib/constants";

const GASTO_COLOR_OPTIONS = [
  "#C9932B",
  "#4C6B8A",
  "#A96E78",
  "#3D6B52",
  "#7C6F64",
  "#8C5A3C",
  "#5D5C8A",
  "#9E4F4F",
];

const PERIODOS = [
  { key: "mes", label: "Este mes" },
  { key: "7d", label: "7 días" },
  { key: "30d", label: "30 días" },
  { key: "anio", label: "Año" },
  { key: "todo", label: "Todo" },
];

export default function GastosClient({ initialData, user }) {
  const isAdmin = user?.rol === "ADMIN";
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(false);

  const [periodo, setPeriodo] = useState(initialData.periodo || "mes");
  const [categoriaFilter, setCategoriaFilter] = useState(
    initialData.categoriaId || "todas"
  );
  const [search, setSearch] = useState(initialData.search || "");

  // Modales
  const [showNewModal, setShowNewModal] = useState(false);
  const [showCatsModal, setShowCatsModal] = useState(false);

  // Estado formulario nuevo gasto
  const activeCategorias = data.categorias.filter((c) => c.activa);
  const [form, setForm] = useState({
    fecha: getTodayCL(),
    categoriaId: activeCategorias[0]?.id || "",
    subcategoriaId: "",
    monto: "",
    descripcion: "",
    proveedor: "",
    medioPago: "TRANSFERENCIA",
    comprobante: "",
    notas: "",
  });
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  // Estado gestión de categorías
  const [newCatName, setNewCatName] = useState("");
  const [newCatColor, setNewCatColor] = useState(GASTO_COLOR_OPTIONS[0]);
  const [newSubByCat, setNewSubByCat] = useState({});
  const [catSaving, setCatSaving] = useState(false);
  const [catError, setCatError] = useState("");

  const fetchGastos = useCallback(
    async (next = {}) => {
      const p = next.periodo ?? periodo;
      const c = next.categoriaId ?? categoriaFilter;
      const s = next.search ?? search;

      setLoading(true);
      try {
        const params = new URLSearchParams();
        params.set("periodo", p);
        params.set("categoriaId", c);
        if (s.trim()) params.set("search", s.trim());

        const res = await fetch(`/api/gastos?${params.toString()}`, {
          cache: "no-store",
        });
        const json = await res.json();
        if (res.ok) {
          setData(json);
        }
      } finally {
        setLoading(false);
      }
    },
    [periodo, categoriaFilter, search]
  );

  useRealtimeSync(() => {
    fetchGastos();
  }, ["all", "gastos"]);

  function handleOpenNew() {
    setFormError("");
    const firstActive = data.categorias.find((c) => c.activa);
    setForm({
      fecha: getTodayCL(),
      categoriaId: firstActive?.id || "",
      subcategoriaId: "",
      monto: "",
      descripcion: "",
      proveedor: "",
      medioPago: "TRANSFERENCIA",
      comprobante: "",
      notas: "",
    });
    setShowNewModal(true);
  }

  async function handleSaveGasto(e) {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const res = await fetch("/api/gastos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error || "No se pudo guardar el gasto.");
        return;
      }
      setShowNewModal(false);
      emitDataChange("gastos");
      await fetchGastos();
    } catch {
      setFormError("Error de conexión al guardar el gasto.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteGasto(gasto) {
    if (
      !window.confirm(
        `¿Eliminar este gasto de ${formatCLP(gasto.monto)} (${gasto.categoria?.nombre || ""})?`
      )
    ) {
      return;
    }
    const res = await fetch(`/api/gastos/${gasto.id}`, { method: "DELETE" });
    if (res.ok) {
      emitDataChange("gastos");
      await fetchGastos();
    } else {
      const json = await res.json().catch(() => ({}));
      alert(json.error || "No se pudo eliminar el gasto.");
    }
  }

  async function handleCreateCategoria(e) {
    e.preventDefault();
    if (!newCatName.trim()) return;
    setCatError("");
    setCatSaving(true);
    try {
      const res = await fetch("/api/gastos/categorias", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: newCatName.trim(),
          color: newCatColor,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setCatError(json.error || "No se pudo crear la categoría.");
        return;
      }
      setNewCatName("");
      emitDataChange("gastos");
      await fetchGastos();
    } finally {
      setCatSaving(false);
    }
  }

  async function handleToggleCategoria(cat) {
    setCatError("");
    const res = await fetch(`/api/gastos/categorias/${cat.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activa: !cat.activa }),
    });
    if (res.ok) {
      await fetchGastos();
    }
  }

  async function handleCreateSubcategoria(categoriaId) {
    const nombre = (newSubByCat[categoriaId] || "").trim();
    if (!nombre) return;
    setCatError("");
    setCatSaving(true);
    try {
      const res = await fetch("/api/gastos/subcategorias", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoriaId, nombre }),
      });
      const json = await res.json();
      if (!res.ok) {
        setCatError(json.error || "No se pudo crear la subcategoría.");
        return;
      }
      setNewSubByCat((prev) => ({ ...prev, [categoriaId]: "" }));
      emitDataChange("gastos");
      await fetchGastos();
    } finally {
      setCatSaving(false);
    }
  }

  async function handleToggleSubcategoria(sub) {
    setCatError("");
    const res = await fetch(`/api/gastos/subcategorias/${sub.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activa: !sub.activa }),
    });
    if (res.ok) {
      emitDataChange("gastos");
      await fetchGastos();
    }
  }

  async function handleDeleteCategoria(cat) {
    if (
      !window.confirm(
        `¿Eliminar la categoría "${cat.nombre}"? Solo es posible si no tiene gastos asociados.`
      )
    ) {
      return;
    }
    setCatError("");
    const res = await fetch(`/api/gastos/categorias/${cat.id}`, {
      method: "DELETE",
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      emitDataChange("gastos");
      await fetchGastos();
    } else {
      setCatError(json.error || "No se pudo eliminar la categoría.");
    }
  }

  async function handleDeleteSubcategoria(sub) {
    if (!window.confirm(`¿Eliminar la subcategoría "${sub.nombre}"?`)) {
      return;
    }
    setCatError("");
    const res = await fetch(`/api/gastos/subcategorias/${sub.id}`, {
      method: "DELETE",
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      emitDataChange("gastos");
      await fetchGastos();
    } else {
      setCatError(json.error || "No se pudo eliminar la subcategoría.");
    }
  }

  const selectedCatObj = data.categorias.find((c) => c.id === form.categoriaId);
  const availableSubs = (selectedCatObj?.subcategorias || []).filter(
    (s) => s.activa
  );

  const exportParams = new URLSearchParams({ periodo, categoriaId: categoriaFilter });
  if (search.trim()) exportParams.set("search", search.trim());
  const exportUrl = `/api/gastos/export?${exportParams.toString()}`;

  return (
    <div className="space-y-5">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
            Gastos de la empresa
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            Controla compras como combustible, ánforas, relicarios y sus
            estadísticas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={exportUrl}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface border border-border-warm text-sm font-medium text-ink hover:bg-surface-muted transition"
          >
            <Download className="w-4 h-4 text-muted" />
            Excel
          </a>
          <button
            type="button"
            onClick={() => {
              setCatError("");
              setShowCatsModal(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-surface border border-border-warm text-sm font-medium text-ink hover:bg-surface-muted transition cursor-pointer"
          >
            <Tags className="w-4 h-4 text-gold-dark" />
            Categorías
          </button>
          <button
            type="button"
            onClick={handleOpenNew}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-[#3c332b] transition cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#f1cb77]" />
            Nuevo gasto
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="bg-surface border border-border-warm rounded-2xl p-3.5 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {PERIODOS.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                setPeriodo(item.key);
                fetchGastos({ periodo: item.key });
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                periodo === item.key
                  ? "bg-ink text-white"
                  : "bg-surface-muted text-muted hover:text-ink"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 lg:ml-auto">
          <select
            value={categoriaFilter}
            onChange={(e) => {
              const val = e.target.value;
              setCategoriaFilter(val);
              fetchGastos({ categoriaId: val });
            }}
            className="rounded-xl border border-border-warm bg-background px-3 py-1.5 text-xs font-medium text-ink outline-none focus:border-gold"
          >
            <option value="todas">Todas las categorías</option>
            {data.categorias.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.nombre}
                {!cat.activa ? " (inactiva)" : ""}
              </option>
            ))}
          </select>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              fetchGastos({ search });
            }}
            className="relative"
          >
            <Search className="w-3.5 h-3.5 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar proveedor o detalle..."
              className="w-full sm:w-52 rounded-xl border border-border-warm bg-background pl-8 pr-3 py-1.5 text-xs text-ink outline-none focus:border-gold"
            />
          </form>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard
          label="Total gastado"
          value={formatCLP(data.kpis.totalMonto)}
          icon={Wallet}
        />
        <KpiCard
          label="Registros"
          value={String(data.kpis.cantidad)}
          icon={Receipt}
        />
        <KpiCard
          label="Gasto promedio"
          value={formatCLP(data.kpis.promedio)}
          icon={TrendingUp}
        />
        <KpiCard
          label="Mayor categoría"
          value={data.kpis.categoriaPrincipal?.nombre || "—"}
          subtitle={
            data.kpis.categoriaPrincipal
              ? `${formatCLP(data.kpis.categoriaPrincipal.monto)} (${data.kpis.categoriaPrincipal.porcentaje}%)`
              : "Sin datos"
          }
          icon={Layers}
        />
      </div>

      {/* Estadísticas por categoría y subcategoría */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-surface border border-border-warm rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-lg font-semibold text-ink">
              Gastos por categoría
            </h2>
            {loading && (
              <Loader2 className="w-4 h-4 animate-spin text-muted" />
            )}
          </div>

          {data.porCategoria.length === 0 ? (
            <p className="text-xs text-muted py-8 text-center">
              Aún no hay gastos registrados en este período.
            </p>
          ) : (
            <>
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.porCategoria}
                    layout="vertical"
                    margin={{ top: 4, right: 16, left: 4, bottom: 4 }}
                  >
                    <XAxis
                      type="number"
                      tickFormatter={(v) => `$${Math.round(v / 1000)}k`}
                      tick={{ fontSize: 11, fill: "#6f6459" }}
                    />
                    <YAxis
                      type="category"
                      dataKey="nombre"
                      width={92}
                      tick={{ fontSize: 11, fill: "#2b241e" }}
                    />
                    <Tooltip
                      formatter={(val) => [formatCLP(val), "Total"]}
                      contentStyle={{
                        borderRadius: "12px",
                        border: "1px solid #e6dfd1",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="monto" radius={[0, 6, 6, 0]}>
                      {data.porCategoria.map((entry) => (
                        <Cell key={entry.id} fill={entry.color} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="space-y-2 pt-1">
                {data.porCategoria.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between text-xs gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="font-medium text-ink truncate">
                        {item.nombre}
                      </span>
                      <span className="text-muted">({item.cantidad})</span>
                    </div>
                    <span className="font-semibold text-ink tabular-nums shrink-0">
                      {formatCLP(item.monto)}{" "}
                      <span className="text-muted font-normal">
                        ({item.porcentaje}%)
                      </span>
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </section>

        <section className="bg-surface border border-border-warm rounded-2xl p-4 space-y-3">
          <h2 className="font-serif text-lg font-semibold text-ink">
            Desglose por subcategoría
          </h2>
          {data.porSubcategoria.length === 0 ? (
            <p className="text-xs text-muted py-8 text-center">
              Cuando registres gastos con subcategoría (ej: Petróleo o Gasolina),
              verás su desglose aquí.
            </p>
          ) : (
            <div className="space-y-3">
              {data.porSubcategoria.map((sub) => (
                <div key={sub.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs gap-2">
                    <div className="min-w-0 truncate">
                      <span className="font-semibold text-ink">
                        {sub.nombre}
                      </span>
                      <span className="text-muted">
                        {" "}
                        · {sub.categoriaNombre} ({sub.cantidad})
                      </span>
                    </div>
                    <span className="font-semibold text-ink tabular-nums shrink-0">
                      {formatCLP(sub.monto)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-surface-muted overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.max(4, sub.porcentaje)}%`,
                        backgroundColor: sub.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Listado de gastos */}
      <section className="bg-surface border border-border-warm rounded-2xl overflow-hidden">
        <div className="px-4 py-3 border-b border-border-warm flex items-center justify-between">
          <h2 className="font-serif text-lg font-semibold text-ink">
            Últimos gastos
          </h2>
          <span className="text-xs text-muted tabular-nums">
            {data.gastos.length} registro{data.gastos.length === 1 ? "" : "s"}
          </span>
        </div>

        {data.gastos.length === 0 ? (
          <div className="p-8 text-center space-y-2">
            <p className="text-sm font-medium text-ink">
              No hay gastos para mostrar
            </p>
            <p className="text-xs text-muted">
              Usa el botón <strong>Nuevo gasto</strong> para registrar una compra.
            </p>
          </div>
        ) : (
          <>
            {/* Vista tarjetas en móvil */}
            <div className="md:hidden divide-y divide-border-warm">
              {data.gastos.map((g) => {
                const canDelete = isAdmin || g.creadoPorId === user?.id;
                return (
                  <div key={g.id} className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: g.categoria?.color || "#7C6F64",
                          }}
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-ink truncate">
                            {g.categoria?.nombre || "—"}
                            {g.subcategoria ? (
                              <span className="font-normal text-muted">
                                {" "}
                                · {g.subcategoria.nombre}
                              </span>
                            ) : null}
                          </p>
                          <p className="text-xs text-muted truncate">
                            {formatDateCL(g.fecha)}
                            {g.medioPago
                              ? ` · ${MEDIO_PAGO_LABEL[g.medioPago]}`
                              : ""}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-sm font-bold text-ink tabular-nums">
                          {formatCLP(g.monto)}
                        </span>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => handleDeleteGasto(g)}
                            aria-label="Eliminar gasto"
                            className="p-1.5 rounded-lg text-muted hover:text-[#9e4f4f] hover:bg-[#fbf1f1] transition cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                    {(g.descripcion || g.proveedor || g.comprobante) && (
                      <p className="text-xs text-muted pl-4">
                        {[
                          g.descripcion,
                          g.proveedor,
                          g.comprobante ? `Doc: ${g.comprobante}` : "",
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Vista tabla en escritorio */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-surface-muted/70 text-[11px] uppercase tracking-wider text-muted text-left">
                  <tr>
                    <th className="px-4 py-2.5">Fecha</th>
                    <th className="px-4 py-2.5">Categoría</th>
                    <th className="px-4 py-2.5">Detalle / Proveedor</th>
                    <th className="px-4 py-2.5">Pago</th>
                    <th className="px-4 py-2.5 text-right">Monto</th>
                    <th className="px-4 py-2.5 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-warm">
                  {data.gastos.map((g) => {
                    const canDelete = isAdmin || g.creadoPorId === user?.id;
                    return (
                      <tr key={g.id} className="hover:bg-background/60">
                        <td className="px-4 py-3 text-xs tabular-nums whitespace-nowrap text-muted">
                          {formatDateCL(g.fecha)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{
                                backgroundColor: g.categoria?.color || "#7C6F64",
                              }}
                            />
                            <div>
                              <p className="text-xs font-semibold text-ink">
                                {g.categoria?.nombre || "—"}
                              </p>
                              {g.subcategoria && (
                                <p className="text-[11px] text-muted">
                                  {g.subcategoria.nombre}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 min-w-[160px]">
                          <p className="text-xs font-medium text-ink">
                            {g.descripcion || g.proveedor || "Sin detalle"}
                          </p>
                          {(g.proveedor && g.descripcion) || g.comprobante ? (
                            <p className="text-[11px] text-muted">
                              {[
                                g.proveedor && g.descripcion ? g.proveedor : "",
                                g.comprobante ? `Doc: ${g.comprobante}` : "",
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                          {g.medioPago ? MEDIO_PAGO_LABEL[g.medioPago] : "—"}
                        </td>
                        <td className="px-4 py-3 text-xs font-bold text-ink text-right tabular-nums whitespace-nowrap">
                          {formatCLP(g.monto)}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => handleDeleteGasto(g)}
                              aria-label="Eliminar gasto"
                              className="p-1.5 rounded-lg text-muted hover:text-[#9e4f4f] hover:bg-[#fbf1f1] transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Modal Nuevo Gasto */}
      {showNewModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-surface w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl border border-border-warm shadow-xl max-h-[92dvh] flex flex-col">
            <div className="px-4 sm:px-5 py-3.5 border-b border-border-warm flex items-center justify-between shrink-0">
              <h2 className="font-serif text-lg font-semibold text-ink">
                Registrar gasto
              </h2>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="p-2 rounded-lg text-muted hover:bg-surface-muted cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSaveGasto}
              className="px-4 sm:px-5 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] space-y-3.5 overflow-y-auto"
            >
              {formError && (
                <p className="text-xs text-[#9e4f4f] bg-[#fbf1f1] border border-[#e3b5b5] rounded-xl px-3 py-2">
                  {formError}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs font-semibold text-ink">
                  Fecha
                  <input
                    type="date"
                    required
                    value={form.fecha}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, fecha: e.target.value }))
                    }
                    className="w-full rounded-xl border border-border-warm bg-background px-3 py-2.5 text-base sm:text-sm font-normal outline-none focus:border-gold"
                  />
                </label>

                <label className="block space-y-1 text-xs font-semibold text-ink">
                  Monto (CLP)
                  <input
                    type="number"
                    inputMode="numeric"
                    required
                    min={1}
                    placeholder="Ej: 45000"
                    value={form.monto}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, monto: e.target.value }))
                    }
                    className="w-full rounded-xl border border-border-warm bg-background px-3 py-2.5 text-base sm:text-sm font-normal outline-none focus:border-gold tabular-nums"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1 text-xs font-semibold text-ink">
                  Categoría
                  <select
                    required
                    value={form.categoriaId}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        categoriaId: e.target.value,
                        subcategoriaId: "",
                      }))
                    }
                    className="w-full rounded-xl border border-border-warm bg-background px-3 py-2.5 text-base sm:text-sm font-normal outline-none focus:border-gold"
                  >
                    <option value="">Selecciona...</option>
                    {activeCategorias.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.nombre}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1 text-xs font-semibold text-ink">
                  Subcategoría (opcional)
                  <select
                    value={form.subcategoriaId}
                    disabled={availableSubs.length === 0}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        subcategoriaId: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-border-warm bg-background px-3 py-2 text-sm font-normal outline-none focus:border-gold disabled:opacity-50"
                  >
                    <option value="">
                      {availableSubs.length === 0
                        ? "Sin subcategorías"
                        : "General"}
                    </option>
                    {availableSubs.map((sub) => (
                      <option key={sub.id} value={sub.id}>
                        {sub.nombre}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 text-xs font-semibold text-ink">
                  Proveedor (opcional)
                  <input
                    type="text"
                    placeholder="Ej: Copec, Shell..."
                    value={form.proveedor}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        proveedor: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-border-warm bg-background px-3 py-2 text-sm font-normal outline-none focus:border-gold"
                  />
                </label>

                <label className="space-y-1 text-xs font-semibold text-ink">
                  Medio de pago
                  <select
                    value={form.medioPago}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        medioPago: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-border-warm bg-background px-3 py-2 text-sm font-normal outline-none focus:border-gold"
                  >
                    <option value="">Sin especificar</option>
                    <option value="TRANSFERENCIA">Transferencia</option>
                    <option value="EFECTIVO">Efectivo</option>
                    <option value="TARJETA">Tarjeta</option>
                    <option value="OTRO">Otro</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="space-y-1 text-xs font-semibold text-ink">
                  Descripción (opcional)
                  <input
                    type="text"
                    placeholder="Ej: Carga camión"
                    value={form.descripcion}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        descripcion: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-border-warm bg-background px-3 py-2 text-sm font-normal outline-none focus:border-gold"
                  />
                </label>

                <label className="space-y-1 text-xs font-semibold text-ink">
                  N° boleta/factura (opcional)
                  <input
                    type="text"
                    placeholder="Ej: F-1234"
                    value={form.comprobante}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        comprobante: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-border-warm bg-background px-3 py-2 text-sm font-normal outline-none focus:border-gold"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 rounded-xl border border-border-warm text-sm font-medium text-muted hover:text-ink cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-[#3c332b] disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  Guardar gasto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Categorías y Subcategorías */}
      {showCatsModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="bg-surface w-full sm:max-w-xl rounded-t-2xl sm:rounded-2xl border border-border-warm shadow-xl max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 border-b border-border-warm flex items-center justify-between">
              <div>
                <h2 className="font-serif text-lg font-semibold text-ink">
                  Categorías de gasto
                </h2>
                <p className="text-xs text-muted">
                  Crea categorías (ej. Combustible) y sus subcategorías (ej.
                  Petróleo, Gasolina).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCatsModal(false)}
                className="p-1.5 rounded-lg text-muted hover:bg-surface-muted cursor-pointer"
                aria-label="Cerrar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto">
              {catError && (
                <p className="text-xs text-[#9e4f4f] bg-[#fbf1f1] border border-[#e3b5b5] rounded-xl px-3 py-2">
                  {catError}
                </p>
              )}

              {isAdmin && (
                <form
                  onSubmit={handleCreateCategoria}
                  className="bg-background border border-border-warm rounded-xl p-3 space-y-2.5"
                >
                  <p className="text-xs font-semibold text-ink">
                    Nueva categoría
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Ej: Arriendo, Luz, Publicidad..."
                      value={newCatName}
                      onChange={(e) => setNewCatName(e.target.value)}
                      className="flex-1 rounded-xl border border-border-warm bg-surface px-3 py-1.5 text-sm outline-none focus:border-gold"
                    />
                    <button
                      type="submit"
                      disabled={catSaving}
                      className="px-4 py-1.5 rounded-xl bg-ink text-white text-xs font-semibold hover:bg-[#3c332b] disabled:opacity-60 cursor-pointer shrink-0"
                    >
                      Agregar
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {GASTO_COLOR_OPTIONS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewCatColor(c)}
                        aria-label={`Color ${c}`}
                        className={`w-5 h-5 rounded-full cursor-pointer transition ${
                          newCatColor === c ? "ring-2 ring-offset-2 ring-ink" : ""
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </form>
              )}

              <div className="space-y-3">
                {data.categorias.map((cat) => (
                  <div
                    key={cat.id}
                    className={`border border-border-warm rounded-xl p-3 space-y-2.5 ${
                      cat.activa ? "bg-surface" : "bg-surface-muted/50 opacity-75"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-3 h-3 rounded-full shrink-0"
                          style={{ backgroundColor: cat.color }}
                        />
                        <span className="text-sm font-semibold text-ink">
                          {cat.nombre}
                        </span>
                        {!cat.activa && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-surface-muted text-muted">
                            Inactiva
                          </span>
                        )}
                      </div>
                      {isAdmin && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleToggleCategoria(cat)}
                            className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-surface-muted cursor-pointer"
                            title={cat.activa ? "Desactivar" : "Activar"}
                          >
                            {cat.activa ? (
                              <Eye className="w-4 h-4" />
                            ) : (
                              <EyeOff className="w-4 h-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCategoria(cat)}
                            className="p-1.5 rounded-lg text-muted hover:text-[#9e4f4f] hover:bg-[#fbf1f1] cursor-pointer"
                            title="Eliminar categoría"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {(cat.subcategorias || []).map((sub) => (
                        <span
                          key={sub.id}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs border transition ${
                            sub.activa
                              ? "bg-gold-soft border-[#e3cd96] text-ink"
                              : "bg-surface-muted border-border-warm text-muted line-through"
                          }`}
                        >
                          <button
                            type="button"
                            disabled={!isAdmin}
                            onClick={() =>
                              isAdmin && handleToggleSubcategoria(sub)
                            }
                            className={isAdmin ? "cursor-pointer" : "cursor-default"}
                            title={
                              isAdmin
                                ? sub.activa
                                  ? "Clic para ocultar"
                                  : "Clic para activar"
                                : ""
                            }
                          >
                            {sub.nombre}
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => handleDeleteSubcategoria(sub)}
                              aria-label={`Eliminar ${sub.nombre}`}
                              title="Eliminar subcategoría"
                              className="text-muted hover:text-[#9e4f4f] cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </span>
                      ))}
                      {(cat.subcategorias || []).length === 0 && (
                        <span className="text-[11px] text-muted italic">
                          Sin subcategorías
                        </span>
                      )}
                    </div>

                    {isAdmin && (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder={`Agregar subcategoría a ${cat.nombre}...`}
                          value={newSubByCat[cat.id] || ""}
                          onChange={(e) =>
                            setNewSubByCat((prev) => ({
                              ...prev,
                              [cat.id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleCreateSubcategoria(cat.id);
                            }
                          }}
                          className="flex-1 rounded-lg border border-border-warm bg-background px-2.5 py-1 text-xs outline-none focus:border-gold"
                        />
                        <button
                          type="button"
                          disabled={catSaving}
                          onClick={() => handleCreateSubcategoria(cat.id)}
                          className="px-3 py-1 rounded-lg bg-surface-muted border border-border-warm text-xs font-semibold text-ink hover:bg-[#e9e1d2] cursor-pointer"
                        >
                          + Agregar
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({ label, value, subtitle, icon: Icon }) {
  return (
    <div className="bg-surface border border-border-warm rounded-2xl p-3.5 space-y-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
          {label}
        </span>
        <Icon className="w-4 h-4 text-gold-dark shrink-0" />
      </div>
      <p className="text-lg sm:text-xl font-bold text-ink tabular-nums truncate">
        {value}
      </p>
      {subtitle && <p className="text-[11px] text-muted truncate">{subtitle}</p>}
    </div>
  );
}
