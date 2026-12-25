import { Moon, Sun } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

export default function ThemeToggle() {
    const [dark, setDark] = useState(false);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setDark(document.documentElement.classList.contains('dark'));
        setMounted(true);
    }, []);

    function toggle() {
        const next = !dark;
        setDark(next);
        document.documentElement.classList.toggle('dark', next);
        try {
            localStorage.setItem('theme', next ? 'dark' : 'light');
        } catch {
            // Ignore storage errors in restricted environments.
        }
    }

    return (
        <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggle}
            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="relative overflow-hidden"
        >
            <AnimatePresence mode="wait" initial={false}>
                {mounted && dark ? (
                    <motion.span
                        key="sun"
                        initial={{ rotate: -60, opacity: 0, scale: 0.7 }}
                        animate={{ rotate: 0, opacity: 1, scale: 1 }}
                        exit={{ rotate: 60, opacity: 0, scale: 0.7 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        className="inline-flex"
                    >
                        <Sun className="h-4 w-4" />
                    </motion.span>
                ) : (
                    <motion.span
                        key="moon"
                        initial={{ rotate: 60, opacity: 0, scale: 0.7 }}
                        animate={{ rotate: 0, opacity: 1, scale: 1 }}
                        exit={{ rotate: -60, opacity: 0, scale: 0.7 }}
                        transition={{ duration: 0.18, ease: 'easeOut' }}
                        className="inline-flex"
                    >
                        <Moon className="h-4 w-4" />
                    </motion.span>
                )}
            </AnimatePresence>
        </Button>
    );
}
