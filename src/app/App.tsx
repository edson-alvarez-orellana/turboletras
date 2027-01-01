import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { Encabezado } from "../diseno/Encabezado";
import { Ajustes } from "../features/ajustes/Ajustes";
import { LectorPrueba } from "../features/lector/LectorPrueba";
import { Logros } from "../features/logros/Logros";
import { PantallaPerfil } from "../features/perfil/PantallaPerfil";
import { CrearPerfil } from "../features/perfiles/CrearPerfil";
import { Elegir } from "../features/perfiles/Elegir";
import { Entrada } from "../features/perfiles/Entrada";
import { PerfilCreado } from "../features/perfiles/PerfilCreado";
import { ComprobarDatos } from "../features/recuperacion/ComprobarDatos";
import { FranjaTemporal } from "../features/recuperacion/FranjaTemporal";
import { Importar } from "../features/respaldo/Importar";
import { Respaldo } from "../features/respaldo/Respaldo";
import { Leccion } from "../features/ruta/Leccion";
import { Ruta } from "../features/ruta/Ruta";
import { AvisoActualizacion } from "../pwa/AvisoActualizacion";
import { DatosProvider } from "./DatosContexto";

// Las rutas no usan parámetros (D-32): cualquier ruta desconocida vuelve a la entrada.
export function App() {
  return (
    <DatosProvider>
      <BrowserRouter>
        <Encabezado />
        <AvisoActualizacion />
        <FranjaTemporal />
        <ComprobarDatos>
          <Routes>
            <Route path="/" element={<Entrada />} />
            <Route path="/crear" element={<CrearPerfil />} />
            <Route path="/creado" element={<PerfilCreado />} />
            <Route path="/inicio" element={<Ruta />} />
            <Route path="/logros" element={<Logros />} />
            <Route path="/perfil" element={<PantallaPerfil />} />
            <Route path="/ajustes" element={<Ajustes />} />
            <Route path="/leccion/:id" element={<Leccion />} />
            <Route path="/elegir" element={<Elegir />} />
            <Route path="/respaldo" element={<Respaldo />} />
            <Route path="/importar" element={<Importar />} />
            <Route path="/lector-prueba" element={<LectorPrueba />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ComprobarDatos>
      </BrowserRouter>
    </DatosProvider>
  );
}
