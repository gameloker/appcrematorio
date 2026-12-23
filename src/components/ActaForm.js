"use client";

import { useState } from "react";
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
  getPrecioPorPeso,
} from "@/lib/constants";
import {
  calculateAgeText,
  formatCLP,
  formatFolio,
  getNowTimeCL,
  getTodayCL,
} from "@/lib/formatters";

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
                label="Nombre de la veterinaria / lugar"
                error={fieldErrors.veterinariaNombre}
              >
                <input
                  type="text"
                  list="veterinarias-list"
                  value={form.veterinariaNombre}
                  onChange={(e) =>
                    updateField("veterinariaNombre", e.target.value)
                  }
                  placeholder="Ej: REGIONAL, Clínica Huellas..."
                  className={inputCls(fieldErrors.veterinariaNombre)}
                />
                {veterinariasSugeridas.length > 0 && (
                  <datalist id="veterinarias-list">
                    {veterinariasSugeridas.map((vet) => (
                      <option key={vet} value={vet} />
                    ))}
                  </datalist>
                )}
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
