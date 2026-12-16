import { CareerData } from '../entities/Materia';
import { MateriasEstado } from '../entities/Progreso';
import { dictado } from './dictado';
import { horasSemanales } from './electivas';

// Regla de algunas facultades (UTN-FRLP: "plan de 30 horas"): si te quedan
// menos de N horas cátedra anuales por regularizar, podés anotarte en todas
// las materias sin correlativas. Se configura por plan con
// careerInfo.horasSinCorrelativas.
//
// Horas anuales de una materia: las semanales si es anual; la mitad si es de
// un cuatrimestre (6 hs/sem en un cuatrimestre = 3 anuales). No cuentan las
// electivas, lo que ya estás cursando ni lo que no tiene carga semanal (la PPS).
export function horasPorRegularizar(career: CareerData, estados: MateriasEstado): number {
  return career.ALL
    .filter(m => !m.isElectivePlaceholder && m.annualHours === undefined)
    .filter(m => !['cursando', 'cursada', 'aprobada'].includes(estados[m.id] ?? ''))
    .reduce((n, m) => {
      const semanales = horasSemanales(m.hours) ?? 0;
      return n + (dictado(m) === 'A' ? semanales : semanales / 2);
    }, 0);
}

export function aplicaPlanHoras(career: CareerData, estados: MateriasEstado): boolean {
  const limite = career.careerInfo?.horasSinCorrelativas;
  return limite !== undefined && horasPorRegularizar(career, estados) < limite;
}
