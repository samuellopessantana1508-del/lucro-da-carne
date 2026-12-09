"use client";

import { useState } from "react";
import { parseDecimalBR } from "@/lib/calculations";

type Props = {
  value: number;
  onChange: (value: number) => void;
  id?: string;
  placeholder?: string;
  className?: string;
  "aria-label"?: string;
};

const toText = (n: number) => (n > 0 ? String(n).replace(".", ",") : "");

/**
 * Campo numérico que aceita vírgula decimal. Guarda o texto digitado, então "20," não vira "20"
 * no meio da digitação. Quando o valor muda por fora (ex.: carregar exemplo), o texto acompanha.
 */
export default function DecimalInput({ value, onChange, id, placeholder, className, ...rest }: Props) {
  const [text, setText] = useState(() => toText(value));
  const [lastValue, setLastValue] = useState(value);

  // Sincroniza quando o valor foi alterado de fora do campo.
  if (value !== lastValue) {
    setLastValue(value);
    const parsed = parseDecimalBR(text);
    if (!(Number.isFinite(parsed) && parsed === value)) setText(toText(value));
  }

  const invalid = text.trim() !== "" && !Number.isFinite(parseDecimalBR(text));

  return (
    <>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        className={`${className ?? "input-field"} ${invalid ? "border-[#B23A3A]" : ""}`}
        placeholder={placeholder}
        value={text}
        aria-invalid={invalid || undefined}
        aria-label={rest["aria-label"]}
        onChange={(e) => {
          const next = e.target.value;
          setText(next);
          const n = parseDecimalBR(next);
          const v = Number.isFinite(n) ? Math.max(0, n) : 0;
          setLastValue(v);
          onChange(v);
        }}
      />
      {invalid && (
        <span className="mt-1 block text-xs font-semibold text-[#B23A3A]">⚠ Use números com vírgula. Ex: 20,50</span>
      )}
    </>
  );
}
