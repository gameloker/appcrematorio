"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Save,
  Loader2,
  AlertCircle,
  Scale,
  PawPrint,
  User,
  FileSignature,
  CalendarClock,
  Settings2,
  X,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  Check,
} from "lucide-react";
import SignaturePad from "@/components/SignaturePad";
import {
  BRAND,
  ESPECIES,
  GENEROS,
  TIPOS_SERVICIO,
  ESTADOS_OPERATIVOS,
  ESTADOS_PAGO,
  MEDIOS_PAGO,
  ADICIONALES_OPTIONS,
  getPrecioPorPeso,
} from "@/lib/constants";
import {
  calculateAgeText,
  formatCLP,
  formatFolio,
  getNowTimeCL,
  getTodayCL,
} from "@/lib/formatters";
import { emitDataChange } from "@/lib/realtime";

export default function ActaForm({
  mode = "create",
  initialActa = null,
  nextFolio = 520,
  user,
  veterinariasSugeridas = [],
}) {
  const router = useRouter();
  const isEdit = mode === "edit";

  const [form, setForm] = useState({
    folio: isEdit ? String(initialActa.folio) : String(nextFolio),
    fecha: isEdit ? initialActa.fecha : getTodayCL(),
    hora: isEdit ? initialActa.hora : getNowTimeCL(),
    clienteNombre: initialActa?.clienteNombre || "",
    clienteDireccion: initialActa?.clienteDireccion || "",
    clienteTelefono: initialActa?.clienteTelefono || "+569",
    clienteCorreo: initialActa?.clienteCorreo || "",
    retiroEnVeterinaria: initialActa?.retiroEnVeterinaria || false,
    veterinariaNombre: initialActa?.veterinariaNombre || "",
    mascotaNombre: initialActa?.mascotaNombre || "",
    especie: initialActa?.especie || "CANINO",
    especieOtro: initialActa?.especieOtro || "",
    genero: initialActa?.genero || "MACHO",
    raza: initialActa?.raza || "",
    fechaNacimiento: initialActa?.fechaNacimiento || "",
    fechaFallecimiento:
      initialActa?.fechaFallecimiento || (isEdit ? "" : getTodayCL()),
    edadTexto: initialActa?.edadTexto || "",
    pesoKg:
      initialActa?.pesoKg !== null && initialActa?.pesoKg !== undefined
        ? String(initialActa.pesoKg)
        : "",
    valorServicio:
      initialActa?.valorServicio !== null &&
      initialActa?.valorServicio !== undefined
        ? String(initialActa.valorServicio)
        : "",
    adicionales: Array.isArray(initialActa?.adicionales)
      ? initialActa.adicionales.map((a) => ({
          tipo: a.tipo,
          valor:
            a.valor !== undefined && a.valor !== null ? String(a.valor) : "",
        }))
      : [],
    observaciones: initialActa?.observaciones || "",
    tipoServicio: initialActa?.tipoServicio || "INDIVIDUAL",
    estadoOperativo: initialActa?.estadoOperativo || "RECIBIDA",
    estadoPago: initialActa?.estadoPago || "PENDIENTE",
    medioPago: initialActa?.medioPago || "",
    canalLlegada: initialActa?.canalLlegada || "",
    firmaCliente: initialActa?.firmaCliente || null,
    firmaReceptor: initialActa?.firmaReceptor || null,
    receptorNombre: initialActa?.receptorNombre || user?.nombre || "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const isAdmin = user?.rol === "ADMIN";
  const [tiposAdicional, setTiposAdicional] = useState(
    ADICIONALES_OPTIONS.map((opt) => ({
      id: opt.value,
      clave: opt.value,
      nombre: opt.label,
      activo: true,
    }))
  );
  const [showAdicModal, setShowAdicModal] = useState(false);
  const [newAdicName, setNewAdicName] = useState("");
  const [adicSaving, setAdicSaving] = useState(false);
  const [adicError, setAdicError] = useState("");
  const [editingAdicId, setEditingAdicId] = useState(null);
  const [editingAdicName, setEditingAdicName] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/adicionales", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && Array.isArray(json?.tipos) && json.tipos.length > 0) {
          setTiposAdicional(json.tipos);
        }
      })
      .catch(() => {
        // Mantiene lista por defecto si la tabla aún no existe
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleCreateAdicional() {
    const nombre = newAdicName.trim();
    if (!nombre) return;
    setAdicError("");
    setAdicSaving(true);
    try {
      const res = await fetch("/api/adicionales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAdicError(json.error || "No se pudo crear el adicional.");
        return;
      }
      setNewAdicName("");
      setTiposAdicional((prev) => [...prev, json.tipo]);
      emitDataChange("adicionales");
    } catch {
      setAdicError("Error de conexión al crear el adicional.");
    } finally {
      setAdicSaving(false);
    }
  }

  async function handleToggleAdicional(tipo) {
    setAdicError("");
    const res = await fetch(`/api/adicionales/${tipo.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activo: !tipo.activo }),
    });
    const json = await res.json();
    if (res.ok && json.tipo) {
      setTiposAdicional((prev) =>
        prev.map((t) => (t.id === json.tipo.id ? json.tipo : t))
      );
      emitDataChange("adicionales");
    } else {
      setAdicError(json.error || "No se pudo actualizar el adicional.");
    }
  }

  async function handleSaveEditAdicional(id) {
    const nombre = editingAdicName.trim();
    if (!nombre) return;
    setAdicError("");
    setAdicSaving(true);
    try {
      const res = await fetch(`/api/adicionales/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAdicError(json.error || "No se pudo modificar el adicional.");
        return;
      }
      setTiposAdicional((prev) =>
        prev.map((t) => (t.id === id ? json.tipo : t))
      );
      setEditingAdicId(null);
      setEditingAdicName("");
      emitDataChange("adicionales");
    } catch {
      setAdicError("Error de conexión al modificar el adicional.");
    } finally {
      setAdicSaving(false);
    }
  }

  async function handleDeleteAdicional(tipo) {
    if (
      !window.confirm(
        `¿Eliminar el adicional "${tipo.nombre}"? Las actas previas conservarán su registro.`
      )
    ) {
      return;
    }
    setAdicError("");
    try {
      const res = await fetch(`/api/adicionales/${tipo.id}`, {
        method: "DELETE",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setAdicError(json.error || "No se pudo eliminar el adicional.");
        return;
      }
      setTiposAdicional((prev) => prev.filter((t) => t.id !== tipo.id));
      emitDataChange("adicionales");
    } catch {
      setAdicError("Error de conexión al eliminar el adicional.");
    }
  }

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  function handlePesoChange(value) {
    const precio = getPrecioPorPeso(value);
    setForm((prev) => ({
      ...prev,
      pesoKg: value,
      ...(precio !== null ? { valorServicio: String(precio) } : {}),
    }));
    setFieldErrors((prev) => {
      if (!prev.pesoKg && !prev.valorServicio) return prev;
      const next = { ...prev };
      delete next.pesoKg;
      if (precio !== null) delete next.valorServicio;
      return next;
    });
  }

  function handleDateChange(name, value) {
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      const computed = calculateAgeText(
        name === "fechaNacimiento" ? value : prev.fechaNacimiento,
        name === "fechaFallecimiento" ? value : prev.fechaFallecimiento
      );
      if (computed) {
        next.edadTexto = computed;
      }
      return next;
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setFieldErrors({});

    try {
      const payload = {
        ...form,
        folio: isEdit ? undefined : form.folio,
      };
      const url = isEdit ? `/api/actas/${initialActa.id}` : "/api/actas";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (!res.ok) {
        setError(json.error || "No se pudo guardar el acta.");
        if (json.fields) setFieldErrors(json.fields);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      emitDataChange("actas");
      router.push(`/actas/${json.acta.id}`);
      router.refresh();
    } catch {
      setError("Error de conexión. Verifica tu internet e intenta nuevamente.");
    } finally {
      setSubmitting(false);
    }
  }

  const numericValor = Number(String(form.valorServicio).replace(/[^\d]/g, ""));

  return (
    <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            href={isEdit ? `/actas/${initialActa.id}` : "/actas"}
            className="w-9 h-9 rounded-xl bg-surface border border-border-warm flex items-center justify-center text-ink hover:bg-surface-muted shrink-0"
            aria-label="Volver"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="font-serif text-xl sm:text-2xl font-semibold text-ink truncate">
              {isEdit
                ? `Editar Acta N°${formatFolio(initialActa.folio)}`
                : "Nueva Acta de Recepción"}
            </h1>
            <p className="text-xs text-muted">
              {isEdit
                ? "Modifica los campos necesarios y guarda los cambios."
                : "Completa los datos desde tu teléfono o computador."}
            </p>
          </div>
        </div>
        <div className="shrink-0 text-right hidden sm:block">
          <p className="text-[11px] uppercase tracking-wider text-muted font-semibold">
            Folio
          </p>
          <p className="text-lg font-mono font-bold text-gold-dark tabular-nums">
            N°{formatFolio(form.folio || nextFolio)}
          </p>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#e3b5b5] bg-[#fbf1f1] text-[#8a3a3a] px-4 py-3 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* 1. Fecha, hora y folio */}
      <SectionCard icon={CalendarClock} title="Datos del Acta">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          <div className="min-w-0">
            <Field label="Fecha *" error={fieldErrors.fecha}>
              <input
                type="date"
                value={form.fecha}
                onChange={(e) => updateField("fecha", e.target.value)}
                className={`${inputCls(fieldErrors.fecha)} min-w-0`}
                required
              />
            </Field>
          </div>
          <div className="min-w-0">
            <Field label="Hora *" error={fieldErrors.hora}>
              <input
                type="time"
                value={form.hora}
                onChange={(e) => updateField("hora", e.target.value)}
                className={`${inputCls(fieldErrors.hora)} min-w-0`}
                required
              />
            </Field>
          </div>
          <div className="col-span-2 sm:col-span-1 min-w-0">
            <Field
              label={isEdit ? "Folio (fijo)" : "Folio N°"}
              error={fieldErrors.folio}
              hint={!isEdit ? "Correlativo automático" : undefined}
            >
              <input
                type="number"
                inputMode="numeric"
                value={form.folio}
                disabled={isEdit}
                onChange={(e) => updateField("folio", e.target.value)}
                className={`${inputCls(fieldErrors.folio)} font-mono font-semibold tabular-nums disabled:bg-surface-muted disabled:text-muted`}
              />
            </Field>
          </div>
        </div>
      </SectionCard>

      {/* 2. Cliente / Tutor */}
      <SectionCard icon={User} title="Cliente / Tutor">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <Field
              label="Nombre Cliente / Tutor *"
              error={fieldErrors.clienteNombre}
            >
              <input
                type="text"
                value={form.clienteNombre}
                onChange={(e) => updateField("clienteNombre", e.target.value)}
                placeholder="Ej: Lesly Muñoz"
                className={inputCls(fieldErrors.clienteNombre)}
                required
              />
            </Field>
          </div>

          <div className="sm:col-span-2">
            <Field label="Dirección" error={fieldErrors.clienteDireccion}>
              <input
                type="text"
                value={form.clienteDireccion}
                onChange={(e) =>
                  updateField("clienteDireccion", e.target.value)
                }
                placeholder="Ej: Pasaje Oviedo 190 Villa Asturias"
                className={inputCls(fieldErrors.clienteDireccion)}
              />
            </Field>
          </div>

          <Field label="Teléfono *" error={fieldErrors.clienteTelefono}>
            <input
              type="tel"
              inputMode="tel"
              value={form.clienteTelefono}
              onChange={(e) => updateField("clienteTelefono", e.target.value)}
              placeholder="+569 1234 5678"
              className={inputCls(fieldErrors.clienteTelefono)}
              required
            />
          </Field>

          <Field label="Correo@" error={fieldErrors.clienteCorreo}>
            <input
              type="email"
              inputMode="email"
              value={form.clienteCorreo}
              onChange={(e) => updateField("clienteCorreo", e.target.value)}
              placeholder="cliente@correo.cl"
              className={inputCls(fieldErrors.clienteCorreo)}
            />
          </Field>

          <div className="sm:col-span-2 pt-1 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <span className="text-sm font-medium text-ink shrink-0">
                Retiro en veterinaria
              </span>
              <div className="grid grid-cols-2 gap-2 sm:w-52">
                <button
                  type="button"
                  onClick={() => updateField("retiroEnVeterinaria", true)}
                  className={`py-2.5 rounded-xl text-sm font-semibold border transition cursor-pointer ${
                    form.retiroEnVeterinaria
                      ? "bg-ink text-white border-ink"
                      : "bg-background text-muted border-border-warm hover:bg-surface-muted"
                  }`}
                >
                  Sí
                </button>
                <button
                  type="button"
                  onClick={() => updateField("retiroEnVeterinaria", false)}
                  className={`py-2.5 rounded-xl text-sm font-semibold border transition cursor-pointer ${
                    !form.retiroEnVeterinaria
                      ? "bg-ink text-white border-ink"
                      : "bg-background text-muted border-border-warm hover:bg-surface-muted"
                  }`}
                >
                  No
                </button>
              </div>
            </div>

            {form.retiroEnVeterinaria && (
              <Field
                label="Veterinaria"
                error={fieldErrors.veterinariaNombre}
                hint={
                  veterinariasSugeridas.length === 0 ? (
                    <span>
                      No hay veterinarias creadas.{" "}
                      <Link
                        href="/veterinarias"
                        className="font-semibold text-gold-dark hover:underline"
                      >
                        Crear en Veterinarias
                      </Link>
                    </span>
                  ) : undefined
                }
              >
                <select
                  value={form.veterinariaNombre}
                  onChange={(e) =>
                    updateField("veterinariaNombre", e.target.value)
                  }
                  className={inputCls(fieldErrors.veterinariaNombre)}
                >
                  <option value="">Selecciona una veterinaria...</option>
                  {form.veterinariaNombre &&
                    !veterinariasSugeridas.includes(form.veterinariaNombre) && (
                      <option value={form.veterinariaNombre}>
                        {form.veterinariaNombre}
                      </option>
                    )}
                  {veterinariasSugeridas.map((vet) => (
                    <option key={vet} value={vet}>
                      {vet}
                    </option>
                  ))}
                </select>
              </Field>
            )}
          </div>
        </div>
      </SectionCard>

      {/* 3. Mascota y Servicio */}
      <SectionCard icon={PawPrint} title="Datos de la Mascota">
        <div className="space-y-4">
          <Field
            label="Nombre mascota *"
            error={fieldErrors.mascotaNombre}
          >
            <input
              type="text"
              value={form.mascotaNombre}
              onChange={(e) => updateField("mascotaNombre", e.target.value)}
              placeholder="Ej: Yuki"
              className={inputCls(fieldErrors.mascotaNombre)}
              required
            />
          </Field>

          {/* Especie */}
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-ink">Especie *</label>
            <div className="grid grid-cols-3 gap-2">
              {ESPECIES.map((e) => (
                <button
                  key={e.value}
                  type="button"
                  onClick={() => updateField("especie", e.value)}
                  className={`py-2.5 px-2 rounded-xl text-sm font-semibold border transition cursor-pointer ${
                    form.especie === e.value
                      ? "bg-gold-soft text-ink border-gold ring-1 ring-gold/40"
                      : "bg-background text-muted border-border-warm hover:bg-surface-muted"
                  }`}
                >
                  {e.label}
                </button>
              ))}
            </div>
            {fieldErrors.especie && (
              <p className="text-xs text-[#9e4f4f]">{fieldErrors.especie}</p>
            )}
          </div>

          {form.especie === "OTRO" && (
            <Field
              label="Especificar otra especie *"
              error={fieldErrors.especieOtro}
            >
              <input
                type="text"
                value={form.especieOtro}
                onChange={(e) => updateField("especieOtro", e.target.value)}
                placeholder="Ej: Conejo, Ave, Hámster..."
                className={inputCls(fieldErrors.especieOtro)}
              />
            </Field>
          )}

          {/* Género + Raza */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-ink">Género *</label>
              <div className="grid grid-cols-2 gap-2">
                {GENEROS.map((g) => (
                  <button
                    key={g.value}
                    type="button"
                    onClick={() => updateField("genero", g.value)}
                    className={`py-2.5 rounded-xl text-sm font-semibold border transition cursor-pointer ${
                      form.genero === g.value
                        ? "bg-gold-soft text-ink border-gold ring-1 ring-gold/40"
                        : "bg-background text-muted border-border-warm hover:bg-surface-muted"
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <Field label="Raza" error={fieldErrors.raza}>
              <input
                type="text"
                value={form.raza}
                onChange={(e) => updateField("raza", e.target.value)}
                placeholder="Ej: Mestizo, Golden Retriever..."
                className={inputCls(fieldErrors.raza)}
              />
            </Field>
          </div>

          {/* Fechas y edad */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Field
              label="Fecha nacimiento"
              error={fieldErrors.fechaNacimiento}
            >
              <input
                type="date"
                value={form.fechaNacimiento}
                onChange={(e) =>
                  handleDateChange("fechaNacimiento", e.target.value)
                }
                className={inputCls(fieldErrors.fechaNacimiento)}
              />
            </Field>
            <Field
              label="Fecha fallecimiento"
              error={fieldErrors.fechaFallecimiento}
            >
              <input
                type="date"
                value={form.fechaFallecimiento}
                onChange={(e) =>
                  handleDateChange("fechaFallecimiento", e.target.value)
                }
                className={inputCls(fieldErrors.fechaFallecimiento)}
              />
            </Field>
            <div className="col-span-2 sm:col-span-1">
              <Field
                label="Edad"
                error={fieldErrors.edadTexto}
                hint="Se calcula sola o edítala"
              >
                <input
                  type="text"
                  value={form.edadTexto}
                  onChange={(e) => updateField("edadTexto", e.target.value)}
                  placeholder="Ej: 1 año"
                  className={inputCls(fieldErrors.edadTexto)}
                />
              </Field>
            </div>
          </div>

          {/* Peso y Valor Servicio */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Field
              label="Peso referencial (Kgs.)"
              error={fieldErrors.pesoKg}
              hint="Calcula el valor del servicio automáticamente"
            >
              <div className="relative">
                <input
                  type="text"
                  inputMode="decimal"
                  value={form.pesoKg}
                  onChange={(e) => handlePesoChange(e.target.value)}
                  placeholder="Ej: 4"
                  className={`${inputCls(fieldErrors.pesoKg)} pr-12 tabular-nums`}
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted">
                  Kgs.
                </span>
              </div>
            </Field>

            <Field
              label="Valor Servicio (CLP) *"
              error={fieldErrors.valorServicio}
              hint={
                numericValor > 0
                  ? `Se mostrará como ${formatCLP(numericValor)} (editable)`
                  : "Se calcula según el peso o ingrésalo manual"
              }
            >
              <div className="relative">
                <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">
                  $
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={form.valorServicio}
                  onChange={(e) =>
                    updateField(
                      "valorServicio",
                      e.target.value.replace(/[^\d]/g, "")
                    )
                  }
                  placeholder="175000"
                  className={`${inputCls(fieldErrors.valorServicio)} pl-7 tabular-nums font-semibold`}
                  required
                />
              </div>
            </Field>
          </div>

          {/* Nota importante del formulario físico */}
          <div className="flex items-start gap-2.5 rounded-xl bg-gold-soft border border-[#e6cf98] px-3.5 py-2.5 text-xs text-ink">
            <Scale className="w-4 h-4 text-gold-dark shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Importante:</strong>{" "}
              {BRAND.disclaimer.replace(/^Importante:\s*/i, "")}
            </p>
          </div>

          {/* Servicio, estado operativo y pago */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-border-warm/60">
            <Field label="Tipo de servicio" error={fieldErrors.tipoServicio}>
              <select
                value={form.tipoServicio}
                onChange={(e) => updateField("tipoServicio", e.target.value)}
                className={inputCls(fieldErrors.tipoServicio)}
              >
                {TIPOS_SERVICIO.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Estado operativo" error={fieldErrors.estadoOperativo}>
              <select
                value={form.estadoOperativo}
                onChange={(e) => updateField("estadoOperativo", e.target.value)}
                className={inputCls(fieldErrors.estadoOperativo)}
              >
                {ESTADOS_OPERATIVOS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Estado de pago" error={fieldErrors.estadoPago}>
              <select
                value={form.estadoPago}
                onChange={(e) => updateField("estadoPago", e.target.value)}
                className={inputCls(fieldErrors.estadoPago)}
              >
                {ESTADOS_PAGO.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </Field>

            <Field label="Medio de pago" error={fieldErrors.medioPago}>
              <select
                value={form.medioPago}
                onChange={(e) => updateField("medioPago", e.target.value)}
                className={inputCls(fieldErrors.medioPago)}
              >
                <option value="">Sin especificar</option>
                {MEDIOS_PAGO.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <Field
            label="Canal de llegada (opcional)"
            error={fieldErrors.canalLlegada}
          >
            <input
              type="text"
              value={form.canalLlegada}
              onChange={(e) => updateField("canalLlegada", e.target.value)}
              placeholder="Ej: Veterinaria, Instagram, Recomendación, Web..."
              className={inputCls(fieldErrors.canalLlegada)}
            />
          </Field>

          <div className="space-y-2.5 rounded-xl border border-border-warm bg-background/60 p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-ink">
                  Adicionales (opcional)
                </p>
                <p className="text-xs text-muted">
                  Selecciona los adicionales incluidos y su valor.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      setAdicError("");
                      setShowAdicModal(true);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-gold-dark bg-surface border border-border-warm hover:bg-surface-muted px-2.5 py-1 rounded-lg transition cursor-pointer"
                  >
                    <Settings2 className="w-3.5 h-3.5" />
                    Gestionar
                  </button>
                )}
                {form.adicionales.length > 0 && (
                  <span className="text-xs font-bold text-gold-dark bg-gold-soft border border-[#e3cd96] px-2.5 py-1 rounded-lg tabular-nums">
                    Total:{" "}
                    {formatCLP(
                      form.adicionales.reduce(
                        (sum, item) =>
                          sum +
                          Number(
                            String(item.valor || "").replace(/[^\d]/g, "") || 0
                          ),
                        0
                      )
                    )}
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-2">
              {tiposAdicional
                .filter(
                  (opt) =>
                    opt.activo ||
                    form.adicionales.some((a) => a.tipo === opt.clave)
                )
                .map((opt) => {
                  const selected = form.adicionales.find(
                    (a) => a.tipo === opt.clave
                  );
                  return (
                    <div
                      key={opt.clave}
                      className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 transition ${
                        selected
                          ? "bg-surface border-gold"
                          : "bg-surface/60 border-border-warm"
                      }`}
                    >
                      <input
                        id={`adicional-${opt.clave}`}
                        type="checkbox"
                        checked={Boolean(selected)}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setForm((prev) => ({
                            ...prev,
                            adicionales: checked
                              ? [
                                  ...prev.adicionales,
                                  { tipo: opt.clave, valor: "" },
                                ]
                              : prev.adicionales.filter(
                                  (a) => a.tipo !== opt.clave
                                ),
                          }));
                        }}
                        className="w-4 h-4 accent-[#c9932b] cursor-pointer shrink-0"
                      />
                      <label
                        htmlFor={`adicional-${opt.clave}`}
                        className="text-sm font-medium text-ink cursor-pointer flex-1"
                      >
                        {opt.nombre}
                      </label>
                      {selected && (
                        <div className="relative w-32 shrink-0">
                          <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-muted">
                            $
                          </span>
                          <input
                            type="number"
                            min={0}
                            inputMode="numeric"
                            placeholder="Valor"
                            value={selected.valor}
                            onChange={(e) => {
                              const val = e.target.value;
                              setForm((prev) => ({
                                ...prev,
                                adicionales: prev.adicionales.map((a) =>
                                  a.tipo === opt.clave
                                    ? { ...a, valor: val }
                                    : a
                                ),
                              }));
                            }}
                            className="w-full rounded-lg border border-border-warm bg-background pl-6 pr-2 py-1.5 text-sm font-medium text-ink tabular-nums outline-none focus:border-gold"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>

          {showAdicModal && (
            <div
              role="dialog"
              aria-modal="true"
              className="fixed inset-0 z-50 bg-ink/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
            >
              <div className="bg-surface w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border border-border-warm shadow-xl max-h-[85vh] flex flex-col">
                <div className="px-5 py-4 border-b border-border-warm flex items-center justify-between">
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-ink">
                      Gestionar adicionales
                    </h3>
                    <p className="text-xs text-muted">
                      Agrega o desactiva opciones para las actas.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAdicModal(false)}
                    className="p-1.5 rounded-lg text-muted hover:bg-surface-muted cursor-pointer"
                    aria-label="Cerrar"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-4 overflow-y-auto">
                  {adicError && (
                    <p className="text-xs text-[#9e4f4f] bg-[#fbf1f1] border border-[#e3b5b5] rounded-xl px-3 py-2">
                      {adicError}
                    </p>
                  )}

                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Ej: Huella en arcilla, Foto marco..."
                      value={newAdicName}
                      onChange={(e) => setNewAdicName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleCreateAdicional();
                        }
                      }}
                      className="flex-1 rounded-xl border border-border-warm bg-background px-3 py-2 text-sm outline-none focus:border-gold"
                    />
                    <button
                      type="button"
                      disabled={adicSaving}
                      onClick={handleCreateAdicional}
                      className="px-4 py-2 rounded-xl bg-ink text-white text-xs font-semibold hover:bg-[#3c332b] disabled:opacity-60 cursor-pointer shrink-0"
                    >
                      {adicSaving ? "..." : "Agregar"}
                    </button>
                  </div>

                  <div className="space-y-2">
                    {tiposAdicional.map((tipo) => (
                      <div
                        key={tipo.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border border-border-warm px-3 py-2 ${
                          tipo.activo
                            ? "bg-surface"
                            : "bg-surface-muted/60 opacity-70"
                        }`}
                      >
                        {editingAdicId === tipo.id ? (
                          <>
                            <input
                              type="text"
                              value={editingAdicName}
                              onChange={(e) =>
                                setEditingAdicName(e.target.value)
                              }
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  handleSaveEditAdicional(tipo.id);
                                }
                              }}
                              className="flex-1 min-w-0 rounded-lg border border-gold bg-background px-2.5 py-1 text-sm outline-none"
                              autoFocus
                            />
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                disabled={adicSaving}
                                onClick={() => handleSaveEditAdicional(tipo.id)}
                                className="p-1.5 rounded-lg text-[#3d6b52] hover:bg-[#edf4f0] cursor-pointer"
                                title="Guardar"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingAdicId(null);
                                  setEditingAdicName("");
                                }}
                                className="p-1.5 rounded-lg text-muted hover:bg-surface-muted cursor-pointer"
                                title="Cancelar"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          </>
                        ) : (
                          <>
                            <span className="text-sm font-medium text-ink truncate">
                              {tipo.nombre}
                            </span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleToggleAdicional(tipo)}
                                className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-surface-muted cursor-pointer"
                                title={tipo.activo ? "Desactivar" : "Activar"}
                              >
                                {tipo.activo ? (
                                  <Eye className="w-4 h-4" />
                                ) : (
                                  <EyeOff className="w-4 h-4" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingAdicId(tipo.id);
                                  setEditingAdicName(tipo.nombre);
                                }}
                                className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-surface-muted cursor-pointer"
                                title="Editar"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteAdicional(tipo)}
                                className="p-1.5 rounded-lg text-muted hover:text-[#9e4f4f] hover:bg-[#fbf1f1] cursor-pointer"
                                title="Eliminar"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          <Field
            label="Observaciones adicionales"
            error={fieldErrors.observaciones}
          >
            <textarea
              rows={3}
              value={form.observaciones}
              onChange={(e) => updateField("observaciones", e.target.value)}
              placeholder="Ej: urna solicitada, recuerdos, indicaciones de entrega..."
              className={`${inputCls(fieldErrors.observaciones)} resize-y`}
            />
          </Field>
        </div>
      </SectionCard>

      {/* 4. Firmas digitales */}
      <SectionCard icon={FileSignature} title="Firmas Digitales">
        <div className="space-y-5">
          <SignaturePad
            label="Firma Cliente / Tutor"
            subtitle={form.clienteNombre || "Solicita firma en la pantalla"}
            value={form.firmaCliente}
            onChange={(dataUrl) => updateField("firmaCliente", dataUrl)}
          />

          <div className="border-t border-border-warm pt-4 space-y-3">
            <SignaturePad
              label="Firma Receptor PetMemories"
              subtitle={`Registrada por: ${form.receptorNombre || user?.nombre || ""}`}
              value={form.firmaReceptor}
              savedSignature={user?.firmaPredeterminada || null}
              onChange={(dataUrl) => updateField("firmaReceptor", dataUrl)}
            />
            <Field label="Nombre Receptor PetMemories">
              <input
                type="text"
                value={form.receptorNombre}
                readOnly
                disabled
                placeholder="Nombre de quien recibe"
                className="w-full rounded-xl border border-border-warm bg-surface-muted px-3.5 py-2.5 text-sm text-muted cursor-not-allowed"
              />
              <p className="text-[11px] text-muted mt-1">
                {isEdit
                  ? "Asignado automáticamente al usuario que creó el acta."
                  : "Se asigna automáticamente desde tu cuenta."}
              </p>
            </Field>
          </div>
        </div>
      </SectionCard>

      {/* Acciones */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-1 pb-4">
        <Link
          href={isEdit ? `/actas/${initialActa.id}` : "/actas"}
          className="inline-flex items-center justify-center px-5 py-3 rounded-xl border border-border-warm bg-surface text-sm font-medium text-ink hover:bg-surface-muted transition"
        >
          Cancelar
        </Link>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-ink text-white text-sm font-semibold shadow-sm hover:bg-[#3c332b] disabled:opacity-60 transition cursor-pointer"
        >
          {submitting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Guardando...
            </>
          ) : (
            <>
              <Save className="w-4 h-4 text-[#f1cb77]" />
              {isEdit ? "Guardar cambios" : "Guardar Acta"}
            </>
          )}
        </button>
      </div>
    </form>
  );
}

function SectionCard({ icon: Icon, title, children }) {
  return (
    <section className="bg-surface border border-border-warm rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex items-center gap-2.5 pb-2 border-b border-border-warm/70">
        <div className="w-7 h-7 rounded-lg bg-gold-soft border border-[#e6cf98] flex items-center justify-center text-gold-dark shrink-0">
          <Icon className="w-4 h-4" />
        </div>
        <h2 className="font-semibold text-base text-ink">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Field({ label, error, hint, children }) {
  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-ink">{label}</label>
      {children}
      {hint && !error && <p className="text-[11px] text-muted">{hint}</p>}
      {error && <p className="text-xs text-[#9e4f4f]">{error}</p>}
    </div>
  );
}

function inputCls(hasError) {
  return `w-full rounded-xl border px-3.5 py-2.5 text-base sm:text-sm text-ink bg-[#fffdf9] placeholder:text-muted/60 focus:outline-none focus:ring-2 transition ${
    hasError
      ? "border-[#cf8787] focus:ring-[#cf8787]/30"
      : "border-border-warm focus:border-gold focus:ring-gold/30"
  }`;
}
