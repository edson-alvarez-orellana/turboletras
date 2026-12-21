import { AVATARES } from "./avatares";
import { DibujoAvatar } from "./dibujo-avatar";
import estilos from "./SelectorAvatar.module.css";

type Props = { valor: string; alCambiar: (id: string) => void };

export function VistaPreviaAvatar({
  id,
  testid = "vista-previa",
  pequeno = false,
}: {
  id: string;
  testid?: string;
  pequeno?: boolean;
}) {
  return (
    <div
      className={pequeno ? estilos.chico : estilos.grande}
      data-testid={testid}
      data-avatar={id}
      aria-hidden="true"
    >
      <DibujoAvatar id={id} />
    </div>
  );
}

export function SelectorAvatar({ valor, alCambiar }: Props) {
  return (
    <fieldset className={estilos.rejilla}>
      <legend className={estilos.leyenda}>Elige tu avatar</legend>
      {AVATARES.map((a) => (
        <label key={a.id} className={estilos.opcion}>
          <input
            type="radio"
            name="avatar"
            value={a.id}
            checked={valor === a.id}
            onChange={() => alCambiar(a.id)}
            aria-label={a.nombre}
          />
          <DibujoAvatar id={a.id} />
        </label>
      ))}
    </fieldset>
  );
}
