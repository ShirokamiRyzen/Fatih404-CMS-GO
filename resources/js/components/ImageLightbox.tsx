import { ExternalLink, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect } from 'react';

export interface LightboxImage {
    src: string;
    alt?: string;
    caption?: string;
}

export default function ImageLightbox({ image, onClose }: { image: LightboxImage | null; onClose: () => void }) {
    useEffect(() => {
        if (!image) return;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        function handleKeyDown(e: KeyboardEvent) {
            if (e.key === 'Escape') {
                onClose();
            }
        }

        window.addEventListener('keydown', handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', handleKeyDown);
        };
    }, [image, onClose]);

    const captionText = image?.caption || image?.alt;

    return (
        <AnimatePresence>
            {image && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    role="dialog"
                    aria-modal="true"
                    aria-label={image.alt || 'Image preview'}
                    onClick={onClose}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 backdrop-blur-sm p-4 sm:p-8"
                >
                    <div
                        className="fixed top-4 right-4 z-10 flex items-center gap-2"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <a
                            href={image.src}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Open original image"
                            title="Open original image"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                        >
                            <ExternalLink className="h-4 w-4" />
                        </a>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Close preview"
                            title="Close preview"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                        >
                            <X className="h-4 w-4" />
                        </button>
                    </div>

                    <motion.div
                        initial={{ scale: 0.96, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        exit={{ scale: 0.96, opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        onClick={(e) => e.stopPropagation()}
                        className="relative flex max-h-full max-w-full flex-col items-center gap-3"
                    >
                        <img
                            src={image.src}
                            alt={image.alt || ''}
                            className="max-h-[85vh] max-w-[92vw] w-auto h-auto rounded-lg object-contain shadow-2xl select-none"
                        />
                        {captionText && (
                            <p className="text-center text-xs sm:text-sm text-white/80 max-w-2xl px-2">{captionText}</p>
                        )}
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
