export type Avatar = { id: string; nombre: string };

// Los 12 avatares de la maqueta aprobada. El dibujo está en dibujo-avatar.tsx.
export const AVATARES: readonly Avatar[] = [
  { id: "zorro", nombre: "Zorro" },
  { id: "panda", nombre: "Panda" },
  { id: "buho", nombre: "Búho" },
  { id: "pulpo", nombre: "Pulpo" },
  { id: "unicornio", nombre: "Unicornio" },
  { id: "tortuga", nombre: "Tortuga" },
  { id: "gato", nombre: "Gato" },
  { id: "rana", nombre: "Rana" },
  { id: "pinguino", nombre: "Pingüino" },
  { id: "leon", nombre: "León" },
  { id: "conejo", nombre: "Conejo" },
  { id: "delfin", nombre: "Delfín" },
];

export type PerfilNuevo = { apodo: string; avatarId: string };

// El perfil recién creado solo vive en memoria (no se guarda nada hasta el Bolt de datos).
// Al recargar la página se pierde y se vuelve a la Bienvenida.
let reciente: PerfilNuevo | null = null;
export const guardarReciente = (p: PerfilNuevo) => {
  reciente = p;
};
export const leerReciente = (): PerfilNuevo | null => reciente;
