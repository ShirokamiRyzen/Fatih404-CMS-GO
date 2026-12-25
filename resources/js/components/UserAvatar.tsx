import { cn } from '@/lib/utils';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const SIZE_CLASSES: Record<AvatarSize, string> = {
    xs: 'h-5 w-5 text-[10px]',
    sm: 'h-7 w-7 text-[11px]',
    md: 'h-9 w-9 text-xs',
    lg: 'h-12 w-12 text-sm',
    xl: 'h-20 w-20 text-lg',
};

function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function UserAvatar({
    src,
    name,
    size = 'sm',
    className,
}: {
    src?: string | null;
    name: string;
    size?: AvatarSize;
    className?: string;
}) {
    if (src) {
        return (
            <img
                src={src}
                alt={name}
                className={cn('rounded-full object-cover border border-border shrink-0 bg-muted', SIZE_CLASSES[size], className)}
            />
        );
    }

    return (
        <span
            aria-label={name}
            className={cn(
                'inline-flex items-center justify-center rounded-full bg-muted text-muted-foreground font-semibold border border-border shrink-0 select-none',
                SIZE_CLASSES[size],
                className,
            )}
        >
            {getInitials(name)}
        </span>
    );
}
