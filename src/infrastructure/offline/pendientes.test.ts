import { describe, expect, it } from 'vitest';
import { aplicarAEventos, aplicarAProgreso, Pendiente, sumar } from './pendientes';
import { detalleVacio, EventoAcademico } from '../../domain/entities/Progreso';

const { eventos: _, ...detalle } = detalleVacio();
const evento: EventoAcademico = { id: 'e1', materiaId: 'M1', nombre: 'Parcial 1', tipo: 'parcial', fecha: '2027-04-10', hora: null, nota: null };

describe('sumar', () => {
  it('queda un solo cambio por materia: el último', () => {
    let l: Pendiente[] = [];
    l = sumar(l, { tipo: 'materia', id: 'M1', estado: 'cursando', detalle });
    l = sumar(l, { tipo: 'materia', id: 'M2', estado: 'cursada', detalle });
    l = sumar(l, { tipo: 'materia', id: 'M1', estado: 'aprobada', detalle: { ...detalle, notaFinal: 8 } });
    expect(l).toHaveLength(2);
    expect(l.find(p => p.id === 'M1')).toMatchObject({ estado: 'aprobada', detalle: { notaFinal: 8 } });
  });

  it('"marcar todas" sobre una materia ya cambiada conserva su detalle', () => {
    const l = sumar(sumar([], { tipo: 'materia', id: 'M1', estado: 'cursada', detalle: { ...detalle, comision: 'S31' } }), { tipo: 'aprobada', id: 'M1' });
    expect(l).toEqual([{ tipo: 'materia', id: 'M1', estado: 'aprobada', detalle: { ...detalle, comision: 'S31' } }]);
  });

  it('un evento creado y borrado sin conexión no deja nada', () => {
    expect(sumar(sumar([], { tipo: 'evento-crear', id: 'e1', evento }), { tipo: 'evento-borrar', id: 'e1' })).toEqual([]);
  });

  it('cambiar un evento creado sin conexión lo crea ya cambiado', () => {
    const l = sumar(sumar([], { tipo: 'evento-crear', id: 'e1', evento }), { tipo: 'evento-cambiar', id: 'e1', cambios: { nota: 9 } });
    expect(l).toEqual([{ tipo: 'evento-crear', id: 'e1', evento: { ...evento, nota: 9 } }]);
  });

  it('dos cambios a un evento de la base se juntan; borrarlo después gana', () => {
    let l = sumar(sumar([], { tipo: 'evento-cambiar', id: 'e1', cambios: { nota: 9 } }), { tipo: 'evento-cambiar', id: 'e1', cambios: { hora: '10:00' } });
    expect(l).toEqual([{ tipo: 'evento-cambiar', id: 'e1', cambios: { nota: 9, hora: '10:00' } }]);
    l = sumar(l, { tipo: 'evento-borrar', id: 'e1' });
    expect(l).toEqual([{ tipo: 'evento-borrar', id: 'e1' }]);
  });
});

describe('aplicar a la copia', () => {
  it('lo pendiente pisa la copia solo en las cosas que se cambiaron', () => {
    const copia = { materias: { M1: 'cursando' as const, M2: 'cursada' as const }, detalles: {} };
    const r = aplicarAProgreso(copia, [{ tipo: 'materia', id: 'M1', estado: 'aprobada', detalle }]);
    expect(r.materias).toEqual({ M1: 'aprobada', M2: 'cursada' });
  });

  it('eventos: crear, cambiar y borrar', () => {
    const otro = { ...evento, id: 'e2' };
    const r = aplicarAEventos([evento], [
      { tipo: 'evento-crear', id: 'e2', evento: otro },
      { tipo: 'evento-cambiar', id: 'e2', cambios: { nota: 7 } },
      { tipo: 'evento-borrar', id: 'e1' },
    ]);
    expect(r).toEqual([{ ...otro, nota: 7 }]);
  });
});
