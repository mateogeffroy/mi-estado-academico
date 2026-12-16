'use client';

import { CareerData } from '../../domain/entities/Materia';
import { MateriasEstado } from '../../domain/entities/Progreso';
import { horasPorRegularizar } from '../../domain/services/planHoras';

const num = (n: number) => n.toLocaleString('es-AR');

// Avisa cuando la regla de horas de la facultad (ver planHoras.ts) te deja
// cursar sin correlativas. Sin la regla en el plan, o sin cumplirla, no muestra nada.
export default function AvisoPlanHoras({ career, estados }: { career: CareerData; estados: MateriasEstado }) {
  const limite = career.careerInfo.horasSinCorrelativas;
  if (limite === undefined) return null;
  const horas = horasPorRegularizar(career, estados);
  if (horas >= limite) return null;
  return (
    <p className="aviso-plan-horas" role="status">
      <strong>Estás en el plan de {limite} hs.</strong> Te quedan <span className="num">{num(horas)}</span> horas cátedra anuales por regularizar,
      así que podés anotarte en todas las materias sin correlativas. Confirmalo con tu facultad antes de inscribirte.
    </p>
  );
}
