import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { Encabezado } from "../diseno/Encabezado";
import { Bienvenida } from "../features/inicio/Bienvenida";
import { Pronto } from "../features/inicio/Pronto";
import { CrearPerfil } from "../features/perfiles/CrearPerfil";
import { PerfilCreado } from "../features/perfiles/PerfilCreado";
import { AvisoActualizacion } from "../pwa/AvisoActualizacion";

// Las rutas no usan parámetros (D-32): cualquier ruta desconocida vuelve a la Bienvenida.
export function App() {
  return (
    <BrowserRouter>
      <Encabezado />
      <AvisoActualizacion />
      <Routes>
        <Route path="/" element={<Bienvenida />} />
        <Route path="/crear" element={<CrearPerfil />} />
        <Route path="/creado" element={<PerfilCreado />} />
        <Route path="/importar" element={<Pronto />} />
        <Route path="/elegir" element={<Pronto />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
