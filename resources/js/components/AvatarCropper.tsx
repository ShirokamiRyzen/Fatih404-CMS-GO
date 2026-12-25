import { ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';

const VIEWPORT_SIZE = 280;
const OUTPUT_SIZE = 400;

export default function AvatarCropper({
    file,
    open,
    onClose,
    onConfirm,
}: {
    file: File | null;
    open: boolean;
    onClose: () => void;
    onConfirm: (croppedFile: File) => void;
}) {
    const [imageUrl, setImageUrl] = useState<string | null>(null);
    const [natural, setNatural] = useState<{ w: number; h: number }>({ w: 1, h: 1 });
    const [zoom, setZoom] = useState(1);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const [processing, setProcessing] = useState(false);

    const dragRef = useRef<{ active: boolean; startX: number; startY: number; origX: number; origY: number }>({
        active: false,
        startX: 0,
        startY: 0,
        origX: 0,
        origY: 0,
    });
    const imgRef = useRef<HTMLImageElement | null>(null);

    useEffect(() => {
        if (!file) {
            setImageUrl(null);
            return;
        }
        const url = URL.createObjectURL(file);
        setImageUrl(url);
        setZoom(1);
        setOffset({ x: 0, y: 0 });
        return () => URL.revokeObjectURL(url);
    }, [file]);

    const baseScale = Math.max(VIEWPORT_SIZE / natural.w, VIEWPORT_SIZE / natural.h);
    const effectiveScale = baseScale * zoom;

    function clampOffset(x: number, y: number, scale: number) {
        const halfW = (natural.w * scale - VIEWPORT_SIZE) / 2;
        const halfH = (natural.h * scale - VIEWPORT_SIZE) / 2;
        return {
            x: Math.max(-halfW, Math.min(halfW, x)),
            y: Math.max(-halfH, Math.min(halfH, y)),
        };
    }

    function handlePointerDown(e: React.PointerEvent) {
        e.currentTarget.setPointerCapture(e.pointerId);
        dragRef.current = {
            active: true,
            startX: e.clientX,
            startY: e.clientY,
            origX: offset.x,
            origY: offset.y,
        };
    }

    function handlePointerMove(e: React.PointerEvent) {
        if (!dragRef.current.active) return;
        const dx = e.clientX - dragRef.current.startX;
        const dy = e.clientY - dragRef.current.startY;
        setOffset(clampOffset(dragRef.current.origX + dx, dragRef.current.origY + dy, effectiveScale));
    }

    function handlePointerUp() {
        dragRef.current.active = false;
    }

    function handleZoomChange(nextZoom: number) {
        setZoom(nextZoom);
        setOffset((prev) => clampOffset(prev.x, prev.y, baseScale * nextZoom));
    }

    async function handleSave() {
        if (!imgRef.current) return;
        setProcessing(true);

        try {
            const canvas = document.createElement('canvas');
            canvas.width = OUTPUT_SIZE;
            canvas.height = OUTPUT_SIZE;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;

            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';

            const ratio = OUTPUT_SIZE / VIEWPORT_SIZE;
            const drawW = natural.w * effectiveScale * ratio;
            const drawH = natural.h * effectiveScale * ratio;
            const drawX = (OUTPUT_SIZE - drawW) / 2 + offset.x * ratio;
            const drawY = (OUTPUT_SIZE - drawH) / 2 + offset.y * ratio;

            ctx.drawImage(imgRef.current, drawX, drawY, drawW, drawH);

            const blob = await new Promise<Blob | null>((resolve) => {
                canvas.toBlob(
                    (b) => {
                        if (b) return resolve(b);
                        canvas.toBlob((jpg) => resolve(jpg), 'image/jpeg', 0.85);
                    },
                    'image/webp',
                    0.82,
                );
            });

            if (!blob) return;
            const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
            const compressed = new File([blob], `avatar.${ext}`, { type: blob.type });
            onConfirm(compressed);
        } finally {
            setProcessing(false);
        }
    }

    return (
        <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
            <DialogContent className="max-w-sm">
                <DialogHeader>
                    <DialogTitle>Crop Profile Photo (1:1)</DialogTitle>
                </DialogHeader>

                <div className="flex flex-col items-center gap-4">
                    <div
                        className="relative overflow-hidden rounded-full border-2 border-border bg-muted cursor-grab active:cursor-grabbing touch-none select-none"
                        style={{ width: VIEWPORT_SIZE, height: VIEWPORT_SIZE }}
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerCancel={handlePointerUp}
                    >
                        {imageUrl && (
                            <img
                                ref={imgRef}
                                src={imageUrl}
                                alt="Crop preview"
                                draggable={false}
                                onLoad={(e) => {
                                    const el = e.currentTarget;
                                    setNatural({ w: el.naturalWidth || 1, h: el.naturalHeight || 1 });
                                }}
                                style={{
                                    width: natural.w * effectiveScale,
                                    height: natural.h * effectiveScale,
                                    transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                                }}
                                className="absolute left-1/2 top-1/2 max-w-none pointer-events-none"
                            />
                        )}
                    </div>

                    <div className="flex items-center gap-3 w-full px-2">
                        <ZoomOut className="h-4 w-4 text-muted-foreground shrink-0" />
                        <input
                            type="range"
                            min={1}
                            max={3}
                            step={0.05}
                            value={zoom}
                            onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
                            aria-label="Zoom"
                            className="w-full accent-primary cursor-pointer"
                        />
                        <ZoomIn className="h-4 w-4 text-muted-foreground shrink-0" />
                    </div>

                    <p className="text-[11px] text-muted-foreground text-center">
                        Drag to reposition. Automatically cropped 1:1 (400×400) &amp; compressed to WebP.
                    </p>

                    <div className="flex justify-end gap-2 w-full">
                        <Button type="button" variant="outline" onClick={onClose} disabled={processing}>
                            Cancel
                        </Button>
                        <Button type="button" onClick={handleSave} disabled={processing || !imageUrl}>
                            {processing ? 'Compressing…' : 'Save Photo'}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
