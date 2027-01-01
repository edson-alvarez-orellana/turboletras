import type { ReactElement } from "react";

export type PoseSafy = "saludo" | "pensando" | "celebrando" | "animo";

// Dibujos de Safy tomados de la maqueta aprobada (docs/diseno/maqueta). Son decorativos.
const DIBUJOS: Record<PoseSafy, ReactElement> = {
  saludo: (
    <>
      <polygon points="38,86 52,14 96,52" fill="#F97316" />
      <polygon points="162,86 148,14 104,52" fill="#F97316" />
      <polygon points="55,62 58,34 82,54" fill="#FDBA74" />
      <polygon points="145,62 142,34 118,54" fill="#FDBA74" />
      <path d="M28 92 Q100 26 172 92 Q180 150 100 180 Q20 150 28 92Z" fill="#F97316" />
      <path d="M44 116 Q100 98 156 116 Q152 162 100 180 Q48 162 44 116Z" fill="#FFF7ED" />
      <g data-ojos="">
        <circle cx="78" cy="108" r="9" fill="#1F2937" />
        <circle cx="122" cy="108" r="9" fill="#1F2937" />
        <circle cx="81" cy="105" r="3" fill="#fff" />
        <circle cx="125" cy="105" r="3" fill="#fff" />
      </g>
      <ellipse cx="100" cy="146" rx="10" ry="7.5" fill="#1F2937" />
      <path
        d="M86 164 Q100 176 114 164"
        fill="none"
        stroke="#1F2937"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle
        cx="156"
        cy="150"
        r="24"
        fill="rgba(186,230,253,.55)"
        stroke="#1F2937"
        strokeWidth="6"
      />
      <line
        x1="174"
        y1="168"
        x2="196"
        y2="192"
        stroke="#1F2937"
        strokeWidth="8"
        strokeLinecap="round"
      />
    </>
  ),
  pensando: (
    <>
      <polygon points="38,86 52,14 96,52" fill="#F97316" />
      <polygon points="162,86 148,14 104,52" fill="#F97316" />
      <polygon points="55,62 58,34 82,54" fill="#FDBA74" />
      <polygon points="145,62 142,34 118,54" fill="#FDBA74" />
      <path d="M28 92 Q100 26 172 92 Q180 150 100 180 Q20 150 28 92Z" fill="#F97316" />
      <path d="M44 116 Q100 98 156 116 Q152 162 100 180 Q48 162 44 116Z" fill="#FFF7ED" />
      <circle cx="78" cy="108" r="9" fill="#1F2937" />
      <circle cx="122" cy="108" r="9" fill="#1F2937" />
      <circle cx="82" cy="103" r="3.5" fill="#fff" />
      <circle cx="126" cy="103" r="3.5" fill="#fff" />
      <path d="M64 92 L90 96" stroke="#7C2D12" strokeWidth="5" strokeLinecap="round" />
      <ellipse cx="100" cy="146" rx="10" ry="7.5" fill="#1F2937" />
      <path d="M90 167 L110 167" stroke="#1F2937" strokeWidth="5" strokeLinecap="round" />
      <circle
        cx="156"
        cy="150"
        r="24"
        fill="rgba(186,230,253,.55)"
        stroke="#1F2937"
        strokeWidth="6"
      />
      <line
        x1="174"
        y1="168"
        x2="196"
        y2="192"
        stroke="#1F2937"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <circle cx="176" cy="40" r="5" fill="#9CA3AF" />
      <circle cx="190" cy="24" r="8" fill="#9CA3AF" />
    </>
  ),
  celebrando: (
    <>
      <polygon points="38,86 52,14 96,52" fill="#F97316" />
      <polygon points="162,86 148,14 104,52" fill="#F97316" />
      <polygon points="55,62 58,34 82,54" fill="#FDBA74" />
      <polygon points="145,62 142,34 118,54" fill="#FDBA74" />
      <path d="M28 92 Q100 26 172 92 Q180 150 100 180 Q20 150 28 92Z" fill="#F97316" />
      <path d="M44 116 Q100 98 156 116 Q152 162 100 180 Q48 162 44 116Z" fill="#FFF7ED" />
      <path
        d="M66 112 Q78 96 90 112"
        fill="none"
        stroke="#1F2937"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path
        d="M110 112 Q122 96 134 112"
        fill="none"
        stroke="#1F2937"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <ellipse cx="100" cy="146" rx="10" ry="7.5" fill="#1F2937" />
      <path
        d="M84 162 Q100 190 116 162 Z"
        fill="#7F1D1D"
        stroke="#1F2937"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <circle
        cx="156"
        cy="150"
        r="24"
        fill="rgba(186,230,253,.55)"
        stroke="#1F2937"
        strokeWidth="6"
      />
      <line
        x1="174"
        y1="168"
        x2="196"
        y2="192"
        stroke="#1F2937"
        strokeWidth="8"
        strokeLinecap="round"
      />
      <g fill="#FACC15">
        <path d="M26 40 l4 10 10 4 -10 4 -4 10 -4 -10 -10 -4 10 -4z" />
        <path d="M180 34 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" />
      </g>
      <circle cx="40" cy="14" r="4" fill="#14B8A6" />
      <circle cx="170" cy="10" r="4" fill="#A78BFA" />
      <circle cx="12" cy="90" r="4" fill="#F43F5E" />
      <circle cx="208" cy="80" r="4" fill="#FACC15" />
    </>
  ),
  // Ánimo (Bolt 027): sonríe y levanta la pata con el pulgar arriba. Nunca triste.
  animo: (
    <>
      <polygon points="38,86 52,14 96,52" fill="#F97316" />
      <polygon points="162,86 148,14 104,52" fill="#F97316" />
      <polygon points="55,62 58,34 82,54" fill="#FDBA74" />
      <polygon points="145,62 142,34 118,54" fill="#FDBA74" />
      <path d="M28 92 Q100 26 172 92 Q180 150 100 180 Q20 150 28 92Z" fill="#F97316" />
      <path d="M44 116 Q100 98 156 116 Q152 162 100 180 Q48 162 44 116Z" fill="#FFF7ED" />
      <g data-ojos="">
        <circle cx="78" cy="108" r="9" fill="#1F2937" />
        <circle cx="122" cy="108" r="9" fill="#1F2937" />
        <circle cx="81" cy="105" r="3" fill="#fff" />
        <circle cx="125" cy="105" r="3" fill="#fff" />
      </g>
      <path
        d="M66 90 Q78 84 90 90"
        fill="none"
        stroke="#7C2D12"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M110 90 Q122 84 134 90"
        fill="none"
        stroke="#7C2D12"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <ellipse cx="100" cy="146" rx="10" ry="7.5" fill="#1F2937" />
      <path
        d="M86 162 Q100 172 114 162"
        fill="none"
        stroke="#1F2937"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <ellipse cx="184" cy="132" rx="18" ry="16" fill="#F97316" stroke="#1F2937" strokeWidth="4" />
      <rect
        x="178"
        y="98"
        width="12"
        height="26"
        rx="6"
        fill="#F97316"
        stroke="#1F2937"
        strokeWidth="4"
      />
      <g fill="#FACC15">
        <path d="M24 44 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" />
      </g>
    </>
  ),
};

export function DibujoSafy({ pose }: { pose: PoseSafy }) {
  return (
    <svg
      viewBox="0 0 220 200"
      width="100%"
      height="100%"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      {DIBUJOS[pose]}
    </svg>
  );
}
