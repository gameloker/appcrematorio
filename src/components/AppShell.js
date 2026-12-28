"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  FileText,
  Plus,
  Stethoscope,
  Wallet,
  Users,
  UserCircle,
  LogOut,
} from "lucide-react";
import PetMemoriesLogo from "@/components/PetMemoriesLogo";
import IosInstallBanner from "@/components/IosInstallBanner";
import { getInitials } from "@/lib/formatters";
import { ROL_LABEL } from "@/lib/constants";

export default function AppShell({ user, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const isAdmin = user?.rol === "ADMIN";

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const navItems = [
    {
      href: "/",
      label: "Estadísticas",
      shortLabel: "Inicio",
      icon: BarChart3,
      active: pathname === "/",
    },
    {
      href: "/actas",
      label: "Actas",
      shortLabel: "Actas",
      icon: FileText,
      active: pathname === "/actas" || (pathname.startsWith("/actas/") && pathname !== "/actas/nueva"),
    },
    {
      href: "/veterinarias",
      label: "Veterinarias",
      shortLabel: "Vets",
      icon: Stethoscope,
      active: pathname.startsWith("/veterinarias"),
    },
    {
      href: "/gastos",
      label: "Gastos",
      shortLabel: "Gastos",
      icon: Wallet,
      active: pathname.startsWith("/gastos"),
    },
    ...(isAdmin
      ? [
          {
            href: "/usuarios",
            label: "Usuarios",
            shortLabel: "Usuarios",
            icon: Users,
            active: pathname.startsWith("/usuarios"),
          },
        ]
      : []),
    {
      href: "/perfil",
      label: "Mi Perfil",
      shortLabel: "Perfil",
      icon: UserCircle,
      active: pathname.startsWith("/perfil"),
    },
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row print:min-h-0 print:block">
      {/* Sidebar escritorio */}
      <aside className="no-print hidden md:flex md:flex-col md:w-64 md:fixed md:inset-y-0 bg-surface border-r border-border-warm z-30">
        <div className="flex items-center gap-3 px-5 py-5 border-b border-border-warm">
          <PetMemoriesLogo size={42} />
          <div className="min-w-0">
            <p className="font-serif font-semibold text-lg leading-tight text-ink truncate">
              PetMemories
            </p>
            <p className="text-xs text-muted truncate">Actas de Recepción</p>
          </div>
        </div>

        <div className="p-4">
          <Link
            href="/actas/nueva"
            className="flex items-center justify-center gap-2 w-full rounded-xl bg-ink text-white py-3 px-4 font-semibold text-sm shadow-sm hover:bg-[#3c332b] active:scale-[0.99] transition"
          >
            <Plus className="w-4 h-4 text-[#f1cb77]" strokeWidth={2.5} />
            Nueva Acta
          </Link>
        </div>

        <nav className="flex-1 px-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  item.active
                    ? "bg-gold-soft text-ink border border-[#e9d5a3]"
                    : "text-muted hover:bg-surface-muted hover:text-ink border border-transparent"
                }`}
              >
                <Icon
                  className={`w-4 h-4 ${item.active ? "text-gold-dark" : "text-muted"}`}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-border-warm space-y-3">
          <div className="flex items-center gap-3 px-1">
            <div className="w-9 h-9 rounded-full bg-gold-soft border border-[#e5cc8f] flex items-center justify-center text-xs font-bold text-gold-dark shrink-0">
              {getInitials(user?.nombre)}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink truncate">
                {user?.nombre || "Usuario"}
              </p>
              <p className="text-xs text-muted truncate">
                {ROL_LABEL[user?.rol] || "Receptor"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-xl text-xs font-medium text-muted hover:text-ink hover:bg-surface-muted border border-border-warm transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Top bar móvil */}
      <header className="no-print md:hidden sticky top-0 z-30 bg-surface/95 backdrop-blur border-b border-border-warm px-4 py-2.5 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <PetMemoriesLogo size={34} />
          <div>
            <p className="font-serif font-semibold text-base leading-none text-ink">
              PetMemories
            </p>
            <p className="text-[11px] text-muted mt-0.5 leading-none">
              {user?.nombre?.split(" ")[0] || "Panel"}
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <Link
            href="/perfil"
            className="w-8 h-8 rounded-full bg-gold-soft border border-[#e5cc8f] flex items-center justify-center text-[11px] font-bold text-gold-dark"
            aria-label="Mi perfil"
          >
            {getInitials(user?.nombre)}
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="p-2 rounded-lg text-muted hover:text-ink hover:bg-surface-muted"
            aria-label="Cerrar sesión"
            title="Cerrar sesión"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Accesos rápidos móvil (Gastos y Veterinarias) */}
      <div className="no-print md:hidden bg-surface/90 border-b border-border-warm px-3 py-1.5 flex items-center gap-2 overflow-x-auto">
        <Link
          href="/gastos"
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap border transition ${
            pathname.startsWith("/gastos")
              ? "bg-gold-soft text-ink border-[#e6cf98]"
              : "bg-background text-muted border-border-warm"
          }`}
        >
          <Wallet className="w-3.5 h-3.5 text-gold-dark" />
          Gastos
        </Link>
        <Link
          href="/veterinarias"
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap border transition ${
            pathname.startsWith("/veterinarias")
              ? "bg-gold-soft text-ink border-[#e6cf98]"
              : "bg-background text-muted border-border-warm"
          }`}
        >
          <Stethoscope className="w-3.5 h-3.5 text-gold-dark" />
          Veterinarias
        </Link>
      </div>

      {/* Contenido principal */}
      <main className="flex-1 md:pl-64 pb-24 md:pb-10 print:pl-0 print:pb-0 min-w-0">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 sm:py-6 print:p-0 print:max-w-none">
          {children}
        </div>
      </main>

      {/* Aviso discreto para instalar en iPhone */}
      <IosInstallBanner offsetBottom="bottom-[82px]" />

      {/* Navegación inferior móvil */}
      <nav
        aria-label="Navegación principal"
        className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur border-t border-border-warm safe-pb"
      >
        <div className="grid grid-cols-5 items-end px-1 pt-1.5">
          <MobileNavItem
            href="/"
            label="Inicio"
            icon={BarChart3}
            active={pathname === "/"}
          />
          <MobileNavItem
            href="/actas"
            label="Actas"
            icon={FileText}
            active={
              pathname === "/actas" ||
              (pathname.startsWith("/actas/") && pathname !== "/actas/nueva")
            }
          />
          <div className="flex flex-col items-center justify-end -mt-5">
            <Link
              href="/actas/nueva"
              className="w-12 h-12 rounded-full bg-ink text-[#f1cb77] flex items-center justify-center shadow-lg ring-4 ring-surface active:scale-95 transition"
              aria-label="Nueva acta"
            >
              <Plus className="w-6 h-6" strokeWidth={2.5} />
            </Link>
            <span className="text-[10px] font-semibold text-ink mt-1">
              Nueva
            </span>
          </div>
          {isAdmin ? (
            <MobileNavItem
              href="/usuarios"
              label="Usuarios"
              icon={Users}
              active={pathname.startsWith("/usuarios")}
            />
          ) : (
            <MobileNavItem
              href="/gastos"
              label="Gastos"
              icon={Wallet}
              active={pathname.startsWith("/gastos")}
            />
          )}
          <MobileNavItem
            href="/perfil"
            label="Perfil"
            icon={UserCircle}
            active={pathname.startsWith("/perfil")}
          />
        </div>
      </nav>
    </div>
  );
}

function MobileNavItem({ href, label, icon: Icon, active }) {
  return (
    <Link
      href={href}
      className={`flex flex-col items-center justify-center py-1 gap-0.5 transition ${
        active ? "text-gold-dark" : "text-muted"
      }`}
    >
      <Icon className="w-5 h-5" strokeWidth={active ? 2.25 : 1.75} />
      <span className={`text-[10px] ${active ? "font-semibold" : "font-medium"}`}>
        {label}
      </span>
    </Link>
  );
}
