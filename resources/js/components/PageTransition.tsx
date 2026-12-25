import { usePage } from '@inertiajs/react';
import { motion, useReducedMotion } from 'motion/react';
import type { ReactNode } from 'react';

export default function PageTransition({ children, className }: { children: ReactNode; className?: string }) {
    const { url } = usePage();
    const reduceMotion = useReducedMotion();

    return (
        <motion.div
            key={url.split('?')[0]}
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className={className}
        >
            {children}
        </motion.div>
    );
}
