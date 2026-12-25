import { router } from '@inertiajs/react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type ToastVariant = 'default' | 'success' | 'error';

export interface ToastInput {
    title: string;
    description?: string;
    variant?: ToastVariant;
    duration?: number;
}

interface ToastItem extends ToastInput {
    id: number;
    variant: ToastVariant;
}

interface ToastContextValue {
    toast: (input: ToastInput) => number;
    success: (title: string, description?: string) => number;
    error: (title: string, description?: string) => number;
    info: (title: string, description?: string) => number;
    dismiss: (id: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children, initialStatus }: { children: ReactNode; initialStatus?: string }) {
    const [toasts, setToasts] = useState<ToastItem[]>([]);
    const nextIdRef = useRef(1);
    const lastFlashRef = useRef<{ key: string; at: number } | null>(null);
    const initialShownRef = useRef(false);

    const dismiss = useCallback((id: number) => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
    }, []);

    const toast = useCallback(
        (input: ToastInput) => {
            const id = nextIdRef.current++;
            const variant: ToastVariant = input.variant ?? 'default';
            const duration = input.duration ?? 4000;

            setToasts((prev) => [...prev.slice(-4), { ...input, id, variant }]);

            if (duration > 0 && typeof window !== 'undefined') {
                window.setTimeout(() => {
                    dismiss(id);
                }, duration);
            }

            return id;
        },
        [dismiss],
    );

    const success = useCallback(
        (title: string, description?: string) => toast({ title, description, variant: 'success' }),
        [toast],
    );

    const error = useCallback(
        (title: string, description?: string) => toast({ title, description, variant: 'error' }),
        [toast],
    );

    const info = useCallback(
        (title: string, description?: string) => toast({ title, description, variant: 'default' }),
        [toast],
    );

    const emitDeduped = useCallback(
        (variant: ToastVariant, message: string) => {
            const trimmed = message.trim();
            if (!trimmed) return;

            const key = `${variant}:${trimmed}`;
            const now = Date.now();
            if (lastFlashRef.current && lastFlashRef.current.key === key && now - lastFlashRef.current.at < 1000) {
                return;
            }
            lastFlashRef.current = { key, at: now };
            toast({ title: trimmed, variant });
        },
        [toast],
    );

    useEffect(() => {
        if (!initialShownRef.current && initialStatus) {
            initialShownRef.current = true;
            emitDeduped('success', initialStatus);
        }
    }, [initialStatus, emitDeduped]);

    useEffect(() => {
        return router.on('success', (event) => {
            const page = event.detail.page as {
                flash?: Record<string, unknown>;
                props?: Record<string, unknown>;
            };
            const flashStatus =
                typeof page.flash?.status === 'string'
                    ? page.flash.status
                    : typeof page.props?.status === 'string'
                      ? page.props.status
                      : null;
            const flashError = typeof page.flash?.error === 'string' ? page.flash.error : null;

            if (flashStatus) {
                emitDeduped('success', flashStatus);
            }
            if (flashError) {
                emitDeduped('error', flashError);
            }
        });
    }, [emitDeduped]);

    return (
        <ToastContext.Provider value={{ toast, success, error, info, dismiss }}>
            {children}
            <div
                aria-live="polite"
                className="fixed bottom-4 right-4 z-[100] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2 pointer-events-none"
            >
                <AnimatePresence initial={false}>
                    {toasts.map((item) => (
                        <motion.div
                            key={item.id}
                            layout
                            initial={{ opacity: 0, y: 16, scale: 0.96 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 8, scale: 0.96 }}
                            transition={{ duration: 0.18, ease: 'easeOut' }}
                            className={cn(
                                'pointer-events-auto flex items-start gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-lg',
                                item.variant === 'error' && 'border-destructive/40',
                                item.variant === 'success' && 'border-emerald-500/30',
                            )}
                        >
                            {item.variant === 'success' && (
                                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                            )}
                            {item.variant === 'error' && (
                                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                            )}
                            {item.variant === 'default' && (
                                <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                            )}

                            <div className="min-w-0 flex-1 space-y-0.5">
                                <p className="text-sm font-medium leading-snug">{item.title}</p>
                                {item.description && (
                                    <p className="text-xs text-muted-foreground leading-relaxed">{item.description}</p>
                                )}
                            </div>

                            <button
                                type="button"
                                onClick={() => dismiss(item.id)}
                                className="rounded-sm p-0.5 text-muted-foreground transition-colors hover:text-foreground"
                                aria-label="Dismiss notification"
                            >
                                <X className="h-3.5 w-3.5" />
                            </button>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>
        </ToastContext.Provider>
    );
}

export function useToast(): ToastContextValue {
    const ctx = useContext(ToastContext);
    if (!ctx) {
        throw new Error('useToast must be used within ToastProvider');
    }
    return ctx;
}
