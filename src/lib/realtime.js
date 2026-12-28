"use client";

import { useEffect, useRef } from "react";

const CHANNEL_NAME = "pm_realtime_sync";
const EVENT_NAME = "pm:data-changed";

/**
 * Notifica a todas las vistas y pestañas abiertas que ocurrió un CRUD
 * (actas, gastos, veterinarias, adicionales, etc.) para refrescar datos al instante.
 */
export function emitDataChange(scope = "all") {
  if (typeof window === "undefined") return;
  const payload = { scope, at: Date.now() };

  try {
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: payload }));
  } catch {
    // ignorar si el entorno no soporta CustomEvent
  }

  try {
    if (typeof BroadcastChannel !== "undefined") {
      const channel = new BroadcastChannel(CHANNEL_NAME);
      channel.postMessage(payload);
      channel.close();
    }
  } catch {
    // ignorar si BroadcastChannel no está disponible
  }
}

/**
 * Suscribe un componente cliente a cambios CRUD en la misma pestaña,
 * en otras pestañas del navegador y al volver a enfocar la app.
 */
export function useRealtimeSync(onChange, scopes = ["all"]) {
  const callbackRef = useRef(onChange);
  const scopesRef = useRef(scopes);

  useEffect(() => {
    callbackRef.current = onChange;
    scopesRef.current = scopes;
  }, [onChange, scopes]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const shouldHandle = (payload) => {
      const activeScopes = scopesRef.current;
      if (!activeScopes || activeScopes.includes("all")) return true;
      const incoming = payload?.scope || "all";
      return incoming === "all" || activeScopes.includes(incoming);
    };

    const handleLocalEvent = (event) => {
      if (shouldHandle(event.detail)) {
        callbackRef.current?.(event.detail);
      }
    };

    window.addEventListener(EVENT_NAME, handleLocalEvent);

    let channel = null;
    if (typeof BroadcastChannel !== "undefined") {
      try {
        channel = new BroadcastChannel(CHANNEL_NAME);
        channel.onmessage = (event) => {
          if (shouldHandle(event.data)) {
            callbackRef.current?.(event.data);
          }
        };
      } catch {
        channel = null;
      }
    }

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        callbackRef.current?.({ scope: "focus", at: Date.now() });
      }
    };

    const handleFocus = () => {
      callbackRef.current?.({ scope: "focus", at: Date.now() });
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", handleFocus);

    return () => {
      window.removeEventListener(EVENT_NAME, handleLocalEvent);
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", handleFocus);
      if (channel) channel.close();
    };
  }, []);
}
