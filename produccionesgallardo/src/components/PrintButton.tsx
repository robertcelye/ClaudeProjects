"use client";

import { Printer } from "lucide-react";

export function PrintButton({ label = "Descargar PDF", className = "btn-gold" }: { label?: string; className?: string }) {
  return (
    <button onClick={() => window.print()} className={`no-print ${className}`}>
      <Printer className="h-4 w-4" /> {label}
    </button>
  );
}
