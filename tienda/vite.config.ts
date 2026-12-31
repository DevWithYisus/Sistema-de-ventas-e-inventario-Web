import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// En desarrollo, Vite reenvía /api (datos y fotos) a la API .NET, así no hace falta CORS.
// El puerto es distinto al del sistema interno (5173) para poder tener los dos abiertos.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5174,
    strictPort: true,
    proxy: { "/api": { target: "http://localhost:5248", changeOrigin: true } },
  },
});
