// Forma del catálogo tal como se guarda en la base (tabla planes, columna
// datos) y como lo sirve /api/catalogo.
import { CareerInfo, Materia } from '../../domain/entities/Materia';

export interface PlanDatos {
  careerInfo: CareerInfo;
  SUBJECTS: Materia[];
  ELECTIVAS: Record<number, Materia[]>;
}

export interface Universidad { id: string; nombre: string; sigla: string }
export interface Facultad { id: string; universidad_id: string; nombre: string; ciudad: string | null; apodos: string[] }
export interface PlanResumen { id: string; facultad_id: string; nombre: string; nombre_corto: string; anio_plan: number | null; version: string }

// Solo planes publicados.
export interface Indice { universidades: Universidad[]; facultades: Facultad[]; planes: PlanResumen[] }
