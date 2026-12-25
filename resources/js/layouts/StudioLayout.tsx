import { Link, router, usePage } from '@inertiajs/react';
import {
    Bot,
    ExternalLink,
    FileText,
    FolderOpen,
    Hash,
    LayoutDashboard,
    LogOut,
    MessageSquare,
    PenLine,
    UserCircle,
    Users,
} from 'lucide-react';
import type { ReactNode } from 'react';
import PageTransition from '@/components/PageTransition';
import ThemeToggle from '@/components/ThemeToggle';
import UserAvatar from '@/components/UserAvatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types';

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
    const { auth, name, status } = page.props;
    const flashStatus = typeof page.flash?.status === 'string' ? page.flash.status : status;
    const user = auth.user!;
    const currentUrl = page.url;

    const navItems = [
        { label: 'Overview', href: '/studio', icon: LayoutDashboard, exact: true },
        { label: 'Posts', href: '/studio/posts', icon: FileText },
        { label: 'Comments', href: '/studio/comments', icon: MessageSquare },
        ...(user.role === 'admin'
            ? [
                  { label: 'Categories', href: '/studio/categories', icon: FolderOpen },
                  { label: 'Topics', href: '/studio/tags', icon: Hash },
                  { label: 'Accounts', href: '/studio/users', icon: Users },
              ]
            : []),
        { label: 'API & MCP', href: '/studio/api-mcp', icon: Bot },
        { label: 'Profile', href: '/studio/profile', icon: UserCircle },
    ];

    function handleLogout() {
        router.post('/logout');
    }

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row transition-colors duration-200">
            <aside className="w-full md:w-60 shrink-0 border-b md:border-b-0 md:border-r border-border bg-card flex flex-col transition-colors duration-200">
                <div className="flex h-16 items-center justify-between px-5 border-b border-border">
                    <Link href="/studio" className="flex items-center gap-2.5 group">
                        <img
                            src="/app-icon.png"
                            alt={name || 'Studio'}
                            className="h-7 w-7 rounded-md object-cover transition-transform duration-200 group-hover:scale-105"
                        />
                        <span className="font-serif text-lg tracking-tight">{name || 'Studio'}</span>
                    </Link>
                    <Link
                        href="/"
                        className="text-muted-foreground hover:text-foreground transition-colors"
                        title="View Public Blog"
                    >
                        <ExternalLink className="h-4 w-4" />
                    </Link>
                </div>

                <div className="p-3">
                    <Button asChild className="w-full justify-start" size="sm">
                        <Link href="/studio/posts/create">
                            <PenLine className="h-4 w-4" />
                            New Article
                        </Link>
                    </Button>
                </div>

                <nav className="flex-1 px-3 py-1 space-y-0.5 overflow-x-auto flex md:block gap-1">
                    {navItems.map((item) => {
                        const active = item.exact ? currentUrl === item.href : currentUrl.startsWith(item.href);
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={cn(
                                    'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-all duration-150 whitespace-nowrap',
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
                </nav>

                <div className="border-t border-border p-4 flex items-center justify-between gap-2">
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
            </aside>

            <div className="flex-1 min-w-0 flex flex-col">
                <header className="h-16 border-b border-border bg-card/60 backdrop-blur-sm px-6 flex items-center justify-between gap-4 transition-colors duration-200">
                    <h1 className="text-lg font-semibold tracking-tight">{title}</h1>
                    <div className="flex items-center gap-2">
                        <ThemeToggle />
                        {actions}
                    </div>
                </header>

                <main className="flex-1 p-6 max-w-6xl w-full mx-auto">
                    <PageTransition className="space-y-6">
                        {flashStatus && (
                            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300">
                                {flashStatus}
                            </div>
                        )}
                        {children}
                    </PageTransition>
                </main>
            </div>
        </div>
    );
}
