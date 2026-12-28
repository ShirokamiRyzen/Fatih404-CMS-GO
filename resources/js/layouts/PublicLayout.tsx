import { Link, usePage } from '@inertiajs/react';
import { PenLine } from 'lucide-react';
import type { ReactNode } from 'react';
import HeaderSearchBox from '@/components/HeaderSearchBox';
import PageTransition from '@/components/PageTransition';
import ThemeToggle from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';
import type { SharedProps } from '@/types';

export default function PublicLayout({ children }: { children: ReactNode }) {
    const { auth, name } = usePage<SharedProps>().props;
    const user = auth?.user;

    return (
        <div className="min-h-screen flex flex-col bg-background text-foreground overflow-x-clip transition-colors duration-200">
            <header className="sticky top-0 z-30 border-b border-border bg-white/75 dark:bg-[#12161f]/75 shadow-xs backdrop-blur-md supports-[backdrop-filter]:bg-white/70 dark:supports-[backdrop-filter]:bg-[#12161f]/70 transition-colors duration-200">
                <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center justify-between gap-3 px-3 sm:px-6 lg:px-10">
                    <div className="flex items-center gap-3 sm:gap-5 flex-1 min-w-0">
                        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
                            <img
                                src="/app-icon.png"
                                alt={name || 'Editorial'}
                                className="h-7 w-7 rounded-md object-cover transition-transform duration-200 group-hover:scale-105"
                            />
                            <span className="hidden sm:inline font-serif text-lg sm:text-xl tracking-tight text-foreground">
                                {name || 'Editorial'}
                            </span>
                        </Link>

                        <HeaderSearchBox />
                    </div>

                    <nav className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                        <ThemeToggle />
                        {user ? (
                            <Button asChild size="sm" variant="default">
                                <Link href="/studio">
                                    <PenLine className="h-3.5 w-3.5" />
                                    Studio
                                </Link>
                            </Button>
                        ) : (
                            <Button asChild size="sm" variant="outline">
                                <Link href="/login">Sign in</Link>
                            </Button>
                        )}
                    </nav>
                </div>
            </header>

            <main className="flex-1 min-w-0">
                <PageTransition>{children}</PageTransition>
            </main>

            <footer className="border-t border-border bg-white dark:bg-[#12161f] py-8 mt-16 transition-colors duration-200">
                <div className="mx-auto flex max-w-7xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-10 text-xs text-muted-foreground">
                    <span>{name || 'Editorial'} — Minimalist Publishing</span>
                    <span>Built with Laravel for Go &amp; shadcn/ui</span>
                </div>
            </footer>
        </div>
    );
}
