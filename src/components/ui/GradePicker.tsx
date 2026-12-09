'use client';

interface GradePickerProps {
  value: number | null;
  onChange: (n: number) => void;
  ariaLabel?: string;
  desde?: number;
}

export default function GradePicker({ value, onChange, ariaLabel = 'Nota', desde = 1 }: GradePickerProps) {
  const notas = Array.from({ length: 11 - desde }, (_, i) => i + desde);
  return (
    <div className="ui-notas" role="radiogroup" aria-label={ariaLabel}>
      {notas.map(n => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          className={`ui-nota num${value === n ? ' elegido' : ''}${n < 4 ? ' baja' : ''}`}
          onClick={() => onChange(n)}
        >
          {n}
        </button>
      ))}
    </div>
  );
}
