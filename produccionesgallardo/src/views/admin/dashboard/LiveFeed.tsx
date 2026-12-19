"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MessagesSquare } from "lucide-react";
import type { FeedItem } from "@/controllers/admin/feed.controller";
import { EmptyState } from "@/views/shared/admin";

const ROLE: Record<string, { label: string; cls: string }> = {
  AGENT: { label: "IA", cls: "bg-indigo-50 text-indigo-700 ring-indigo-600/20" },
  CLIENT: { label: "Cliente", cls: "bg-emerald-50 text-emerald-700 ring-emerald-600/20" },
  HUMAN: { label: "Asesor", cls: "bg-amber-50 text-amber-800 ring-amber-600/25" },
  SYSTEM: { label: "Sistema", cls: "bg-slate-100 text-slate-600 ring-slate-500/20" },
};

function ago(iso: string) {
  const s = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "hace un momento";
  if (s < 3600) return `hace ${Math.floor(s / 60)} min`;
  if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
  return `hace ${Math.floor(s / 86400)} d`;
}

export function LiveFeed({ initial }: { initial: FeedItem[] }) {
  const [items, setItems] = useState(initial);
  const [, tick] = useState(0);
  useEffect(() => {
    const id = setInterval(async () => {
      try {
        const res = await fetch("/api/admin/feed", { cache: "no-store" });
        if (res.ok) setItems(await res.json());
      } catch {}
      tick((t) => t + 1);
    }, 15000);
    return () => clearInterval(id);
  }, []);

  if (!items.length) return <EmptyState icon={MessagesSquare} title="Sin interacciones todavía" hint="Los mensajes del agente aparecerán aquí." />;
  return (
    <ul className="max-h-[720px] divide-y divide-slate-100 overflow-y-auto">
      {items.map((m) => (
        <li key={m.id}>
          <Link href={`/admin/solicitudes/${m.requestId}`} className="block px-5 py-3 hover:bg-slate-50">
            <div className="flex items-center gap-2 text-xs">
              <span className={`chip ring-1 ring-inset ${ROLE[m.role]?.cls}`}>{ROLE[m.role]?.label ?? m.role}</span>
              <span className="truncate font-semibold text-slate-800">{m.clientName}</span>
              <span className="hidden font-mono text-[11px] text-slate-400 sm:inline">{m.ticket}</span>
              <span className="ml-auto shrink-0 text-slate-400">{ago(m.createdAt)}</span>
            </div>
            <p className="mt-1 line-clamp-2 text-sm text-slate-600">{m.content}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
