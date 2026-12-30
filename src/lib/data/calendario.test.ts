import { describe, it, expect } from 'vitest';
import { anioDelCuatri, anioLectivo, cuatriParaArmar, getCuatrimestreActual } from './calendario';

const f = (y: number, m: number) => new Date(y, m - 1, 15);

describe('cuatrimestres de UTN-FRLP', () => {
  it('1º de abril a julio, 2º de agosto a marzo', () => {
    expect([3, 4, 7, 8, 12, 1].map(m => getCuatrimestreActual(f(2026, m)))).toEqual(['2', '1', '1', '2', '2', '2']);
  });
  it('enero a marzo pertenece al año lectivo anterior', () => {
    expect(anioLectivo(f(2027, 2))).toBe(2026);
    expect(anioLectivo(f(2026, 12))).toBe(2026);
  });
  it('en el receso se arma el 1º del año que viene', () => {
    expect(cuatriParaArmar(f(2026, 12))).toBe('1');
    expect(anioDelCuatri('1', f(2026, 12))).toBe(2027);
    expect(anioDelCuatri('2', f(2027, 2))).toBe(2027);
  });
  it('durante el año, el cuatrimestre en curso o el próximo', () => {
    expect(cuatriParaArmar(f(2026, 5))).toBe('1');
    expect(anioDelCuatri('2', f(2026, 5))).toBe(2026);
    expect(anioDelCuatri('1', f(2026, 9))).toBe(2027);
  });
});
