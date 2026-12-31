import type { ReactNode } from "react";

export function Aviso({ tipo = "error", children }: { tipo?: "error" | "info"; children: ReactNode }) {
  return (
    <div
      role={tipo === "error" ? "alert" : "status"}
      className={`rounded-2xl px-4 py-3 text-sm font-semibold ${
        tipo === "error" ? "bg-red-50 text-red-800 ring-1 ring-red-200" : "bg-ambar-50 text-ambar-900 ring-1 ring-ambar-200"
      }`}
    >
      {children}
    </div>
  );
}
