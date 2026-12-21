import { describe, it, expect } from 'vitest';
import { agendaDelDia, BloqueClase, construirHorarioSemanal, Dia, fechaISO, parseFechaLocal } from './agenda';
import { EventoAcademico } from '../entities/Progreso';
import { Materia } from '../entities/Materia';

const vacio = (): Record<Dia, BloqueClase[]> => ({
  Lunes: [], Martes: [], Miércoles: [], Jueves: [], Viernes: [], Sábado: [], Domingo: [],
});

const ev = (o: Partial<EventoAcademico>): EventoAcademico => ({
  id: 'e', materiaId: 'pdp', nombre: 'TP2', tipo: 'entrega', fecha: '2026-12-09', hora: '19:00', nota: null, ...o,
});

describe('agendaDelDia', () => {
  const hoy = new Date(2026, 11, 9, 14, 30); // miércoles 9/12 14:30 local
  const horario = {
    ...vacio(),
    Miércoles: [
      { id: 'a', materiaId: 'am2', materia: 'Análisis II', dia: 'Miércoles' as Dia, inicio: '08:00', fin: '10:00', comision: 'K1', cuatrimestre: '2' as const },
      { id: 'b', materiaId: 'so', materia: 'Sistemas Operativos', dia: 'Miércoles' as Dia, inicio: '14:00', fin: '16:00', comision: 'K1', cuatrimestre: '2' as const },
    ],
  };

  it('junta clases y eventos del día: sin hora primero, después por hora', () => {
    const items = agendaDelDia(hoy, horario, [ev({}), ev({ id: 'f', hora: null, nombre: 'Leer cap. 3', tipo: 'otro' })], id => id);
    expect(items.map(i => i.titulo)).toEqual(['Leer cap. 3', 'Análisis II', 'Sistemas Operativos', 'TP2']);
    expect(items.map(i => i.estado)).toEqual(['proximo', 'pasado', 'ahora', 'proximo']);
  });

  it('ignora eventos de otros días', () => {
    const items = agendaDelDia(hoy, vacio(), [ev({ fecha: '2026-12-10' })], id => id);
    expect(items).toEqual([]);
  });

  it('devuelve una lista vacía si no hay nada', () => {
    expect(agendaDelDia(hoy, vacio(), [], id => id)).toEqual([]);
  });
});

describe('fechas locales', () => {
  it('ida y vuelta sin corrimiento de zona horaria', () => {
    expect(fechaISO(parseFechaLocal('2026-12-09'))).toBe('2026-12-09');
    expect(parseFechaLocal('2026-12-09').getDate()).toBe(9);
  });
});

describe('construirHorarioSemanal', () => {
  const conComision = {
    id: 'fis', name: 'Física I (1º Cuatr.)',
    comisiones: [{ id: 'K1', duration: '1', dias: [{ nombre: 'Miércoles', inicio: '08:00', fin: '12:00' }] }],
  } as Materia;
  const sinComisiones = { id: 'psi', name: 'Psicología' } as Materia;
  const detalles = {
    fis: { notaFinal: null, dificultad: null, comision: 'K1', horariosCustom: [], eventos: [] },
    psi: { notaFinal: null, dificultad: null, comision: null, eventos: [],
      horariosCustom: [{ id: 'h1', dia: 'Lunes (1º C)', inicio: '18:00', fin: '20:00', duracion: '1º Cuatrimestre' }] },
  };

  it('ubica la comisión elegida y filtra por cuatrimestre', () => {
    expect(construirHorarioSemanal([conComision], detalles, '1').Miércoles).toEqual([
      { id: 'fis-Miércoles', materiaId: 'fis', materia: 'Física I', dia: 'Miércoles', inicio: '08:00', fin: '12:00', comision: 'K1', cuatrimestre: '1' },
    ]);
    expect(construirHorarioSemanal([conComision], detalles, '2').Miércoles).toEqual([]);
  });

  it('una anual con horario distinto por cuatrimestre muestra cada bloque en el suyo', () => {
    const adr = {
      id: 'adr', name: 'Administración',
      comisiones: [{ id: 'S41', duration: 'A', dias: [
        { nombre: 'Martes', inicio: '18:00', fin: '20:00' },
        { nombre: 'Viernes (1°C)', inicio: '20:30', fin: '23:00' },
        { nombre: 'Viernes (2°C)', inicio: '21:00', fin: '23:30' },
      ] }],
    } as Materia;
    const d = { adr: { notaFinal: null, dificultad: null, comision: 'S41', horariosCustom: [], eventos: [] } };
    expect(construirHorarioSemanal([adr], d, '1').Viernes.map(b => b.inicio)).toEqual(['20:30']);
    expect(construirHorarioSemanal([adr], d, '2').Viernes.map(b => b.inicio)).toEqual(['21:00']);
    expect(construirHorarioSemanal([adr], d, '2').Martes.map(b => b.inicio)).toEqual(['18:00']);
  });

  it('usa los horarios cargados a mano cuando la materia no tiene comisiones', () => {
    const lunes = construirHorarioSemanal([sinComisiones], detalles, '1').Lunes;
    expect(lunes.map(b => [b.materia, b.inicio, b.comision, b.cuatrimestre])).toEqual([['Psicología', '18:00', null, '1']]);
  });
});
