"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, AlertCircle, Lock, Mail, User, Phone, ShieldCheck } from "lucide-react";
import PetMemoriesLogo from "@/components/PetMemoriesLogo";
import DbSetupBanner from "@/components/DbSetupBanner";
import IosInstallBanner from "@/components/IosInstallBanner";

export default function LoginForm({ dbConfigured, needsBootstrap }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";

  const [mode, setMode] = useState(needsBootstrap ? "bootstrap" : "login");
  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const endpoint =
        mode === "bootstrap" ? "/api/auth/bootstrap" : "/api/auth/login";
      const payload =
        mode === "bootstrap"
          ? { nombre, email, telefono, password }
          : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok) {
        setError(json.error || "No se pudo iniciar sesión.");
        return;
      }

      const safeNext =
        nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";
      router.push(safeNext);
      router.refresh();
    } catch {
      setError("Error de conexión. Intenta nuevamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center space-y-3">
          <div className="flex justify-center">
            <PetMemoriesLogo size={76} />
          </div>
          <div>
            <h1 className="font-serif text-3xl font-semibold text-ink tracking-tight">
              PetMemories
            </h1>
            <p className="text-sm text-muted mt-1">
              {mode === "bootstrap"
                ? "Configuración inicial: crea la cuenta de administrador."
                : "Sistema de Actas de Recepción y Estadísticas"}
            </p>
          </div>
        </div>

        {!dbConfigured ? (
          <DbSetupBanner />
        ) : (
          <div className="bg-surface border border-border-warm rounded-2xl shadow-sm p-5 sm:p-6 space-y-4">
            {mode === "bootstrap" && (
              <div className="flex items-start gap-2.5 rounded-xl bg-gold-soft border border-[#e6cf98] px-3.5 py-2.5 text-xs text-ink">
                <ShieldCheck className="w-4 h-4 text-gold-dark shrink-0 mt-0.5" />
                <p>
                  No hay usuarios registrados todavía. Crea el primer
                  <strong> Administrador</strong> para ingresar y luego agregar a
                  tu equipo.
                </p>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-xl border border-[#e3b5b5] bg-[#fbf1f1] text-[#8a3a3a] px-3.5 py-2.5 text-sm">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {mode === "bootstrap" && (
                <>
                  <div className="space-y-1">
                    <label className="text-sm font-medium text-ink">
                      Nombre completo
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={nombre}
                        onChange={(e) => setNombre(e.target.value)}
                        placeholder="Tu nombre"
                        className="w-full rounded-xl border border-border-warm bg-[#fffdf9] pl-10 pr-4 py-2.5 text-base sm:text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-sm font-medium text-ink">
                      Teléfono (opcional)
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="tel"
                        value={telefono}
                        onChange={(e) => setTelefono(e.target.value)}
                        placeholder="+569 1234 5678"
                        className="w-full rounded-xl border border-border-warm bg-[#fffdf9] pl-10 pr-4 py-2.5 text-base sm:text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="space-y-1">
                <label className="text-sm font-medium text-ink">
                  Correo electrónico
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="nombre@petmemories.cl"
                    className="w-full rounded-xl border border-border-warm bg-[#fffdf9] pl-10 pr-4 py-2.5 text-base sm:text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-ink">
                  Contraseña
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={mode === "bootstrap" ? 6 : 1}
                    autoComplete={
                      mode === "bootstrap" ? "new-password" : "current-password"
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-border-warm bg-[#fffdf9] pl-10 pr-4 py-2.5 text-base sm:text-sm text-ink focus:outline-none focus:ring-2 focus:ring-gold/30 focus:border-gold"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-ink text-white py-3 text-sm font-semibold hover:bg-[#3c332b] disabled:opacity-60 transition cursor-pointer mt-2"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {mode === "bootstrap"
                  ? "Crear administrador e ingresar"
                  : "Iniciar sesión"}
              </button>
            </form>

            {needsBootstrap && (
              <div className="text-center pt-1">
                <button
                  type="button"
                  onClick={() =>
                    setMode((m) => (m === "bootstrap" ? "login" : "bootstrap"))
                  }
                  className="text-xs text-muted hover:text-ink underline cursor-pointer"
                >
                  {mode === "bootstrap"
                    ? "Ya tengo una cuenta"
                    : "Volver a configuración inicial"}
                </button>
              </div>
            )}
          </div>
        )}

        <p className="text-center text-xs text-muted">
          www.petmemories.cl · Uso interno del equipo
        </p>
      </div>

      <IosInstallBanner offsetBottom="bottom-4" />
    </div>
  );
}
