import { Database } from "lucide-react";

export default function DbSetupBanner() {
  return (
    <div className="rounded-2xl border border-[#e6cf98] bg-gold-soft p-5 text-ink space-y-3">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-white border border-[#e6cf98] flex items-center justify-center shrink-0">
          <Database className="w-5 h-5 text-gold-dark" />
        </div>
        <div className="space-y-1">
          <h2 className="font-semibold text-base">
            Conecta tu base de datos Supabase para comenzar
          </h2>
          <p className="text-sm text-muted leading-relaxed">
            La aplicación ya está lista con Prisma y PostgreSQL. Solo falta crear
            tu archivo <code className="px-1.5 py-0.5 rounded bg-white text-ink text-xs font-mono border border-border-warm">.env</code>{" "}
            copiando <code className="px-1.5 py-0.5 rounded bg-white text-ink text-xs font-mono border border-border-warm">.env.example</code>{" "}
            y agregar tu <code className="px-1.5 py-0.5 rounded bg-white text-ink text-xs font-mono border border-border-warm">DATABASE_URL</code>{" "}
            de Supabase (Session mode, puerto 5432).
          </p>
        </div>
      </div>

      <div className="rounded-xl bg-white border border-border-warm p-3.5 text-xs font-mono text-ink space-y-1 overflow-x-auto">
        <p className="text-muted font-sans font-semibold mb-1.5">
          Pasos en terminal:
        </p>
        <p>1. cp .env.example .env</p>
        <p>2. npm run db:push</p>
        <p>3. npm run db:seed</p>
      </div>
    </div>
  );
}
