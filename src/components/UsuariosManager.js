"use client";

import { useState } from "react";
import {
  UserPlus,
  Pencil,
  Trash2,
  Loader2,
  X,
  AlertCircle,
  CheckCircle2,
  Shield,
  User,
} from "lucide-react";
import { formatCLP, getInitials } from "@/lib/formatters";
import { ROL_LABEL } from "@/lib/constants";

export default function UsuariosManager({ initialUsuarios, currentUserId }) {
  const [usuarios, setUsuarios] = useState(initialUsuarios);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    nombre: "",
    email: "",
    telefono: "",
    rol: "RECEPTOR",
    activo: true,
    password: "",
  });
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState("");
  const [listError, setListError] = useState("");
  const [success, setSuccess] = useState("");

  function openCreate() {
    setEditing(null);
    setForm({
      nombre: "",
      email: "",
      telefono: "",
      rol: "RECEPTOR",
      activo: true,
      password: "",
    });
    setError("");
    setModalOpen(true);
  }

  function openEdit(u) {
    setEditing(u);
    setForm({
      nombre: u.nombre,
      email: u.email,
      telefono: u.telefono || "",
      rol: u.rol,
      activo: u.activo,
      password: "",
    });
    setError("");
    setModalOpen(true);
  }

  async function refreshList() {
    const res = await fetch("/api/usuarios");
    const json = await res.json();
    if (res.ok && json.usuarios) {
      setUsuarios(json.usuarios);
    }
  }

  async function handleDelete(u) {
    if (u.id === currentUserId) return;
    const confirmed = window.confirm(
      `¿Eliminar definitivamente al usuario "${u.nombre}"? Esta acción no se puede deshacer.`
    );
    if (!confirmed) return;

    setDeletingId(u.id);
    setListError("");
    setSuccess("");

    try {
      const res = await fetch(`/api/usuarios/${u.id}`, {
        method: "DELETE",
      });
      const json = await res.json();

      if (!res.ok) {
        setListError(json.error || "No se pudo eliminar el usuario.");
        return;
      }

      await refreshList();
      setSuccess(`Usuario "${u.nombre}" eliminado correctamente.`);
    } catch {
      setListError("Error de conexión.");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const url = editing ? `/api/usuarios/${editing.id}` : "/api/usuarios";
      const method = editing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();

      if (!res.ok) {
        setError(json.error || "No se pudo guardar el usuario.");
        return;
      }

      await refreshList();
      setModalOpen(false);
      setSuccess(
        editing
          ? `Usuario "${json.usuario.nombre}" actualizado.`
          : `Usuario "${json.usuario.nombre}" creado correctamente.`
      );
    } catch {
      setError("Error de conexión.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
            Usuarios del Equipo
          </h1>
          <p className="text-sm text-muted">
            Cada acta queda asociada al usuario que la registra para las estadísticas.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-[#3c332b] transition cursor-pointer shadow-sm"
        >
          <UserPlus className="w-4 h-4 text-[#f1cb77]" />
          Nuevo usuario
        </button>
      </div>

      {listError && (
        <div className="flex items-start gap-2 rounded-xl border border-[#e3b5b5] bg-[#fbf1f1] text-[#8a3a3a] px-4 py-3 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{listError}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-[#c1dacb] bg-[#edf4f0] text-[#2f5d43] px-4 py-3 text-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {usuarios.map((u) => (
          <div
            key={u.id}
            className={`bg-surface border rounded-2xl p-4 flex flex-col gap-3 ${
              u.activo ? "border-border-warm" : "border-border-warm opacity-65"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-11 h-11 rounded-full flex items-center justify-center text-sm font-bold shrink-0 border ${
                    u.rol === "ADMIN"
                      ? "bg-gold-soft text-gold-dark border-[#e6cf98]"
                      : "bg-surface-muted text-ink border-border-warm"
                  }`}
                >
                  {getInitials(u.nombre)}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-semibold text-ink truncate">
                      {u.nombre}
                    </h2>
                    {u.id === currentUserId && (
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-surface-muted text-muted">
                        Tú
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted truncate">{u.email}</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => openEdit(u)}
                  className="p-2 rounded-xl border border-border-warm text-muted hover:text-ink hover:bg-surface-muted transition cursor-pointer"
                  aria-label={`Editar ${u.nombre}`}
                >
                  <Pencil className="w-4 h-4" />
                </button>
                {u.id !== currentUserId && (
                  <button
                    type="button"
                    disabled={deletingId === u.id}
                    onClick={() => handleDelete(u)}
                    className="p-2 rounded-xl border border-border-warm text-muted hover:text-[#9e4f4f] hover:border-[#e3b5b5] hover:bg-[#fbf1f1] transition cursor-pointer disabled:opacity-50"
                    aria-label={`Eliminar ${u.nombre}`}
                  >
                    {deletingId === u.id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-surface-muted text-ink font-medium">
                {u.rol === "ADMIN" ? (
                  <Shield className="w-3 h-3 text-gold-dark" />
                ) : (
                  <User className="w-3 h-3 text-muted" />
                )}
                {ROL_LABEL[u.rol] || u.rol}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full font-semibold ${
                  u.activo
                    ? "bg-[#edf4f0] text-[#3d6b52]"
                    : "bg-[#fbf1f1] text-[#9e4f4f]"
                }`}
              >
                {u.activo ? "Activo" : "Inactivo"}
              </span>
              {u.telefono && (
                <span className="text-muted tabular-nums">{u.telefono}</span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-border-warm/70">
              <div>
                <p className="text-[11px] text-muted">Actas creadas</p>
                <p className="text-base font-bold text-ink tabular-nums">
                  {u.totalActas || 0}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-muted">Ingresos asociados</p>
                <p className="text-base font-bold text-ink tabular-nums">
                  {formatCLP(u.ingresosTotales || 0)}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Modal crear / editar */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/40 backdrop-blur-[1px]">
          <div className="w-full max-w-md bg-surface border border-border-warm rounded-2xl shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border-warm">
              <h2 className="font-serif text-xl font-semibold text-ink">
                {editing ? "Editar usuario" : "Nuevo usuario"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-muted hover:bg-surface-muted cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-[#e3b5b5] bg-[#fbf1f1] text-[#8a3a3a] px-3 py-2 text-sm">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-sm font-medium text-ink">
                  Nombre completo *
                </label>
                <input
                  type="text"
                  required
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  placeholder="Ej: Camila Morales"
                  className="w-full rounded-xl border border-border-warm bg-[#fffdf9] px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gold/30"
                />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-ink">Correo *</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="camila@petmemories.cl"
                  className="w-full rounded-xl border border-border-warm bg-[#fffdf9] px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gold/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-sm font-medium text-ink">
                    Teléfono
                  </label>
                  <input
                    type="tel"
                    value={form.telefono}
                    onChange={(e) =>
                      setForm({ ...form, telefono: e.target.value })
                    }
                    placeholder="+569..."
                    className="w-full rounded-xl border border-border-warm bg-[#fffdf9] px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gold/30"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-sm font-medium text-ink">Rol</label>
                  <select
                    value={form.rol}
                    disabled={editing?.id === currentUserId}
                    onChange={(e) => setForm({ ...form, rol: e.target.value })}
                    className="w-full rounded-xl border border-border-warm bg-[#fffdf9] px-3 py-2.5 text-sm text-ink disabled:bg-surface-muted"
                  >
                    <option value="RECEPTOR">Receptor</option>
                    <option value="ADMIN">Administrador</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-ink">
                  {editing
                    ? "Nueva contraseña (dejar vacío para mantener)"
                    : "Contraseña inicial *"}
                </label>
                <input
                  type="password"
                  required={!editing}
                  minLength={editing ? 0 : 6}
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  placeholder="Mínimo 6 caracteres"
                  className="w-full rounded-xl border border-border-warm bg-[#fffdf9] px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gold/30"
                />
              </div>

              {editing && editing.id !== currentUserId && (
                <label className="flex items-center gap-2.5 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.activo}
                    onChange={(e) =>
                      setForm({ ...form, activo: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#2B241E]"
                  />
                  <span className="text-sm text-ink">
                    Usuario activo (puede iniciar sesión)
                  </span>
                </label>
              )}

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-border-warm text-sm font-medium text-ink hover:bg-surface-muted cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-[#3c332b] disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                  {editing ? "Guardar" : "Crear usuario"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
