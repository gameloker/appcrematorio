"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  Share,
  PlusSquare,
  X,
  Compass,
  Download,
  Copy,
  Check,
} from "lucide-react";
import PetMemoriesLogo from "@/components/PetMemoriesLogo";

const DISMISS_KEY = "pm_ios_install_dismissed_at";
const DISMISS_DURATION_MS = 1000 * 60 * 60 * 24 * 14; // 14 días

function isDismissedRecently() {
  try {
    const dismissedAt = Number(window.localStorage.getItem(DISMISS_KEY) || 0);
    return Boolean(dismissedAt && Date.now() - dismissedAt < DISMISS_DURATION_MS);
  } catch {
    // localStorage no disponible (modo privado estricto)
    return false;
  }
}

function isStandaloneMode() {
  return (
    window.navigator.standalone === true ||
    window.matchMedia?.("(display-mode: standalone)").matches === true
  );
}

function getIosInstallState() {
  if (typeof window === "undefined") return "hidden";
  if (isDismissedRecently()) return "hidden";

  const ua = window.navigator.userAgent || "";
  const isIos =
    /iPhone|iPad|iPod/i.test(ua) ||
    (window.navigator.platform === "MacIntel" &&
      window.navigator.maxTouchPoints > 1);

  if (!isIos) return "hidden";
  if (isStandaloneMode()) return "hidden";

  // Detecta Chrome, Firefox, Edge o navegadores integrados en iOS (WhatsApp, IG, etc.)
  const isOtherBrowser = /CriOS|FxiOS|EdgiOS|OPiOS|FBAN|FBAV|Instagram|WhatsApp/i.test(
    ua
  );

  return isOtherBrowser ? "open-safari" : "safari";
}

function getCanNativeShare() {
  return (
    typeof window !== "undefined" &&
    typeof window.navigator?.share === "function"
  );
}

function subscribeNoop() {
  return () => {};
}

async function copyTextWithFallback(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Continuar con fallback para webviews restringidos
    }
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export default function IosInstallBanner({ offsetBottom = "bottom-20" }) {
  const iosState = useSyncExternalStore(
    subscribeNoop,
    getIosInstallState,
    () => "hidden"
  );
  const canShare = useSyncExternalStore(
    subscribeNoop,
    getCanNativeShare,
    () => false
  );

  const [dismissed, setDismissed] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [installing, setInstalling] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareHintShown, setShareHintShown] = useState(false);
  const copyTimerRef = useRef(null);

  useEffect(() => {
    function handleBeforeInstallPrompt(event) {
      if (isDismissedRecently() || isStandaloneMode()) return;
      event.preventDefault();
      setDeferredPrompt(event);
    }

    function handleAppInstalled() {
      setDeferredPrompt(null);
      setInstalled(true);
    }

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const mode = deferredPrompt ? "installable" : iosState;

  if (installed || dismissed || mode === "hidden") return null;

  function handleDismiss() {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {
      // ignorar si storage está bloqueado
    }
    setDeferredPrompt(null);
    setDismissed(true);
  }

  async function handleInstallClick() {
    if (!deferredPrompt || installing) return;
    setInstalling(true);
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice?.outcome === "accepted") {
        setInstalled(true);
      }
    } catch {
      // El navegador canceló o no permitió mostrar el prompt
    } finally {
      setDeferredPrompt(null);
      setInstalling(false);
    }
  }

  async function handleOpenShare() {
    if (!canShare) return;
    const appUrl = `${window.location.origin}/`;
    try {
      await navigator.share({
        title: "PetMemories",
        text: "Instala PetMemories en tu pantalla de inicio",
        url: appUrl,
      });
    } catch (err) {
      if (err?.name !== "AbortError") {
        setShareHintShown(true);
      }
      return;
    }
    setShareHintShown(true);
  }

  async function handleCopyLink() {
    const appUrl = `${window.location.origin}/`;
    const ok = await copyTextWithFallback(appUrl);
    if (!ok) return;

    setCopied(true);
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setCopied(false);
    }, 2500);
  }

  const visibilityClass =
    mode === "installable"
      ? `inset-x-3 ${offsetBottom} md:left-auto md:right-4 md:bottom-4 md:w-[360px]`
      : `md:hidden inset-x-3 ${offsetBottom}`;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`no-print fixed z-40 max-w-md mx-auto md:mx-0 ${visibilityClass}`}
    >
      <div className="bg-surface/98 backdrop-blur border border-[#e3cd96] rounded-2xl shadow-lg px-3.5 py-3 flex items-start gap-3">
        <PetMemoriesLogo size={38} className="shrink-0 mt-0.5" />

        <div className="min-w-0 flex-1 space-y-2">
          <div className="space-y-1">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-semibold text-ink leading-snug">
                {mode === "installable"
                  ? "Instala PetMemories como app"
                  : "Instala PetMemories en tu iPhone"}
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

            {mode === "installable" ? (
              <p className="text-[11px] text-muted leading-relaxed">
                Agrégala a tu pantalla de inicio para abrirla en un toque y a
                pantalla completa.
              </p>
            ) : mode === "safari" ? (
              <p className="text-[11px] text-muted leading-relaxed">
                Toca{" "}
                <span className="inline-flex items-center gap-0.5 font-semibold text-ink whitespace-nowrap">
                  <Share className="w-3 h-3 text-gold-dark inline" /> Compartir
                </span>{" "}
                abajo y luego{" "}
                <span className="inline-flex items-center gap-0.5 font-semibold text-ink whitespace-nowrap">
                  <PlusSquare className="w-3 h-3 text-gold-dark inline" />{" "}
                  Agregar a inicio
                </span>{" "}
                para abrirla como app.
              </p>
            ) : (
              <p className="text-[11px] text-muted leading-relaxed">
                Abre este enlace en{" "}
                <span className="inline-flex items-center gap-0.5 font-semibold text-ink whitespace-nowrap">
                  <Compass className="w-3 h-3 text-gold-dark inline" /> Safari
                </span>{" "}
                y elige <strong>Agregar a inicio</strong> para instalarla como
                app.
              </p>
            )}
          </div>

          {mode === "installable" && (
            <button
              type="button"
              onClick={handleInstallClick}
              disabled={installing}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-ink text-surface hover:bg-ink/90 disabled:opacity-60 px-3 py-1.5 text-[11px] font-semibold transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              {installing ? "Abriendo..." : "Instalar ahora"}
            </button>
          )}

          {mode === "safari" && canShare && (
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={handleOpenShare}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gold-soft border border-[#e3cd96] text-ink hover:bg-[#f7eccd] px-3 py-1.5 text-[11px] font-semibold transition cursor-pointer"
              >
                <Share className="w-3.5 h-3.5 text-gold-dark" />
                Abrir Compartir
              </button>
              {shareHintShown && (
                <p className="text-[10.5px] text-muted leading-snug">
                  Si no ves <strong>Agregar a inicio</strong> ahí, usa el ícono
                  Compartir de la barra de Safari.
                </p>
              )}
            </div>
          )}

          {mode === "open-safari" && (
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gold-soft border border-[#e3cd96] text-ink hover:bg-[#f7eccd] px-3 py-1.5 text-[11px] font-semibold transition cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                  ¡Enlace copiado!
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-gold-dark" />
                  Copiar enlace para Safari
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
