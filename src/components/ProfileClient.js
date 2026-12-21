"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Save,
  Loader2,
  CheckCircle2,
  AlertCircle,
  FileText,
  DollarSign,
} from "lucide-react";
import SignaturePad from "@/components/SignaturePad";
import { ROL_LABEL } from "@/lib/constants";
import { formatCLP, getInitials } from "@/lib/formatters";

export default function ProfileClient({ initialUser, stats }) {
  const router = useRouter();
  const [nombre, setNombre] = useState(initialUser.nombre || "");
  const [telefono, setTelefono] = useState(initialUser.telefono || "");
  const [firmaPredeterminada, setFirmaPredeterminada] = useState(
    initialUser.firmaPredeterminada || null
  );
  const [passwordActual, setPasswordActual] = useState("");
  const [passwordNueva, setPasswordNueva] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre,
          telefono,
          firmaPredeterminada,
          passwordActual,
          passwordNueva,
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        setError(json.error || "No se pudo guardar tu perfil.");
        return;
      }

      setPasswordActual("");
      setPasswordNueva("");
      setSuccess("Tu perfil y firma fueron actualizados.");
      router.refresh();
    } catch {
      setError("Error de conexión.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5 max-w-2xl mx-auto">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-ink">
          Mi Perfil
        </h1>
        <p className="text-sm text-muted">
          Actualiza tus datos, contraseña y tu firma rápida de receptor.
        </p>
      </div>

      {/* Resumen personal */}
      <div className="bg-surface border border-border-warm rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-full bg-gold-soft border border-[#e6cf98] flex items-center justify-center text-lg font-bold text-gold-dark shrink-0">
            {getInitials(nombre || initialUser.nombre)}
          </div>
          <div>
            <p className="font-semibold text-base text-ink">{initialUser.nombre}</p>
            <p className="text-xs text-muted">{initialUser.email}</p>
            <span className="inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-surface-muted text-ink">
              {ROL_LABEL[initialUser.rol] || initialUser.rol}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-5 border-t sm:border-t-0 pt-3 sm:pt-0 border-border-warm/70">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-gold-dark" />
            <div>
              <p className="text-[11px] text-muted leading-none">Mis actas</p>
              <p className="text-lg font-bold text-ink tabular-nums">
                {stats.totalActas}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-[#3d6b52]" />
            <div>
              <p className="text-[11px] text-muted leading-none">Total</p>
              <p className="text-lg font-bold text-ink tabular-nums">
                {formatCLP(stats.ingresosTotales)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-[#e3b5b5] bg-[#fbf1f1] text-[#8a3a3a] px-4 py-3 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-[#c1dacb] bg-[#edf4f0] text-[#2f5d43] px-4 py-3 text-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="bg-surface border border-border-warm rounded-2xl p-4 sm:p-5 space-y-4">
          <h2 className="font-semibold text-base text-ink pb-2 border-b border-border-warm/70">
            Datos personales
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="text-sm font-medium text-ink">
                Nombre completo
              </label>
              <input
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                className="w-full rounded-xl border border-border-warm bg-[#fffdf9] px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gold/30"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-ink">Teléfono</label>
              <input
                type="tel"
                value={telefono}
                onChange={(e) => setTelefono(e.target.value)}
                placeholder="+569..."
                className="w-full rounded-xl border border-border-warm bg-[#fffdf9] px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gold/30"
              />
            </div>
          </div>
        </div>

        <div className="bg-surface border border-border-warm rounded-2xl p-4 sm:p-5 space-y-3">
          <SignaturePad
            label="Mi firma predeterminada de receptor"
            subtitle="Al guardarla aquí, podrás reutilizarla con un toque en cada nueva acta."
            value={firmaPredeterminada}
            onChange={setFirmaPredeterminada}
          />
        </div>

        <div className="bg-surface border border-border-warm rounded-2xl p-4 sm:p-5 space-y-4">
          <h2 className="font-semibold text-base text-ink pb-2 border-b border-border-warm/70">
            Cambiar contraseña (opcional)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1">
              <label className="text-sm font-medium text-ink">
                Contraseña actual
              </label>
              <input
                type="password"
                value={passwordActual}
                onChange={(e) => setPasswordActual(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-border-warm bg-[#fffdf9] px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gold/30"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-ink">
                Nueva contraseña
              </label>
              <input
                type="password"
                minLength={passwordNueva ? 6 : 0}
                value={passwordNueva}
                onChange={(e) => setPasswordNueva(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full rounded-xl border border-border-warm bg-[#fffdf9] px-3.5 py-2.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gold/30"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-[#3c332b] disabled:opacity-60 transition cursor-pointer shadow-sm"
          >
            {saving ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4 text-[#f1cb77]" />
            )}
            Guardar perfil
          </button>
        </div>
      </form>
    </div>
  );
}
