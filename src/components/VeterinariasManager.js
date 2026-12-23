"use client";

import { useState } from "react";
import { Plus, Stethoscope, Search, Loader2, CheckCircle2 } from "lucide-react";

export default function VeterinariasManager({ initialItems = [] }) {
  const [items, setItems] = useState(initialItems);
  const [search, setSearch] = useState("");
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [direccion, setDireccion] = useState("");
  const [contacto, setContacto] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [okMsg, setOkMsg] = useState("");

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setOkMsg("");
    try {
      const res = await fetch("/api/veterinarias", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre, telefono, direccion, contacto }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No se pudo guardar");
      setItems((prev) =>
        [...prev, { ...json.veterinaria, _count: { actas: 0 } }].sort((a, b) =>
          a.nombre.localeCompare(b.nombre)
        )
      );
      setNombre("");
      setTelefono("");
      setDireccion("");
      setContacto("");
      setOkMsg(`Veterinaria "${json.veterinaria.nombre}" agregada.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  const filtered = items.filter((v) =>
    v.nombre.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-ink tracking-tight">
          Veterinarias
        </h1>
        <p className="text-sm text-muted mt-0.5">
          Directorio normalizado de clínicas veterinarias asociadas para retiros y reportes.
        </p>
      </div>

      {/* Formulario rápido */}
      <form
        onSubmit={handleCreate}
        className="bg-surface border border-border-warm rounded-2xl p-4 sm:p-5 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Plus className="w-4 h-4 text-gold-dark" />
          <h2 className="font-semibold text-base text-ink">
            Nueva veterinaria
          </h2>
        </div>

        {error && (
          <div className="rounded-xl border border-[#e3b5b5] bg-[#fbf1f1] text-[#8a3a3a] px-3.5 py-2.5 text-sm">
            {error}
          </div>
        )}
        {okMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-[#c8dfd1] bg-[#edf4f0] text-[#3d6b52] px-3.5 py-2.5 text-sm">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {okMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Nombre de la clínica *"
            className="rounded-xl border border-border-warm bg-background px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gold/40"
          />
          <input
            type="text"
            value={telefono}
            onChange={(e) => setTelefono(e.target.value)}
            placeholder="Teléfono"
            className="rounded-xl border border-border-warm bg-background px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gold/40"
          />
          <input
            type="text"
            value={contacto}
            onChange={(e) => setContacto(e.target.value)}
            placeholder="Persona de contacto"
            className="rounded-xl border border-border-warm bg-background px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gold/40"
          />
          <input
            type="text"
            value={direccion}
            onChange={(e) => setDireccion(e.target.value)}
            placeholder="Dirección"
            className="rounded-xl border border-border-warm bg-background px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gold/40"
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || !nombre.trim()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-[#3c332b] disabled:opacity-50 transition cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Plus className="w-4 h-4 text-[#f1cb77]" />
            )}
            Guardar veterinaria
          </button>
        </div>
      </form>

      {/* Lista */}
      <div className="bg-surface border border-border-warm rounded-2xl overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 sm:px-5 py-4 border-b border-border-warm">
          <div className="flex items-center gap-2">
            <Stethoscope className="w-4 h-4 text-gold-dark" />
            <h2 className="font-semibold text-base text-ink">
              Clínicas registradas ({filtered.length})
            </h2>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar veterinaria..."
              className="w-full rounded-xl border border-border-warm bg-background pl-9 pr-3 py-1.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gold/40"
            />
          </div>
        </div>

        {filtered.length > 0 ? (
          <div className="divide-y divide-border-warm/70">
            {filtered.map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-ink truncate">
                    {v.nombre}
                  </p>
                  <p className="text-xs text-muted truncate">
                    {[v.contacto, v.telefono, v.direccion]
                      .filter(Boolean)
                      .join(" · ") || "Sin datos de contacto"}
                  </p>
                </div>
                <span className="shrink-0 tabular-nums text-xs font-semibold px-2.5 py-1 rounded-full bg-gold-soft text-gold-dark border border-[#e6cf98]">
                  {v._count?.actas || 0}{" "}
                  {(v._count?.actas || 0) === 1 ? "acta" : "actas"}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted text-center py-8">
            Aún no hay veterinarias registradas.
          </p>
        )}
      </div>
    </div>
  );
}

