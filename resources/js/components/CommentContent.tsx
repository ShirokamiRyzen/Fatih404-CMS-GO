import React, { useState } from 'react';
import ImageLightbox, { type LightboxImage } from '@/components/ImageLightbox';

const URL_REGEX = /(https?:\/\/[^\s<>"']+)/gi;

function isImageOrGifUrl(url: string): boolean {
    try {
        const parsed = new URL(url);
        const path = parsed.pathname.toLowerCase();
        if (/\.(gif|png|jpe?g|webp|avif)$/i.test(path)) return true;
        if (parsed.hostname.includes('giphy.com') && path.includes('/media/')) return true;
        if (parsed.hostname.includes('tenor.com') && path.endsWith('.gif')) return true;
        return false;
    } catch {
        return false;
    }
}

function isDirectVideoUrl(url: string): boolean {
    try {
        const parsed = new URL(url);
        return /\.(mp4|webm|ogg|mov)$/i.test(parsed.pathname.toLowerCase());
    } catch {
        return false;
    }
}

function getYoutubeEmbedUrl(url: string): string | null {
    try {
        const parsed = new URL(url);
        const host = parsed.hostname.replace(/^www\./, '');
        if (host === 'youtu.be') {
            const id = parsed.pathname.slice(1).split('/')[0];
            return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
        }
        if (host === 'youtube.com' || host === 'm.youtube.com') {
            if (parsed.pathname === '/watch') {
                const id = parsed.searchParams.get('v');
                return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
            }
            if (parsed.pathname.startsWith('/shorts/')) {
                const id = parsed.pathname.split('/')[2];
                return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
            }
        }
        return null;
    } catch {
        return null;
    }
}

export default function CommentContent({
    body,
    onImageClick,
}: {
    body: string;
    onImageClick?: (image: LightboxImage) => void;
}) {
    const [localPreview, setLocalPreview] = useState<LightboxImage | null>(null);
    const embeds: Array<{ type: 'image' | 'video' | 'youtube'; url: string }> = [];
    const seenEmbeds = new Set<string>();

    function handleOpenImage(url: string) {
        const payload: LightboxImage = { src: url, alt: 'Embedded media' };
        if (onImageClick) {
            onImageClick(payload);
        } else {
            setLocalPreview(payload);
        }
    }

    const lines = body.split('\n');

    return (
        <div className="space-y-3">
            <div className="text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap break-words">
                {lines.map((line, lineIdx) => {
                    const parts = line.split(URL_REGEX);
                    return (
                        <React.Fragment key={lineIdx}>
                            {parts.map((part, idx) => {
                                if (!part) return null;
                                if (part.match(/^https?:\/\//i)) {
                                    const yt = getYoutubeEmbedUrl(part);
                                    if (yt && !seenEmbeds.has(yt)) {
                                        seenEmbeds.add(yt);
                                        embeds.push({ type: 'youtube', url: yt });
                                    } else if (isImageOrGifUrl(part) && !seenEmbeds.has(part)) {
                                        seenEmbeds.add(part);
                                        embeds.push({ type: 'image', url: part });
                                    } else if (isDirectVideoUrl(part) && !seenEmbeds.has(part)) {
                                        seenEmbeds.add(part);
                                        embeds.push({ type: 'video', url: part });
                                    }

                                    return (
                                        <a
                                            key={idx}
                                            href={part}
                                            target="_blank"
                                            rel="noopener noreferrer nofollow"
                                            className="rounded px-1 py-0.5 font-medium text-blue-600 dark:text-blue-400 bg-blue-500/10 hover:bg-blue-500/20 underline underline-offset-2 transition-colors break-all"
                                        >
                                            {part}
                                        </a>
                                    );
                                }
                                return <React.Fragment key={idx}>{part}</React.Fragment>;
                            })}
                            {lineIdx < lines.length - 1 && '\n'}
                        </React.Fragment>
                    );
                })}
            </div>

            {embeds.length > 0 && (
                <div className="grid gap-2.5 pt-1">
                    {embeds.map((embed) => {
                        if (embed.type === 'image') {
                            return (
                                <button
                                    key={embed.url}
                                    type="button"
                                    onClick={() => handleOpenImage(embed.url)}
                                    aria-label="View full embedded image"
                                    className="group block w-fit max-w-full rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-zoom-in"
                                >
                                    <img
                                        src={embed.url}
                                        alt="Embedded media"
                                        loading="lazy"
                                        className="max-h-72 rounded-lg border border-border object-contain bg-muted/30 transition-opacity group-hover:opacity-95"
                                    />
                                </button>
                            );
                        }
                        if (embed.type === 'video') {
                            return (
                                <video
                                    key={embed.url}
                                    src={embed.url}
                                    controls
                                    playsInline
                                    className="max-h-72 w-full max-w-md rounded-lg border border-border bg-black"
                                />
                            );
                        }
                        return (
                            <iframe
                                key={embed.url}
                                src={embed.url}
                                title="Embedded YouTube video"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                                className="aspect-video w-full max-w-md rounded-lg border border-border"
                            />
                        );
                    })}
                </div>
            )}

            {!onImageClick && <ImageLightbox image={localPreview} onClose={() => setLocalPreview(null)} />}
        </div>
    );
}
