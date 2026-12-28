"use client";

import { useState } from "react";
import {
  Plus,
  Stethoscope,
  Search,
  Loader2,
  CheckCircle2,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { emitDataChange } from "@/lib/realtime";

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
  const [editingId, setEditingId] = useState(null);

  function startEdit(vet) {
    setEditingId(vet.id);
    setNombre(vet.nombre || "");
    setTelefono(vet.telefono || "");
    setDireccion(vet.direccion || "");
    setContacto(vet.contacto || "");
    setError("");
    setOkMsg("");
  }

  function cancelEdit() {
    setEditingId(null);
    setNombre("");
    setTelefono("");
    setDireccion("");
    setContacto("");
  }

  async function handleDelete(vet) {
    if (
      !window.confirm(
        `¿Eliminar la veterinaria "${vet.nombre}"? Las actas previas conservarán el nombre en texto.`
      )
    ) {
      return;
    }
    setError("");
    setOkMsg("");
    try {
      const res = await fetch(`/api/veterinarias/${vet.id}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "No se pudo eliminar");
      setItems((prev) => prev.filter((item) => item.id !== vet.id));
      if (editingId === vet.id) cancelEdit();
      emitDataChange("veterinarias");
      setOkMsg(`Veterinaria "${vet.nombre}" eliminada.`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setOkMsg("");
    try {
      const isEditing = Boolean(editingId);
      const res = await fetch(
        isEditing ? `/api/veterinarias/${editingId}` : "/api/veterinarias",
        {
          method: isEditing ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nombre, telefono, direccion, contacto }),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "No se pudo guardar");
      if (isEditing) {
        setItems((prev) =>
          prev
            .map((item) => (item.id === editingId ? json.veterinaria : item))
            .sort((a, b) => a.nombre.localeCompare(b.nombre))
        );
        setOkMsg(`Veterinaria "${json.veterinaria.nombre}" actualizada.`);
      } else {
        setItems((prev) =>
          [...prev, { ...json.veterinaria, _count: { actas: 0 } }].sort((a, b) =>
            a.nombre.localeCompare(b.nombre)
          )
        );
        setOkMsg(`Veterinaria "${json.veterinaria.nombre}" agregada.`);
      }
      cancelEdit();
      emitDataChange("veterinarias");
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
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {editingId ? (
              <Pencil className="w-4 h-4 text-gold-dark" />
            ) : (
              <Plus className="w-4 h-4 text-gold-dark" />
            )}
            <h2 className="font-semibold text-base text-ink">
              {editingId ? "Editar veterinaria" : "Nueva veterinaria"}
            </h2>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={cancelEdit}
              className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-ink cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              Cancelar
            </button>
          )}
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
            {editingId ? "Guardar cambios" : "Guardar veterinaria"}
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
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 sm:px-5 py-3.5"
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
                <div className="flex items-center gap-2 shrink-0">
                  <span className="tabular-nums text-xs font-semibold px-2.5 py-1 rounded-full bg-gold-soft text-gold-dark border border-[#e6cf98]">
                    {v._count?.actas || 0}{" "}
                    {(v._count?.actas || 0) === 1 ? "acta" : "actas"}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEdit(v)}
                    aria-label={`Editar ${v.nombre}`}
                    title="Editar veterinaria"
                    className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-surface-muted transition cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(v)}
                    aria-label={`Eliminar ${v.nombre}`}
                    title="Eliminar veterinaria"
                    className="p-1.5 rounded-lg text-muted hover:text-[#9e4f4f] hover:bg-[#fbf1f1] transition cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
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

