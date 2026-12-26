import { Link, router, usePage } from '@inertiajs/react';
import {
    Bot,
    ExternalLink,
    FileText,
    FolderOpen,
    Hash,
    LayoutDashboard,
    LogOut,
    Menu,
    MessageSquare,
    PenLine,
    UserCircle,
    Users,
    X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { ComponentType, ReactNode } from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import PageTransition from '@/components/PageTransition';
import ThemeToggle from '@/components/ThemeToggle';
import UserAvatar from '@/components/UserAvatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';

interface NavItem {
    label: string;
    href: string;
    icon: ComponentType<{ className?: string }>;
    exact?: boolean;
}

interface NavGroup {
    title: string;
    items: NavItem[];
}

let savedSidebarScrollTop = 0;

export default function StudioLayout({
    title,
    actions,
    children,
}: {
    title: string;
    actions?: ReactNode;
    children: ReactNode;
}) {
    const page = usePage<SharedProps>();
    const { auth, name } = page.props;
    const user = auth.user!;
    const currentUrl = page.url.split('?')[0];
    const [mobileOpen, setMobileOpen] = useState(false);
    const desktopNavRef = useRef<HTMLElement>(null);

    useLayoutEffect(() => {
        if (desktopNavRef.current) {
            desktopNavRef.current.scrollTop = savedSidebarScrollTop;
        }
    }, []);

    useEffect(() => {
        setMobileOpen(false);
    }, [page.url]);

    const navGroups: NavGroup[] = [
        {
            title: 'Workspace',
            items: [{ label: 'Overview', href: '/studio', icon: LayoutDashboard, exact: true }],
        },
        {
            title: 'Content',
            items: [
                { label: 'Posts', href: '/studio/posts', icon: FileText },
                { label: 'Comments', href: '/studio/comments', icon: MessageSquare },
            ],
        },
        ...(user.role === 'admin'
            ? [
                  {
                      title: 'Management',
                      items: [
                          { label: 'Categories', href: '/studio/categories', icon: FolderOpen },
                          { label: 'Topics', href: '/studio/tags', icon: Hash },
                          { label: 'Accounts', href: '/studio/users', icon: Users },
                      ],
                  },
              ]
            : []),
        {
            title: 'Settings',
            items: [
                { label: 'API & MCP', href: '/studio/api-mcp', icon: Bot },
                { label: 'Profile', href: '/studio/profile', icon: UserCircle },
            ],
        },
    ];

    function handleLogout() {
        router.post('/logout');
    }

    const sidebarContent = (isMobile = false) => (
        <>
            <div className="flex h-16 items-center justify-between px-5 border-b border-border shrink-0">
                <Link href="/studio" className="flex items-center gap-2.5 group">
                    <img
                        src="/app-icon.png"
                        alt={name || 'Studio'}
                        className="h-7 w-7 rounded-md object-cover transition-transform duration-200 group-hover:scale-105"
                    />
                    <span className="font-serif text-lg tracking-tight">{name || 'Studio'}</span>
                </Link>
                <div className="flex items-center gap-1">
                    <Link
                        href="/"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                        title="View Public Blog"
                    >
                        <ExternalLink className="h-4 w-4" />
                    </Link>
                    {isMobile && (
                        <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => setMobileOpen(false)}
                            aria-label="Close sidebar"
                        >
                            <X className="h-4 w-4" />
                        </Button>
                    )}
                </div>
            </div>

            <div className="p-3 shrink-0">
                <Button asChild className="w-full justify-start" size="sm">
                    <Link href="/studio/posts/create">
                        <PenLine className="h-4 w-4" />
                        New Article
                    </Link>
                </Button>
            </div>

            <nav
                ref={isMobile ? undefined : desktopNavRef}
                onScroll={
                    isMobile
                        ? undefined
                        : (e) => {
                              savedSidebarScrollTop = e.currentTarget.scrollTop;
                          }
                }
                className="flex-1 px-3 py-1 space-y-4 overflow-y-auto"
            >
                {navGroups.map((group) => (
                    <div key={group.title} className="space-y-1">
                        <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground/80">
                            {group.title}
                        </p>
                        <div className="space-y-0.5">
                            {group.items.map((item) => {
                                const active = item.exact ? currentUrl === item.href : currentUrl.startsWith(item.href);
                                const Icon = item.icon;
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className={cn(
                                            'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-all duration-150',
                                            active
                                                ? 'bg-primary text-primary-foreground shadow-xs'
                                                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                                        )}
                                    >
                                        <Icon className="h-4 w-4 shrink-0" />
                                        {item.label}
                                    </Link>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </nav>

            <div className="border-t border-border p-4 flex items-center justify-between gap-2 shrink-0">
                <Link href="/studio/profile" className="flex items-center gap-2.5 min-w-0 group">
                    <UserAvatar src={user.avatar} name={user.name} size="sm" />
                    <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-medium group-hover:underline">{user.name}</p>
                            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 capitalize">
                                {user.role}
                            </Badge>
                        </div>
                        <p className="truncate text-xs text-muted-foreground">@{user.username}</p>
                    </div>
                </Link>
                <Button variant="ghost" size="icon" onClick={handleLogout} title="Sign out">
                    <LogOut className="h-4 w-4" />
                </Button>
            </div>
        </>
    );

    return (
        <div className="min-h-screen bg-background text-foreground flex overflow-x-clip transition-colors duration-200">
            {/* Desktop Sidebar */}
            <aside className="hidden md:flex md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:flex-col border-r border-border bg-card overflow-hidden transition-colors duration-200">
                {sidebarContent(false)}
            </aside>

            {/* Mobile Slide-Over Sidebar Drawer */}
            <AnimatePresence>
                {mobileOpen && (
                    <div className="fixed inset-0 z-50 md:hidden">
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
                            onClick={() => setMobileOpen(false)}
                        />
                        <motion.aside
                            initial={{ x: '-100%' }}
                            animate={{ x: 0 }}
                            exit={{ x: '-100%' }}
                            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                            className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-border bg-card shadow-xl"
                        >
                            {sidebarContent(true)}
                        </motion.aside>
                    </div>
                )}
            </AnimatePresence>

            <div className="flex-1 min-w-0 flex flex-col">
                <header className="sticky top-0 z-30 h-16 border-b border-border bg-card/80 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-3 transition-colors duration-200">
                    <div className="flex items-center gap-2.5 min-w-0">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="md:hidden h-9 w-9 shrink-0"
                            onClick={() => setMobileOpen(true)}
                            aria-label="Open menu"
                        >
                            <Menu className="h-5 w-5" />
                        </Button>
                        <h1 className="text-base sm:text-lg font-semibold tracking-tight truncate">{title}</h1>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        <ThemeToggle />
                        {actions}
                    </div>
                </header>

                <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto min-w-0">
                    <PageTransition className="space-y-6 min-w-0">{children}</PageTransition>
                </main>
            </div>
        </div>
    );
}
