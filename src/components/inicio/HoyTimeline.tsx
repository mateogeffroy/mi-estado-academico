'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ItemAgenda } from '../../domain/services/agenda';
import { ETIQUETA_TIPO } from '../../domain/services/eventos';

interface HoyTimelineProps {
  items: ItemAgenda[];
  inhabil?: { motivo: string } | null;
  vacio: React.ReactNode;
}

export default function HoyTimeline({ items, inhabil, vacio }: HoyTimelineProps) {
  return (
    <div className="hoy">
      {inhabil && <p className="hoy-inhabil">{inhabil.motivo}</p>}
      {items.length === 0 ? (
        <div className="vacio">{vacio}</div>
      ) : (
        <ol className="hoy-lista">
          {items.map((it, i) => (
            <motion.li
              key={`${it.kind}-${it.materiaId}-${it.inicio}-${i}`}
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.04, duration: 0.2 }}
              className={`hoy-item ${it.estado}`}
            >
              <span className="hoy-hora num">{it.inicio ?? 'Todo el día'}</span>
              <Link href={`/materia/${it.materiaId}`} className={`hoy-bloque${it.kind === 'evento' ? ' evento' : ` c-${it.cuatrimestre}`}`}>
                {it.estado === 'ahora' && <span className="hoy-ahora">Ahora</span>}
                <span className="hoy-titulo">{it.titulo}</span>
                <span className="hoy-detalle">
                  {it.kind === 'clase' ? <span className="num">{it.inicio}–{it.fin}</span> : ETIQUETA_TIPO[it.tipo ?? 'otro']}
                </span>
              </Link>
            </motion.li>
          ))}
        </ol>
      )}
    </div>
  );
}
