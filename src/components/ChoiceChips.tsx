import { useId } from "react";

export interface ChipOption<T extends string> {
  value: T;
  label: string;
  /** Clase extra para el chip (por ejemplo, el color de un tipo de daño). */
  className?: string;
}

interface Props<T extends string> {
  legend: string;
  options: readonly ChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/**
 * Grupo de opciones excluyentes con aspecto de «chips».
 * Por dentro son botones de radio: se usan con el teclado (Tab para entrar, flechas para moverse)
 * y los lectores de pantalla los anuncian como un grupo.
 */
export function ChoiceChips<T extends string>({ legend, options, value, onChange }: Props<T>) {
  const name = useId();
  return (
    <fieldset className="filter-group">
      <legend className="filter-label">{legend}</legend>
      <div className="chips">
        {options.map((option) => (
          <label key={option.value} className={`chip ${option.className ?? ""}`}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
