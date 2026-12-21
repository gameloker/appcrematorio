"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Printer,
  Pencil,
  MessageCircle,
  Ban,
  RotateCcw,
  Phone,
  Globe,
  Loader2,
  Check,
  FileText,
  Share2,
  Download,
} from "lucide-react";
import PetMemoriesLogo from "@/components/PetMemoriesLogo";
import { BRAND } from "@/lib/constants";
import {
  buildWhatsAppLink,
  formatCLP,
  formatDateCL,
  formatFolio,
  formatWeight,
} from "@/lib/formatters";

export default function ActaPrintView({ initialActa, canEdit }) {
  const router = useRouter();
  const [acta, setActa] = useState(initialActa);
  const [toggling, setToggling] = useState(false);
  const [sharingPdf, setSharingPdf] = useState(false);
  const [pdfNotice, setPdfNotice] = useState("");
  const [pdfPreviewOpen, setPdfPreviewOpen] = useState(false);
  const pdfFileRef = useRef(null);

  const folioStr = formatFolio(acta.folio);
  const pdfUrl = `/api/actas/${acta.id}/pdf`;
  const pdfDownloadUrl = `${pdfUrl}?download=1`;
  const pdfFilename = `Acta-PetMemories-${folioStr}.pdf`;
  const whatsappUrl = buildWhatsAppLink(acta);
  const isAnulada = acta.estado === "ANULADA";

  // Precargar el PDF para que en iOS Safari navigator.share() se invoque sin await
  // (evitando que el navegador bloquee la hoja de compartir por expiración del gesto).
  useEffect(() => {
    const controller = new AbortController();
    pdfFileRef.current = null;

    async function prefetchPdf() {
      try {
        const res = await fetch(pdfUrl, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!res.ok) return;
        const blob = await res.blob();
        if (controller.signal.aborted) return;
        pdfFileRef.current = new File([blob], pdfFilename, {
          type: "application/pdf",
        });
      } catch {
        // Si falla la precarga, se reintentará al tocar "Enviar PDF"
      }
    }

    prefetchPdf();
    return () => controller.abort();
  }, [pdfUrl, pdfFilename, acta.estado, acta.updatedAt]);

  // Bloquear scroll de fondo y permitir cerrar la vista previa con Escape
  useEffect(() => {
    if (!pdfPreviewOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setPdfPreviewOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [pdfPreviewOpen]);

  function triggerDownload() {
    const link = document.createElement("a");
    link.href = pdfDownloadUrl;
    link.download = pdfFilename;
    link.rel = "noopener";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  function handleShareFileSync(file) {
    if (!navigator.canShare?.({ files: [file] })) {
      triggerDownload();
      return;
    }

    navigator
      .share({
        files: [file],
        title: `Acta PetMemories N°${folioStr}`,
        text: `Acta de Recepción Mascota N°${folioStr} — ${acta.mascotaNombre}`,
      })
      .catch((err) => {
        if (err?.name === "AbortError") return;
        setPdfNotice(
          "No se pudo abrir el menú de compartir. Toca \"Ver PDF\" para abrirlo o enviarlo por WhatsApp."
        );
      });
  }

  async function handleSendPdf() {
    setPdfNotice("");

    // Ruta síncrona (clave en iOS Safari / PWA)
    if (pdfFileRef.current) {
      handleShareFileSync(pdfFileRef.current);
      return;
    }

    setSharingPdf(true);
    try {
      const res = await fetch(pdfUrl, { cache: "no-store" });
      if (!res.ok) {
        throw new Error("No se pudo generar el PDF.");
      }
      const blob = await res.blob();
      const file = new File([blob], pdfFilename, { type: "application/pdf" });
      pdfFileRef.current = file;

      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: `Acta PetMemories N°${folioStr}`,
            text: `Acta de Recepción Mascota N°${folioStr} — ${acta.mascotaNombre}`,
          });
        } catch (err) {
          if (err?.name === "AbortError") return;
          setPdfNotice(
            "PDF listo. Toca \"Enviar PDF\" de nuevo o abre \"Ver PDF\" para compartirlo por WhatsApp."
          );
        }
      } else {
        triggerDownload();
      }
    } catch {
      setPdfNotice(
        "No se pudo preparar el PDF. Intenta abrirlo directamente con \"Ver PDF\"."
      );
    } finally {
      setSharingPdf(false);
    }
  }

  async function handleToggleEstado() {
    const nextEstado = isAnulada ? "ACTIVA" : "ANULADA";
    const confirmed = window.confirm(
      isAnulada
        ? `¿Deseas reactivar el Acta N°${folioStr}?`
        : `¿Seguro que deseas anular el Acta N°${folioStr}? Seguirá en el historial pero no contará en las estadísticas.`
    );
    if (!confirmed) return;

    setToggling(true);
    try {
      const res = await fetch(`/api/actas/${acta.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggleEstado", estado: nextEstado }),
      });
      const json = await res.json();
      if (res.ok && json.acta) {
        pdfFileRef.current = null;
        setPdfNotice("");
        setActa(json.acta);
        router.refresh();
      } else {
        alert(json.error || "No se pudo cambiar el estado del acta.");
      }
    } finally {
      setToggling(false);
    }
  }

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      {/* Barra de acciones (oculta al imprimir) */}
      <div className="no-print space-y-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/actas"
              className="w-9 h-9 rounded-xl bg-surface border border-border-warm flex items-center justify-center text-ink hover:bg-surface-muted"
              aria-label="Volver al listado"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-xl font-semibold text-ink tabular-nums">
                  Acta N°{folioStr}
                </h1>
                <span
                  className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                    isAnulada
                      ? "bg-[#fbf1f1] text-[#9e4f4f] border border-[#e3b5b5]"
                      : "bg-[#edf4f0] text-[#3d6b52] border border-[#c8dfd1]"
                  }`}
                >
                  {isAnulada ? "Anulada" : "Activa"}
                </span>
              </div>
              <p className="text-xs text-muted">
                Creada por {acta.creadoPor?.nombre || acta.receptorNombre}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={sharingPdf}
              onClick={handleSendPdf}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-[#3c332b] transition cursor-pointer disabled:opacity-60"
            >
              {sharingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#f1cb77]" />
              ) : (
                <Share2 className="w-4 h-4 text-[#f1cb77]" />
              )}
              {sharingPdf ? "Generando..." : "Enviar PDF"}
            </button>

            <button
              type="button"
              onClick={() => {
                setPdfNotice("");
                setPdfPreviewOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gold-soft border border-[#e3cd96] text-ink text-sm font-semibold hover:bg-[#f6ead0] transition cursor-pointer"
            >
              <FileText className="w-4 h-4 text-gold-dark" />
              Ver PDF
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface border border-border-warm text-sm font-medium text-ink hover:bg-surface-muted transition cursor-pointer"
            >
              <Printer className="w-4 h-4 text-muted" />
              Imprimir
            </button>

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#edf4f0] border border-[#c1dacb] text-[#2f5d43] text-sm font-medium hover:bg-[#e1efe7] transition"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp
              </a>
            )}

            {canEdit && (
              <>
                <Link
                  href={`/actas/${acta.id}/editar`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface border border-border-warm text-sm font-medium text-ink hover:bg-surface-muted transition"
                >
                  <Pencil className="w-4 h-4 text-muted" />
                  Editar
                </Link>
                <button
                  type="button"
                  disabled={toggling}
                  onClick={handleToggleEstado}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-sm font-medium transition cursor-pointer disabled:opacity-60 ${
                    isAnulada
                      ? "bg-[#edf4f0] border-[#c1dacb] text-[#2f5d43] hover:bg-[#e1efe7]"
                      : "bg-[#fbf1f1] border-[#e3b5b5] text-[#9e4f4f] hover:bg-[#f6e3e3]"
                  }`}
                >
                  {toggling ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : isAnulada ? (
                    <RotateCcw className="w-4 h-4" />
                  ) : (
                    <Ban className="w-4 h-4" />
                  )}
                  {isAnulada ? "Reactivar" : "Anular"}
                </button>
              </>
            )}
          </div>
        </div>

        {pdfNotice && (
          <p
            role="status"
            className="text-xs text-ink bg-gold-soft border border-[#e3cd96] rounded-xl px-3 py-2"
          >
            {pdfNotice}
          </p>
        )}
      </div>

      {/* Hoja fiel al Acta física de PetMemories */}
      <article className="print-sheet relative bg-white border-2 border-ink/85 rounded-2xl shadow-sm p-5 sm:p-8 text-ink space-y-4 overflow-hidden">
        {isAnulada && (
          <div className="pointer-events-none select-none absolute inset-0 flex items-center justify-center opacity-15 rotate-[-24deg]">
            <span className="text-7xl font-black tracking-widest border-8 border-[#9e4f4f] text-[#9e4f4f] px-6 py-2 rounded-xl">
              ANULADA
            </span>
          </div>
        )}

        {/* Encabezado */}
        <header className="text-center space-y-2 border-b-2 border-ink pb-3">
          <h2 className="text-lg sm:text-xl font-bold tracking-wide uppercase">
            {BRAND.documentTitle}
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-10 text-sm pt-1">
            <div className="flex items-center gap-2">
              <span className="font-semibold">Fecha:</span>
              <span className="border-b border-ink px-3 pb-0.5 min-w-[115px] font-medium tabular-nums">
                {formatDateCL(acta.fecha)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-semibold">Hora:</span>
              <span className="border-b border-ink px-3 pb-0.5 min-w-[85px] font-medium tabular-nums">
                {acta.hora}
              </span>
            </div>
          </div>
        </header>

        {/* Bloque Cliente / Tutor */}
        <section className="space-y-2.5 text-sm">
          <LineRow label="Cliente/Tutor" value={acta.clienteNombre} />
          <LineRow label="Dirección" value={acta.clienteDireccion} />
          <LineRow label="Teléfono" value={acta.clienteTelefono} />
          <LineRow label="Correo@" value={acta.clienteCorreo} />

          <div className="flex flex-wrap items-center gap-3 pt-1.5">
            <span className="font-semibold mr-1">Retiro en veterinaria</span>
            <CheckBox label="Sí" checked={acta.retiroEnVeterinaria} />
            <span className="flex-1 min-w-[140px] border-b border-ink px-2 pb-0.5 font-medium uppercase text-xs sm:text-sm">
              {acta.retiroEnVeterinaria ? acta.veterinariaNombre || "" : ""}
            </span>
            <CheckBox label="No" checked={!acta.retiroEnVeterinaria} />
          </div>
        </section>

        {/* Bloque Mascota */}
        <section className="border-2 border-ink rounded-lg p-3.5 sm:p-4 space-y-3 text-sm">
          <LineRow
            label="Nombre mascota"
            value={acta.mascotaNombre}
            bold
          />

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center pt-1">
            <span className="font-semibold sm:col-span-2">Especie:</span>
            <div className="sm:col-span-5 flex items-center gap-4">
              <CheckBox label="Canino" checked={acta.especie === "CANINO"} />
              <CheckBox label="Felino" checked={acta.especie === "FELINO"} />
            </div>
            <div className="sm:col-span-5 flex items-center gap-2">
              <span className="font-medium shrink-0">Otro</span>
              <span className="flex-1 border border-ink px-2 py-0.5 min-h-[26px] text-xs flex items-center">
                {acta.especie === "OTRO" ? acta.especieOtro : ""}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
            <span className="font-semibold sm:col-span-2">Género:</span>
            <div className="sm:col-span-5 flex items-center gap-4">
              <CheckBox label="Macho" checked={acta.genero === "MACHO"} />
              <CheckBox label="Hembra" checked={acta.genero === "HEMBRA"} />
            </div>
            <div className="sm:col-span-5 flex items-center gap-2">
              <span className="font-medium shrink-0">Raza</span>
              <span className="flex-1 border border-ink px-2 py-0.5 min-h-[26px] text-xs flex items-center">
                {acta.raza}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-1">
            <div className="sm:col-span-7 space-y-2">
              <BoxRow
                label="Fecha nacimiento:"
                value={formatDateCL(acta.fechaNacimiento)}
              />
              <BoxRow
                label="Fecha fallecimiento:"
                value={formatDateCL(acta.fechaFallecimiento)}
              />
              <BoxRow label="Edad:" value={acta.edadTexto} />
            </div>

            <div className="sm:col-span-5 flex flex-col justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="font-semibold shrink-0">Peso</span>
                <span className="border border-ink px-2.5 py-1 min-w-[72px] text-center font-medium tabular-nums">
                  {acta.pesoKg !== null ? formatWeight(acta.pesoKg).replace(" kg", "") : ""}
                </span>
                <span className="font-semibold">Kgs.</span>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <span className="font-semibold shrink-0">Valor Servicio:</span>
                <span className="flex-1 border-2 border-ink px-2.5 py-1 font-bold text-center tabular-nums text-base">
                  {formatCLP(acta.valorServicio)}.-
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Nota importante */}
        <div className="border border-ink rounded-md px-3 py-2 text-center text-xs sm:text-[13px] leading-snug bg-[#faf8f4] print:bg-white">
          <strong>Importante:</strong>{" "}
          {BRAND.disclaimer.replace(/^Importante:\s*/i, "")}
        </div>

        {/* Observaciones */}
        <section className="space-y-1.5 text-sm">
          <p className="font-semibold uppercase text-xs tracking-wide">
            Observaciones adicionales:
          </p>
          <div className="min-h-[54px] border-b border-ink/70 pb-2 whitespace-pre-wrap text-sm leading-relaxed">
            {acta.observaciones || " "}
          </div>
        </section>

        {/* Firmas */}
        <section className="grid grid-cols-2 gap-6 sm:gap-12 pt-5 pb-2">
          <div className="flex flex-col items-center">
            <div className="w-full h-24 sm:h-28 flex items-end justify-center pb-1">
              {acta.firmaCliente ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={acta.firmaCliente}
                  alt="Firma Cliente/Tutor"
                  className="max-h-24 sm:max-h-28 object-contain"
                />
              ) : (
                <span className="text-[11px] text-muted italic">Sin firma</span>
              )}
            </div>
            <div className="w-full border-t border-ink pt-1.5 text-center">
              <p className="text-xs font-semibold">Firma Cliente/Tutor</p>
              <p className="text-[11px] text-muted truncate">
                {acta.clienteNombre}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-center">
            <div className="w-full h-24 sm:h-28 flex items-end justify-center pb-1">
              {acta.firmaReceptor ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={acta.firmaReceptor}
                  alt="Firma Receptor PetMemories"
                  className="max-h-24 sm:max-h-28 object-contain"
                />
              ) : (
                <span className="text-[11px] text-muted italic">Sin firma</span>
              )}
            </div>
            <div className="w-full border-t border-ink pt-1.5 text-center">
              <p className="text-xs font-semibold">
                Firma Receptor PetMemories
              </p>
              <p className="text-[11px] text-muted truncate">
                Nombre: {acta.receptorNombre}
              </p>
            </div>
          </div>
        </section>

        {/* Footer de marca + N° correlativo */}
        <footer className="pt-3 border-t border-border-warm flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-col items-center sm:items-start gap-2 w-full sm:w-auto">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 text-xs font-medium text-ink">
              {BRAND.phones.map((phone) => (
                <span key={phone} className="inline-flex items-center gap-1 tabular-nums">
                  <Phone className="w-3 h-3 text-gold-dark" />
                  {phone}
                </span>
              ))}
            </div>
            <div className="inline-flex items-center gap-1 text-xs text-muted">
              <Globe className="w-3 h-3 text-gold-dark" />
              {BRAND.website}
            </div>
          </div>

          <div className="flex items-center gap-5">
            <PetMemoriesLogo size={68} />
            <div className="text-right">
              <p className="text-[11px] uppercase tracking-wider text-muted font-semibold">
                Acta N°
              </p>
              <p className="text-2xl sm:text-3xl font-bold font-mono tracking-tight tabular-nums text-ink">
                {formatFolio(acta.folio)}
              </p>
            </div>
          </div>
        </footer>
      </article>

      {/* Visor PDF dentro de la app (evita quedar atrapado en PWA instalada en iPhone) */}
      {pdfPreviewOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Vista previa PDF Acta N°${folioStr}`}
          className="no-print fixed inset-0 z-[100] bg-ink flex flex-col"
        >
          <div className="bg-surface border-b border-border-warm px-3 pb-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setPdfPreviewOpen(false)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-surface-muted border border-border-warm text-ink text-sm font-semibold hover:bg-[#ece4d7] transition cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              Volver
            </button>

            <p className="text-xs font-semibold text-ink truncate tabular-nums">
              Acta N°{folioStr}
            </p>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                disabled={sharingPdf}
                onClick={handleSendPdf}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-ink text-white text-xs font-semibold hover:bg-[#3c332b] transition cursor-pointer disabled:opacity-60"
              >
                {sharingPdf ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#f1cb77]" />
                ) : (
                  <Share2 className="w-3.5 h-3.5 text-[#f1cb77]" />
                )}
                Enviar
              </button>
              <a
                href={pdfDownloadUrl}
                download={pdfFilename}
                aria-label="Descargar PDF"
                title="Descargar PDF"
                className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gold-soft border border-[#e3cd96] text-ink hover:bg-[#f6ead0] transition"
              >
                <Download className="w-4 h-4 text-gold-dark" />
              </a>
            </div>
          </div>

          {pdfNotice && (
            <p
              role="status"
              className="text-xs text-ink bg-gold-soft border-b border-[#e3cd96] px-3 py-2 shrink-0"
            >
              {pdfNotice}
            </p>
          )}

          <div className="flex-1 min-h-0 bg-[#e9e4da] relative">
            <iframe
              src={pdfUrl}
              title={`PDF Acta PetMemories N°${folioStr}`}
              className="w-full h-full border-0 bg-white block"
            />
          </div>

          <div className="bg-surface border-t border-border-warm px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-center justify-between gap-2 shrink-0 text-[11px] text-muted">
            <span>Si no ves la vista previa aquí:</span>
            <a
              href={pdfDownloadUrl}
              download={pdfFilename}
              className="font-semibold text-gold-dark hover:underline whitespace-nowrap"
            >
              Descargar PDF
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

function LineRow({ label, value, bold = false }) {
  return (
    <div className="flex items-baseline gap-2">
      <span className="font-semibold shrink-0">{label}:</span>
      <span
        className={`flex-1 border-b border-ink px-2 pb-0.5 min-h-[22px] ${
          bold ? "font-bold text-base" : "font-medium"
        }`}
      >
        {value || ""}
      </span>
    </div>
  );
}

function BoxRow({ label, value }) {
  return (
    <div className="flex items-center gap-2">
      <span className="font-semibold w-[132px] shrink-0 text-xs sm:text-sm">
        {label}
      </span>
      <span className="flex-1 border border-ink px-2.5 py-0.5 min-h-[26px] font-medium tabular-nums text-xs sm:text-sm flex items-center">
        {value || ""}
      </span>
    </div>
  );
}

function CheckBox({ label, checked }) {
  return (
    <span className="inline-flex items-center gap-1.5 font-medium text-xs sm:text-sm">
      <span>{label}</span>
      <span className="w-5 h-5 border border-ink inline-flex items-center justify-center bg-white">
        {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
      </span>
    </span>
  );
}
