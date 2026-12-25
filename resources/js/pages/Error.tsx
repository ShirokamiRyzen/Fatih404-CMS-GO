import { Head, Link } from '@inertiajs/react';
import { AlertTriangle, ArrowLeft, FileQuestion, Home, Lock, ServerCrash, ShieldAlert, Timer, Wrench } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import PublicLayout from '@/layouts/PublicLayout';

interface Props {
    error: {
        status: number;
        message: string;
    };
}

interface ErrorMeta {
    title: string;
    description: string;
    icon: LucideIcon;
}

const ERROR_META: Record<number, ErrorMeta> = {
    401: {
        title: 'Authentication Required',
        description: 'You need to sign in before accessing this resource.',
        icon: Lock,
    },
    403: {
        title: 'Access Denied',
        description: 'You do not have permission to view or modify this resource.',
        icon: ShieldAlert,
    },
    404: {
        title: 'Page Not Found',
        description: 'The article or page you are looking for may have been moved, unpublished, or deleted.',
        icon: FileQuestion,
    },
    419: {
        title: 'Session Expired',
        description: 'Your session timed out. Refresh the page or sign in again to continue.',
        icon: Timer,
    },
    429: {
        title: 'Too Many Requests',
        description: 'You have sent too many requests in a short period. Please wait a moment and try again.',
        icon: AlertTriangle,
    },
    500: {
        title: 'Internal Server Error',
        description: 'Something went wrong on our side while processing your request.',
        icon: ServerCrash,
    },
    503: {
        title: 'Service Unavailable',
        description: 'The site is temporarily undergoing maintenance. Please check back shortly.',
        icon: Wrench,
    },
};

export default function Error({ error }: Props) {
    const status = error?.status || 500;
    const meta = ERROR_META[status] ?? {
        title: 'Unexpected Error',
        description: error?.message || 'An unexpected error occurred while processing your request.',
        icon: AlertTriangle,
    };
    const Icon = meta.icon;

    return (
        <PublicLayout>
            <Head title={`${status} — ${meta.title}`} />

            <section className="mx-auto flex max-w-2xl flex-col items-center justify-center px-4 py-20 sm:py-28 text-center">
                <div className="w-full rounded-2xl border border-border bg-card p-8 sm:p-12 shadow-xs space-y-6">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-muted/60 text-foreground">
                        <Icon className="h-6 w-6" />
                    </div>

                    <div className="space-y-2.5">
                        <Badge variant="secondary" className="font-mono text-xs px-2.5 py-0.5">
                            HTTP {status}
                        </Badge>
                        <h1 className="font-serif text-3xl sm:text-4xl tracking-tight text-foreground">
                            {meta.title}
                        </h1>
                        <p className="mx-auto max-w-md text-sm sm:text-base text-muted-foreground leading-relaxed">
                            {meta.description}
                        </p>
                        {error?.message && error.message !== meta.title && error.message !== meta.description && (
                            <p className="mx-auto max-w-md rounded-lg border border-border bg-muted/50 px-3 py-2 font-mono text-xs text-muted-foreground">
                                {error.message}
                            </p>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                        <Button asChild size="sm">
                            <Link href="/">
                                <Home className="h-4 w-4" />
                                Back to Articles
                            </Link>
                        </Button>

                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                                if (typeof window !== 'undefined') {
                                    window.history.back();
                                }
                            }}
                        >
                            <ArrowLeft className="h-4 w-4" />
                            Go Back
                        </Button>

                        {(status === 401 || status === 403) && (
                            <Button asChild variant="secondary" size="sm">
                                <Link href="/login">Sign in</Link>
                            </Button>
                        )}
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
