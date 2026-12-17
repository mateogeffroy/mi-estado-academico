import { CareerData } from '../entities/Materia';
import { MateriasEstado } from '../entities/Progreso';
import { horasAnuales } from './electivas';

// Regla de algunas facultades (UTN-FRLP: "plan de 30 horas"): si te quedan
// menos de N horas cátedra anuales por regularizar, podés anotarte en todas
// las materias sin correlativas. Se configura por plan con
// careerInfo.horasSinCorrelativas.
//
// Se cuentan horas cátedra anuales, la unidad del plan de la ordenanza (una de
// un cuatrimestre con 6 hs/sem figura con 3). No cuentan las electivas, lo que
// ya estás cursando ni lo que no tiene carga horaria (la PPS).
export function horasPorRegularizar(career: CareerData, estados: MateriasEstado): number {
  return career.ALL
    .filter(m => !m.isElectivePlaceholder && m.annualHours === undefined)
    .filter(m => !['cursando', 'cursada', 'aprobada'].includes(estados[m.id] ?? ''))
    .reduce((n, m) => n + (horasAnuales(m.hours) ?? 0), 0);
}

export function aplicaPlanHoras(career: CareerData, estados: MateriasEstado): boolean {
  const limite = career.careerInfo?.horasSinCorrelativas;
  return limite !== undefined && horasPorRegularizar(career, estados) < limite;
}
