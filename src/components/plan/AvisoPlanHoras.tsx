'use client';

import { CareerData } from '../../domain/entities/Materia';
import { MateriasEstado } from '../../domain/entities/Progreso';
import { horasPorCursar, umbralPlanHoras } from '../../domain/services/planHoras';

const num = (n: number) => n.toLocaleString('es-AR');

// Avisa cuando la regla de horas de la facultad (ver planHoras.ts) te deja
// cursar sin correlativas. Sin la regla en el plan, o sin cumplirla, no muestra nada.
export default function AvisoPlanHoras({ career, estados }: { career: CareerData; estados: MateriasEstado }) {
  const umbral = umbralPlanHoras(career);
  if (umbral === null) return null;
  const horas = horasPorCursar(career, estados);
  if (horas > umbral) return null;
  return (
    <p className="aviso-plan-horas" role="status">
      <strong>Podés cursar sin correlativas.</strong> Te quedan <span className="num">{num(horas)}</span> horas cátedra anuales por cursar,
      {horas === umbral ? 'lo mismo que' : 'menos que'} las <span className="num">{num(umbral)}</span> del último año: con el plan de 30 horas no rige ninguna correlatividad. Confirmalo con tu facultad antes de inscribirte.
    </p>
  );
}
