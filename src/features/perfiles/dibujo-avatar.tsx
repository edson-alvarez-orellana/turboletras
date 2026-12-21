import type { ReactElement } from "react";

// Dibujos de los 12 avatares tomados de la maqueta aprobada. La lista (id y nombre) vive en avatares.ts.
const DIBUJOS: Record<string, { fondo: string; trazos: ReactElement }> = {
  zorro: {
    fondo: "#FFEDD5",
    trazos: (
      <>
        <polygon points="22,42 28,12 46,30" fill="#F97316" />
        <polygon points="78,42 72,12 54,30" fill="#F97316" />
        <ellipse cx="50" cy="58" rx="30" ry="26" fill="#F97316" />
        <ellipse cx="50" cy="70" rx="18" ry="13" fill="#FFF7ED" />
        <circle cx="38" cy="54" r="4.5" fill="#1F2937" />
        <circle cx="62" cy="54" r="4.5" fill="#1F2937" />
        <circle cx="39.5" cy="52.5" r="1.4" fill="#fff" />
        <circle cx="63.5" cy="52.5" r="1.4" fill="#fff" />
        <ellipse cx="50" cy="65" rx="5" ry="3.6" fill="#1F2937" />
      </>
    ),
  },
  panda: {
    fondo: "#E5E7EB",
    trazos: (
      <>
        <circle cx="26" cy="28" r="11" fill="#1F2937" />
        <circle cx="74" cy="28" r="11" fill="#1F2937" />
        <ellipse cx="50" cy="56" rx="31" ry="28" fill="#fff" stroke="#D1D5DB" strokeWidth="2" />
        <ellipse cx="37" cy="52" rx="8" ry="10" fill="#1F2937" transform="rotate(20 37 52)" />
        <ellipse cx="63" cy="52" rx="8" ry="10" fill="#1F2937" transform="rotate(-20 63 52)" />
        <circle cx="38" cy="51" r="2.8" fill="#fff" />
        <circle cx="62" cy="51" r="2.8" fill="#fff" />
        <ellipse cx="50" cy="64" rx="5" ry="3.6" fill="#1F2937" />
        <path
          d="M44 71 Q50 76 56 71"
          fill="none"
          stroke="#1F2937"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </>
    ),
  },
  buho: {
    fondo: "#FEF3C7",
    trazos: (
      <>
        <polygon points="26,36 30,12 44,28" fill="#7C4A25" />
        <polygon points="74,36 70,12 56,28" fill="#7C4A25" />
        <ellipse cx="50" cy="56" rx="29" ry="31" fill="#9A6234" />
        <circle cx="37" cy="48" r="12" fill="#fff" />
        <circle cx="63" cy="48" r="12" fill="#fff" />
        <circle cx="37" cy="48" r="5.5" fill="#1F2937" />
        <circle cx="63" cy="48" r="5.5" fill="#1F2937" />
        <polygon points="45,58 55,58 50,69" fill="#F59E0B" />
      </>
    ),
  },
  pulpo: {
    fondo: "#EDE9FE",
    trazos: (
      <>
        <ellipse cx="50" cy="42" rx="29" ry="27" fill="#A78BFA" />
        <circle cx="28" cy="74" r="8" fill="#A78BFA" />
        <circle cx="42" cy="80" r="8" fill="#A78BFA" />
        <circle cx="58" cy="80" r="8" fill="#A78BFA" />
        <circle cx="72" cy="74" r="8" fill="#A78BFA" />
        <circle cx="39" cy="44" r="4.5" fill="#1F2937" />
        <circle cx="61" cy="44" r="4.5" fill="#1F2937" />
        <circle cx="40.5" cy="42.5" r="1.4" fill="#fff" />
        <circle cx="62.5" cy="42.5" r="1.4" fill="#fff" />
        <path
          d="M43 57 Q50 63 57 57"
          fill="none"
          stroke="#1F2937"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="34" cy="53" r="4" fill="#C4B5FD" />
        <circle cx="66" cy="53" r="4" fill="#C4B5FD" />
      </>
    ),
  },
  unicornio: {
    fondo: "#FCE7F3",
    trazos: (
      <>
        <polygon points="50,6 44,32 56,32" fill="#FACC15" />
        <circle cx="25" cy="50" r="10" fill="#F9A8D4" />
        <circle cx="23" cy="66" r="9" fill="#C4B5FD" />
        <polygon points="30,38 32,24 44,34" fill="#fff" />
        <polygon points="70,38 68,24 56,34" fill="#fff" />
        <ellipse cx="52" cy="58" rx="27" ry="25" fill="#fff" stroke="#E5E7EB" strokeWidth="2" />
        <circle cx="39" cy="56" r="4.5" fill="#1F2937" />
        <circle cx="61" cy="56" r="4.5" fill="#1F2937" />
        <circle cx="40.5" cy="54.5" r="1.4" fill="#fff" />
        <circle cx="62.5" cy="54.5" r="1.4" fill="#fff" />
        <ellipse cx="52" cy="70" rx="5" ry="3.4" fill="#F9A8D4" />
      </>
    ),
  },
  tortuga: {
    fondo: "#DCFCE7",
    trazos: (
      <>
        <ellipse cx="50" cy="38" rx="31" ry="23" fill="#16A34A" />
        <path
          d="M30 34 L40 26 L50 34 L60 26 L70 34 M40 26 L40 44 M60 26 L60 44 M50 34 L50 48"
          fill="none"
          stroke="#86EFAC"
          strokeWidth="3"
        />
        <ellipse cx="50" cy="68" rx="21" ry="19" fill="#86EFAC" />
        <circle cx="40" cy="64" r="4.5" fill="#1F2937" />
        <circle cx="60" cy="64" r="4.5" fill="#1F2937" />
        <circle cx="41.5" cy="62.5" r="1.4" fill="#fff" />
        <circle cx="61.5" cy="62.5" r="1.4" fill="#fff" />
        <path
          d="M44 74 Q50 79 56 74"
          fill="none"
          stroke="#1F2937"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </>
    ),
  },
  gato: {
    fondo: "#E0F2FE",
    trazos: (
      <>
        <polygon points="20,44 24,12 44,28" fill="#9CA3AF" />
        <polygon points="80,44 76,12 56,28" fill="#9CA3AF" />
        <polygon points="26,38 28,22 38,30" fill="#FBCFE8" />
        <polygon points="74,38 72,22 62,30" fill="#FBCFE8" />
        <ellipse cx="50" cy="58" rx="31" ry="26" fill="#9CA3AF" />
        <circle cx="38" cy="54" r="4.5" fill="#1F2937" />
        <circle cx="62" cy="54" r="4.5" fill="#1F2937" />
        <circle cx="39.5" cy="52.5" r="1.4" fill="#fff" />
        <circle cx="63.5" cy="52.5" r="1.4" fill="#fff" />
        <polygon points="46,63 54,63 50,68" fill="#F472B6" />
        <path
          d="M12 62 L34 64 M12 72 L34 68 M88 62 L66 64 M88 72 L66 68"
          stroke="#fff"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </>
    ),
  },
  rana: {
    fondo: "#ECFCCB",
    trazos: (
      <>
        <ellipse cx="50" cy="62" rx="34" ry="25" fill="#4ADE80" />
        <circle cx="32" cy="36" r="13" fill="#4ADE80" />
        <circle cx="68" cy="36" r="13" fill="#4ADE80" />
        <circle cx="32" cy="36" r="8" fill="#fff" />
        <circle cx="68" cy="36" r="8" fill="#fff" />
        <circle cx="33" cy="37" r="4" fill="#1F2937" />
        <circle cx="67" cy="37" r="4" fill="#1F2937" />
        <path
          d="M28 66 Q50 84 72 66"
          fill="none"
          stroke="#1F2937"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        <circle cx="46" cy="58" r="1.6" fill="#1F2937" />
        <circle cx="54" cy="58" r="1.6" fill="#1F2937" />
      </>
    ),
  },
  pinguino: {
    fondo: "#DBEAFE",
    trazos: (
      <>
        <ellipse cx="50" cy="54" rx="29" ry="33" fill="#1F2937" />
        <ellipse cx="50" cy="64" rx="18" ry="23" fill="#fff" />
        <circle cx="40" cy="44" r="6" fill="#fff" />
        <circle cx="60" cy="44" r="6" fill="#fff" />
        <circle cx="41" cy="45" r="3" fill="#1F2937" />
        <circle cx="59" cy="45" r="3" fill="#1F2937" />
        <polygon points="43,53 57,53 50,63" fill="#F97316" />
      </>
    ),
  },
  leon: {
    fondo: "#FEF9C3",
    trazos: (
      <>
        <circle cx="50" cy="52" r="36" fill="#B45309" />
        <circle cx="26" cy="28" r="8" fill="#FBBF24" />
        <circle cx="74" cy="28" r="8" fill="#FBBF24" />
        <ellipse cx="50" cy="55" rx="23" ry="23" fill="#FBBF24" />
        <circle cx="40" cy="50" r="4.5" fill="#1F2937" />
        <circle cx="60" cy="50" r="4.5" fill="#1F2937" />
        <circle cx="41.5" cy="48.5" r="1.4" fill="#fff" />
        <circle cx="61.5" cy="48.5" r="1.4" fill="#fff" />
        <ellipse cx="50" cy="64" rx="11" ry="8" fill="#FEF3C7" />
        <ellipse cx="50" cy="61" rx="4.5" ry="3.2" fill="#1F2937" />
        <path
          d="M44 68 Q50 73 56 68"
          fill="none"
          stroke="#1F2937"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </>
    ),
  },
  conejo: {
    fondo: "#FFE4E6",
    trazos: (
      <>
        <ellipse cx="38" cy="24" rx="8" ry="21" fill="#fff" stroke="#E5E7EB" strokeWidth="2" />
        <ellipse cx="62" cy="24" rx="8" ry="21" fill="#fff" stroke="#E5E7EB" strokeWidth="2" />
        <ellipse cx="38" cy="26" rx="3.5" ry="14" fill="#FBCFE8" />
        <ellipse cx="62" cy="26" rx="3.5" ry="14" fill="#FBCFE8" />
        <ellipse cx="50" cy="62" rx="27" ry="24" fill="#fff" stroke="#E5E7EB" strokeWidth="2" />
        <circle cx="39" cy="58" r="4.5" fill="#1F2937" />
        <circle cx="61" cy="58" r="4.5" fill="#1F2937" />
        <circle cx="40.5" cy="56.5" r="1.4" fill="#fff" />
        <circle cx="62.5" cy="56.5" r="1.4" fill="#fff" />
        <ellipse cx="50" cy="67" rx="4" ry="3" fill="#F472B6" />
      </>
    ),
  },
  delfin: {
    fondo: "#CFFAFE",
    trazos: (
      <>
        <polygon points="50,8 40,32 62,32" fill="#0EA5E9" />
        <ellipse cx="50" cy="54" rx="31" ry="25" fill="#38BDF8" />
        <ellipse cx="50" cy="66" rx="20" ry="13" fill="#E0F2FE" />
        <ellipse cx="50" cy="74" rx="14" ry="6" fill="#7DD3FC" />
        <circle cx="37" cy="50" r="4.5" fill="#1F2937" />
        <circle cx="63" cy="50" r="4.5" fill="#1F2937" />
        <circle cx="38.5" cy="48.5" r="1.4" fill="#fff" />
        <circle cx="64.5" cy="48.5" r="1.4" fill="#fff" />
        <path
          d="M40 70 Q50 76 60 70"
          fill="none"
          stroke="#1F2937"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </>
    ),
  },
};

export function DibujoAvatar({ id }: { id: string }) {
  const d = DIBUJOS[id] ?? DIBUJOS.zorro;
  if (!d) return null;
  return (
    <svg
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="50" cy="50" r="48" fill={d.fondo} />
      {d.trazos}
    </svg>
  );
}
