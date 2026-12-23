"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Search,
  Plus,
  Download,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  Loader2,
  FileText,
  X,
} from "lucide-react";
import {
  formatCLP,
  formatDateCL,
  formatFolio,
} from "@/lib/formatters";
import {
  ESPECIE_LABEL,
  GENERO_LABEL,
  ESTADO_OPERATIVO_LABEL,
  ESTADO_OPERATIVO_COLOR,
  ESTADO_PAGO_LABEL,
  ESTADO_PAGO_COLOR,
  MEDIO_PAGO_LABEL,
} from "@/lib/constants";

export default function ActasListClient({ initialData, usuarios = [] }) {
  const [data, setData] = useState(initialData);
  const [search, setSearch] = useState("");
  const [especie, setEspecie] = useState("");
  const [estado, setEstado] = useState("");
  const [retiro, setRetiro] = useState("");
  const [usuarioId, setUsuarioId] = useState("");
  const [page, setPage] = useState(initialData.page || 1);
  const [showFilters, setShowFilters] = useState(false);
  const [loading, setLoading] = useState(false);

  const buildQuery = useCallback(
    (overrides = {}) => {
      const params = new URLSearchParams();
      const s = overrides.search !== undefined ? overrides.search : search;
      const sp = overrides.especie !== undefined ? overrides.especie : especie;
      const st = overrides.estado !== undefined ? overrides.estado : estado;
      const r = overrides.retiro !== undefined ? overrides.retiro : retiro;
      const u =
        overrides.usuarioId !== undefined ? overrides.usuarioId : usuarioId;
      const p = overrides.page !== undefined ? overrides.page : page;

      if (s.trim()) params.set("search", s.trim());
      if (sp) params.set("especie", sp);
      if (st) params.set("estado", st);
      if (r) params.set("retiro", r);
      if (u) params.set("usuarioId", u);
      params.set("page", String(p));
      return params.toString();
    },
    [search, especie, estado, retiro, usuarioId, page]
  );

  const fetchActas = useCallback(
    async (overrides = {}) => {
      setLoading(true);
      try {
        const qs = buildQuery(overrides);
        const res = await fetch(`/api/actas?${qs}`);
        const json = await res.json();
        if (res.ok) {
          setData(json);
        }
      } finally {
        setLoading(false);
      }
    },
    [buildQuery]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchActas({ page: 1 });
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, especie, estado, retiro, usuarioId]);

  function handlePageChange(nextPage) {
    setPage(nextPage);
    fetchActas({ page: nextPage });
  }

  function clearFilters() {
    setSearch("");
    setEspecie("");
    setEstado("");
    setRetiro("");
    setUsuarioId("");
    setPage(1);
  }

  const activeFilterCount = [especie, estado, retiro, usuarioId].filter(
    Boolean
  ).length;

  const exportUrl = `/api/actas/export?${buildQuery({ page: 1 })}`;

  return (
    <div className="space-y-4">
      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
            Actas de Recepción
          </h1>
          <p className="text-sm text-muted">
            {data.total} {data.total === 1 ? "acta encontrada" : "actas encontradas"}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={exportUrl}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-surface border border-border-warm text-sm font-medium text-ink hover:bg-surface-muted transition"
          >
            <Download className="w-4 h-4 text-muted" />
            CSV
          </a>
          <Link
            href="/actas/nueva"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-[#3c332b] transition shadow-sm"
          >
            <Plus className="w-4 h-4 text-[#f1cb77]" strokeWidth={2.5} />
            Nueva Acta
          </Link>
        </div>
      </div>

      {/* Buscador y filtros */}
      <div className="bg-surface border border-border-warm rounded-2xl p-3 space-y-3">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por folio, mascota, tutor, teléfono o veterinaria..."
              className="w-full rounded-xl border border-border-warm bg-background pl-10 pr-4 py-2.5 text-sm text-ink placeholder:text-muted/70 focus:outline-none focus:ring-2 focus:ring-gold/30"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-sm font-medium transition cursor-pointer shrink-0 ${
              showFilters || activeFilterCount > 0
                ? "bg-gold-soft border-[#e6cf98] text-gold-dark"
                : "bg-background border-border-warm text-ink hover:bg-surface-muted"
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span className="hidden sm:inline">Filtros</span>
            {activeFilterCount > 0 && (
              <span className="w-5 h-5 rounded-full bg-ink text-white text-[11px] flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>

        {showFilters && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-border-warm/70">
            <select
              value={especie}
              onChange={(e) => setEspecie(e.target.value)}
              className="rounded-xl border border-border-warm bg-background px-3 py-2 text-sm text-ink"
            >
              <option value="">Todas las especies</option>
              <option value="CANINO">Canino</option>
              <option value="FELINO">Felino</option>
              <option value="OTRO">Otro</option>
            </select>

            <select
              value={retiro}
              onChange={(e) => setRetiro(e.target.value)}
              className="rounded-xl border border-border-warm bg-background px-3 py-2 text-sm text-ink"
            >
              <option value="">Retiro: Todos</option>
              <option value="si">Retiro en veterinaria</option>
              <option value="no">Sin retiro vet.</option>
            </select>

            <select
              value={estado}
              onChange={(e) => setEstado(e.target.value)}
              className="rounded-xl border border-border-warm bg-background px-3 py-2 text-sm text-ink"
            >
              <option value="">Todos los estados</option>
              <option value="ACTIVA">Activas</option>
              <option value="ANULADA">Anuladas</option>
            </select>

            <select
              value={usuarioId}
              onChange={(e) => setUsuarioId(e.target.value)}
              className="rounded-xl border border-border-warm bg-background px-3 py-2 text-sm text-ink"
            >
              <option value="">Todos los usuarios</option>
              {usuarios.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nombre}
                </option>
              ))}
            </select>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="col-span-2 sm:col-span-4 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-muted hover:text-ink py-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                Limpiar filtros
              </button>
            )}
          </div>
        )}
      </div>

      {/* Lista móvil / tabla escritorio */}
      <div className="bg-surface border border-border-warm rounded-2xl overflow-hidden relative">
        {loading && (
          <div className="absolute top-3 right-3 z-10">
            <Loader2 className="w-4 h-4 animate-spin text-gold-dark" />
          </div>
        )}

        {data.items.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-3">
            <FileText className="w-8 h-8 text-muted/50 mx-auto" />
            <p className="text-sm text-muted">
              No se encontraron actas con esos criterios.
            </p>
            {(search || activeFilterCount > 0) && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-sm font-medium text-gold-dark hover:underline cursor-pointer"
              >
                Ver todas las actas
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Vista móvil (tarjetas) */}
            <div className="md:hidden divide-y divide-border-warm/70">
              {data.items.map((a) => (
                <Link
                  key={a.id}
                  href={`/actas/${a.id}`}
                  className="block px-4 py-3.5 hover:bg-surface-muted/50 transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold text-gold-dark tabular-nums">
                          N°{formatFolio(a.folio)}
                        </span>
                        <span className="font-semibold text-ink truncate">
                          {a.mascotaNombre}
                        </span>
                        {a.estado === "ANULADA" && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-[#fbf1f1] text-[#9e4f4f]">
                            Anulada
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted mt-0.5 truncate">
                        {a.clienteNombre} · {a.clienteTelefono}
                      </p>
                    </div>
                    <p className="text-sm font-bold text-ink tabular-nums shrink-0">
                      {formatCLP(a.valorServicio)}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-muted mt-2">
                    <span>
                      {ESPECIE_LABEL[a.especie]} · {GENERO_LABEL[a.genero]}
                      {a.retiroEnVeterinaria
                        ? ` · ${a.veterinariaNombre || "Retiro vet."}`
                        : ""}
                    </span>
                    <span className="tabular-nums">
                      {formatDateCL(a.fecha)}
                    </span>
                  </div>
                  <p className="text-[11px] text-muted mt-1">
                    Por: <strong className="font-medium text-ink">{a.creadoPor?.nombre || a.receptorNombre}</strong>
                  </p>
                  <div className="flex items-center gap-1.5 flex-wrap mt-2">
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        ESTADO_OPERATIVO_COLOR[a.estadoOperativo] ||
                        ESTADO_OPERATIVO_COLOR.RECIBIDA
                      }`}
                    >
                      {ESTADO_OPERATIVO_LABEL[a.estadoOperativo] || "Recibida"}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        ESTADO_PAGO_COLOR[a.estadoPago] ||
                        ESTADO_PAGO_COLOR.PENDIENTE
                      }`}
                    >
                      {ESTADO_PAGO_LABEL[a.estadoPago] || "Pendiente"}
                      {a.medioPago ? ` · ${MEDIO_PAGO_LABEL[a.medioPago]}` : ""}
                    </span>
                  </div>
                </Link>
              ))}
            </div>

            {/* Vista escritorio (tabla) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-surface-muted/60 text-left text-xs text-muted border-b border-border-warm">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Folio</th>
                    <th className="py-3 px-4 font-semibold">Fecha</th>
                    <th className="py-3 px-4 font-semibold">Mascota</th>
                    <th className="py-3 px-4 font-semibold">Cliente / Tutor</th>
                    <th className="py-3 px-4 font-semibold">Veterinaria</th>
                    <th className="py-3 px-4 font-semibold">Receptor</th>
                    <th className="py-3 px-4 font-semibold text-right">Valor</th>
                    <th className="py-3 px-4 font-semibold text-right">Estado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-warm/60">
                  {data.items.map((a) => (
                    <tr
                      key={a.id}
                      className="hover:bg-surface-muted/50 transition"
                    >
                      <td className="py-3 px-4">
                        <Link
                          href={`/actas/${a.id}`}
                          className="font-mono font-bold text-gold-dark hover:underline tabular-nums"
                        >
                          N°{formatFolio(a.folio)}
                        </Link>
                      </td>
                      <td className="py-3 px-4 tabular-nums text-muted whitespace-nowrap">
                        {formatDateCL(a.fecha)}
                        <span className="text-xs ml-1.5">{a.hora}</span>
                      </td>
                      <td className="py-3 px-4">
                        <Link
                          href={`/actas/${a.id}`}
                          className="font-semibold text-ink hover:underline"
                        >
                          {a.mascotaNombre}
                        </Link>
                        <p className="text-xs text-muted">
                          {ESPECIE_LABEL[a.especie]}
                          {a.especie === "OTRO" && a.especieOtro
                            ? ` (${a.especieOtro})`
                            : ""}{" "}
                          · {GENERO_LABEL[a.genero]}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-ink font-medium">{a.clienteNombre}</p>
                        <p className="text-xs text-muted tabular-nums">
                          {a.clienteTelefono}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-muted">
                        {a.retiroEnVeterinaria
                          ? a.veterinariaNombre || "Sí"
                          : "—"}
                      </td>
                      <td className="py-3 px-4 text-muted">
                        {a.creadoPor?.nombre || a.receptorNombre}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold tabular-nums text-ink whitespace-nowrap">
                        <div>{formatCLP(a.valorServicio)}</div>
                        <span
                          className={`inline-block mt-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                            ESTADO_PAGO_COLOR[a.estadoPago] ||
                            ESTADO_PAGO_COLOR.PENDIENTE
                          }`}
                        >
                          {ESTADO_PAGO_LABEL[a.estadoPago] || "Pendiente"}
                          {a.medioPago ? ` · ${MEDIO_PAGO_LABEL[a.medioPago]}` : ""}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="flex flex-col items-end gap-1">
                          <span
                            className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                              a.estado === "ANULADA"
                                ? "bg-[#fbf1f1] text-[#9e4f4f]"
                                : "bg-[#edf4f0] text-[#3d6b52]"
                            }`}
                          >
                            {a.estado === "ANULADA" ? "Anulada" : "Activa"}
                          </span>
                          <span
                            className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                              ESTADO_OPERATIVO_COLOR[a.estadoOperativo] ||
                              ESTADO_OPERATIVO_COLOR.RECIBIDA
                            }`}
                          >
                            {ESTADO_OPERATIVO_LABEL[a.estadoOperativo] || "Recibida"}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Paginación */}
      {data.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <p className="text-xs text-muted">
            Página {data.page} de {data.totalPages}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={data.page <= 1}
              onClick={() => handlePageChange(data.page - 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-border-warm bg-surface text-ink disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              Anterior
            </button>
            <button
              type="button"
              disabled={data.page >= data.totalPages}
              onClick={() => handlePageChange(data.page + 1)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-border-warm bg-surface text-ink disabled:opacity-40 cursor-pointer"
            >
              Siguiente
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
