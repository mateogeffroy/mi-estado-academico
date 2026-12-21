'use client';

import { motion } from 'framer-motion';

// Se vuelve a montar en cada navegación (a diferencia del layout), así que
// es el lugar para la transición de entrada del contenido. La sidebar vive
// en LayoutClient, fuera de acá, y no se mueve.
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.2, 0.7, 0.2, 1] }}
    >
      {children}
    </motion.div>
  );
}
