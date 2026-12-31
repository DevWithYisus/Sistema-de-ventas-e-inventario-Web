import { useEffect } from "react";
import { Route, Routes, useLocation, useNavigationType } from "react-router";
import { Plantilla } from "./ui/Plantilla";
import { PaginaCarrito } from "./paginas/PaginaCarrito";
import { PaginaDatosPersonales } from "./paginas/PaginaDatosPersonales";
import { PaginaInicio } from "./paginas/PaginaInicio";
import { PaginaNoEncontrada } from "./paginas/PaginaNoEncontrada";
import { PaginaPedido } from "./paginas/PaginaPedido";
import { PaginaProducto } from "./paginas/PaginaProducto";
import { PaginaProductos } from "./paginas/PaginaProductos";
import { PaginaRecibido } from "./paginas/PaginaRecibido";

export function App() {
  const { pathname } = useLocation();
  const tipo = useNavigationType();

  // Al abrir otra página se empieza arriba; con "atrás" el navegador vuelve a donde estaba
  useEffect(() => {
    if (tipo !== "POP") window.scrollTo(0, 0);
  }, [pathname, tipo]);

  return (
    <Routes>
      <Route element={<Plantilla />}>
        <Route index element={<PaginaInicio />} />
        <Route path="productos" element={<PaginaProductos />} />
        <Route path="producto/:id" element={<PaginaProducto />} />
        <Route path="carrito" element={<PaginaCarrito />} />
        <Route path="pedido" element={<PaginaPedido />} />
        <Route path="pedido/recibido" element={<PaginaRecibido />} />
        <Route path="datos-personales" element={<PaginaDatosPersonales />} />
        <Route path="*" element={<PaginaNoEncontrada />} />
      </Route>
    </Routes>
  );
}
