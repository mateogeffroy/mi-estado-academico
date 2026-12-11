// Etiqueta de cursada con el color de cada cuatrimestre (verde 1C, rojo 2C,
// azul anual). 'C' = se dicta ambos cuatrimestres.
const ETIQUETAS: Record<string, [string, string][]> = {
  '1': [['1', '1C']],
  '2': [['2', '2C']],
  A: [['a', 'Anual']],
  C: [['1', '1C'], ['2', '2C']],
};

export default function DuracionTag({ duration }: { duration?: string }) {
  return (ETIQUETAS[duration ?? ''] ?? []).map(([c, texto]) => (
    <span key={c} className={`duracion-tag c-${c}`}>{texto}</span>
  ));
}
