import { Route, Routes } from "react-router";
import { Inicio, RequierePermiso, RequiereSesion } from "./auth/Guardias";
import { AppLayout } from "./layout/AppLayout";
import { navegacion } from "./layout/navegacion";
import { Login } from "./paginas/Login";
import { NoEncontrada } from "./paginas/NoEncontrada";
import { Proximamente } from "./paginas/Proximamente";
import { Dashboard } from "./features/dashboard/Dashboard";
import { PaginaCaja } from "./features/caja/PaginaCaja";
import { PuntoDeVenta } from "./features/pos/PuntoDeVenta";
import { ListaClientes } from "./features/clientes/ListaClientes";
import { FichaCliente } from "./features/clientes/FichaCliente";
import { PaginaGastos } from "./features/gastos/PaginaGastos";
import { PaginaConfiguracion } from "./features/configuracion/PaginaConfiguracion";
import { PaginaProductos } from "./features/productos/PaginaProductos";
import { PaginaInventario } from "./features/inventario/PaginaInventario";
import { PaginaVentas } from "./features/ventas/PaginaVentas";
import { PaginaPedidos } from "./features/pedidos/PaginaPedidos";
import { HistorialCaja } from "./features/caja/HistorialCaja";
import { PaginaUsuarios } from "./features/usuarios/PaginaUsuarios";
import { Permisos } from "./auth/permisos";

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        element={
          <RequiereSesion>
            <AppLayout />
          </RequiereSesion>
        }
      >
        <Route index element={<Inicio />} />

        <Route
          path="dashboard"
          element={
            <RequierePermiso permiso={Permisos.ReportesVer}>
              <Dashboard />
            </RequierePermiso>
          }
        />

        <Route
          path="punto-de-venta"
          element={
            <RequierePermiso permiso={Permisos.VentasVender}>
              <PuntoDeVenta />
            </RequierePermiso>
          }
        />

        <Route
          path="pedidos"
          element={
            <RequierePermiso permiso={Permisos.PedidosGestionar}>
              <PaginaPedidos />
            </RequierePermiso>
          }
        />

        <Route
          path="caja"
          element={
            <RequierePermiso permiso={Permisos.CajaOperar}>
              <PaginaCaja />
            </RequierePermiso>
          }
        />

        <Route
          path="clientes"
          element={
            <RequierePermiso permiso={Permisos.ClientesLeer}>
              <ListaClientes />
            </RequierePermiso>
          }
        />
        <Route
          path="clientes/:id"
          element={
            <RequierePermiso permiso={Permisos.ClientesLeer}>
              <FichaCliente />
            </RequierePermiso>
          }
        />

        <Route
          path="gastos"
          element={
            <RequierePermiso permiso={Permisos.GastosRegistrar}>
              <PaginaGastos />
            </RequierePermiso>
          }
        />
        <Route
          path="configuracion"
          element={
            <RequierePermiso permiso={Permisos.ConfiguracionAdministrar}>
              <PaginaConfiguracion />
            </RequierePermiso>
          }
        />

        <Route
          path="usuarios"
          element={
            <RequierePermiso permiso={Permisos.UsuariosAdministrar}>
              <PaginaUsuarios />
            </RequierePermiso>
          }
        />
        <Route
          path="caja/historial"
          element={
            <RequierePermiso permiso={Permisos.CajaHistorial}>
              <HistorialCaja />
            </RequierePermiso>
          }
        />
        <Route
          path="ventas"
          element={
            <RequierePermiso permiso={Permisos.VentasLeer}>
              <PaginaVentas />
            </RequierePermiso>
          }
        />
        <Route
          path="productos"
          element={
            <RequierePermiso permiso={Permisos.CatalogoLeer}>
              <PaginaProductos />
            </RequierePermiso>
          }
        />
        <Route
          path="inventario"
          element={
            <RequierePermiso permiso={Permisos.InventarioLeer}>
              <PaginaInventario />
            </RequierePermiso>
          }
        />

        {/* Secciones de las próximas entregas */}
        {navegacion
          .filter((item) => item.pendiente)
          .map((item) => (
            <Route
              key={item.ruta}
              path={item.ruta.slice(1)}
              element={
                <RequierePermiso permiso={item.permiso}>
                  <Proximamente titulo={item.etiqueta} />
                </RequierePermiso>
              }
            />
          ))}
      </Route>

      <Route path="*" element={<NoEncontrada />} />
    </Routes>
  );
}
