/** Manifiesto de la PWA. Lo usa `vite.config.ts` y lo comprueba `src/tests/pwa.test.ts`. */
export interface IconoManifiesto {
  src: string;
  sizes: string;
  type: "image/png";
  purpose?: "any" | "maskable";
}

export interface Manifiesto {
  name: string;
  short_name: string;
  description: string;
  lang: string;
  display: "standalone";
  start_url: string;
  scope: string;
  theme_color: string;
  background_color: string;
  icons: IconoManifiesto[];
}

export const MANIFIESTO: Manifiesto = {
  name: "TurboLetras",
  short_name: "TurboLetras",
  description: "Lee mejor, jugando. Tu progreso se guarda solo en este dispositivo.",
  lang: "es",
  display: "standalone",
  // Sin parámetros: el enlace de entrada nunca los usa (D-32).
  start_url: "/",
  scope: "/",
  theme_color: "#6d3fd6",
  background_color: "#faf7ff",
  icons: [
    { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
    { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    {
      src: "/icons/icon-maskable-512.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "maskable",
    },
  ],
};
