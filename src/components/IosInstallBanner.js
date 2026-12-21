"use client";

import { useState, useSyncExternalStore } from "react";
import { Share, PlusSquare, X, Compass } from "lucide-react";
import PetMemoriesLogo from "@/components/PetMemoriesLogo";

const DISMISS_KEY = "pm_ios_install_dismissed_at";
const DISMISS_DURATION_MS = 1000 * 60 * 60 * 24 * 14; // 14 días

function getIosInstallState() {
  if (typeof window === "undefined") return "hidden";

  try {
    const dismissedAt = Number(window.localStorage.getItem(DISMISS_KEY) || 0);
    if (dismissedAt && Date.now() - dismissedAt < DISMISS_DURATION_MS) {
      return "hidden";
    }
  } catch {
    // localStorage no disponible (modo privado estricto)
  }

  const ua = window.navigator.userAgent || "";
  const isIos =
    /iPhone|iPad|iPod/i.test(ua) ||
    (window.navigator.platform === "MacIntel" &&
      window.navigator.maxTouchPoints > 1);

  if (!isIos) return "hidden";

  const isStandalone =
    window.navigator.standalone === true ||
    window.matchMedia?.("(display-mode: standalone)").matches === true;

  if (isStandalone) return "hidden";

  // Detecta Chrome, Firefox, Edge o navegadores integrados en iOS (WhatsApp, IG, etc.)
  const isOtherBrowser = /CriOS|FxiOS|EdgiOS|OPiOS|FBAN|FBAV|Instagram|WhatsApp/i.test(
    ua
  );

  return isOtherBrowser ? "open-safari" : "safari";
}

function subscribeNoop() {
  return () => {};
}

export default function IosInstallBanner({ offsetBottom = "bottom-20" }) {
  const detectedState = useSyncExternalStore(
    subscribeNoop,
    getIosInstallState,
    () => "hidden"
  );
  const [dismissed, setDismissed] = useState(false);

  if (detectedState === "hidden" || dismissed) return null;

  function handleDismiss() {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // ignorar si storage está bloqueado
    }
    setDismissed(true);
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={`no-print md:hidden fixed inset-x-3 ${offsetBottom} z-40 max-w-md mx-auto`}
    >
      <div className="bg-surface/98 backdrop-blur border border-[#e3cd96] rounded-2xl shadow-lg px-3.5 py-3 flex items-start gap-3">
        <PetMemoriesLogo size={38} className="shrink-0 mt-0.5" />

        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-semibold text-ink leading-snug">
              Instala PetMemories en tu iPhone
            </p>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Cerrar aviso"
              className="-mr-1 -mt-0.5 p-1 rounded-lg text-muted hover:text-ink hover:bg-surface-muted transition cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {detectedState === "safari" ? (
            <p className="text-[11px] text-muted leading-relaxed">
              Toca{" "}
              <span className="inline-flex items-center gap-0.5 font-semibold text-ink whitespace-nowrap">
                <Share className="w-3 h-3 text-gold-dark inline" /> Compartir
              </span>{" "}
              abajo y luego{" "}
              <span className="inline-flex items-center gap-0.5 font-semibold text-ink whitespace-nowrap">
                <PlusSquare className="w-3 h-3 text-gold-dark inline" /> Agregar a
                inicio
              </span>{" "}
              para abrirla como app.
            </p>
          ) : (
            <p className="text-[11px] text-muted leading-relaxed">
              Abre este enlace en{" "}
              <span className="inline-flex items-center gap-0.5 font-semibold text-ink whitespace-nowrap">
                <Compass className="w-3 h-3 text-gold-dark inline" /> Safari
              </span>{" "}
              y elige <strong>Agregar a inicio</strong> para instalarla como app.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
