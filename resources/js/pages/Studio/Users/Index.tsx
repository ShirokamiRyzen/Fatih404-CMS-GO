import { Head, router } from '@inertiajs/react';
import { Search, Terminal, X } from 'lucide-react';
import { useState } from 'react';
import PaginationBar from '@/components/PaginationBar';
import UserAvatar from '@/components/UserAvatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import StudioLayout from '@/layouts/StudioLayout';
import type { Paginator, User } from '@/types';

interface UserFilters {
    q: string;
    role: string;
}

export default function UsersIndex({ users, filters }: { users: Paginator<User>; filters: UserFilters }) {
    const [q, setQ] = useState(filters?.q || '');

    function applyFilter(patch: Partial<UserFilters>) {
        const merged = {
            q: filters?.q || '',
            role: filters?.role || '',
            ...patch,
        };
        const next: Record<string, string> = {};
        if (merged.q) next.q = merged.q;
        if (merged.role) next.role = merged.role;
        router.get('/studio/users', next, { preserveState: true, replace: true });
    }

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        applyFilter({ q: q.trim() });
    }

    function clearFilters() {
        setQ('');
        router.get('/studio/users', {}, { preserveState: true, replace: true });
    }

    const hasFilters = Boolean(filters?.q) || Boolean(filters?.role);

    return (
        <StudioLayout title="Accounts">
            <Head title="Accounts" />

            <div className="rounded-xl border border-border bg-card px-4 py-3 text-xs text-muted-foreground flex items-center gap-2.5">
                <Terminal className="h-4 w-4 shrink-0 text-zinc-600" />
                <span>
                    New accounts are registered exclusively via interactive CLI:{' '}
                    <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-foreground">
                        go run . user:create
                    </code>
                </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <form onSubmit={handleSearch} className="flex gap-2 flex-1 max-w-md">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            placeholder="Search name, username, or email…"
                            className="pl-9"
                        />
                    </div>
                    <Button type="submit" variant="secondary">
                        Filter
                    </Button>
                </form>

                <div className="flex flex-wrap items-center gap-1.5">
                    {['', 'admin', 'writer'].map((role) => (
                        <Button
                            key={role || 'all'}
                            size="sm"
                            variant={(filters?.role || '') === role ? 'default' : 'outline'}
                            onClick={() => applyFilter({ role })}
                            className="capitalize"
                        >
                            {role || 'All'}
                        </Button>
                    ))}
                    {hasFilters && (
                        <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
                            <X className="h-3.5 w-3.5" />
                            Reset
                        </Button>
                    )}
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Registered Accounts ({users.total})</CardTitle>
                </CardHeader>
                <CardContent>
                    {users.data.length === 0 ? (
                        <p className="text-sm text-muted-foreground py-6 text-center">No accounts found.</p>
                    ) : (
                        <div className="divide-y divide-border">
                            {users.data.map((u) => (
                                <div
                                    key={u.id}
                                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                                >
                                    <div className="flex items-center gap-3">
                                        <UserAvatar src={u.avatar} name={u.name} size="md" />
                                        <div className="space-y-0.5">
                                            <div className="flex items-center gap-2">
                                                <span className="font-medium text-sm">{u.name}</span>
                                                <Badge
                                                    variant={u.role === 'admin' ? 'default' : 'secondary'}
                                                    className="capitalize text-[10px] px-1.5 py-0"
                                                >
                                                    {u.role}
                                                </Badge>
                                            </div>
                                            <div className="text-xs text-muted-foreground flex flex-wrap gap-2">
                                                <span>@{u.username}</span>
                                                <span>·</span>
                                                <span>{u.email}</span>
                                                {u.phone && (
                                                    <>
                                                        <span>·</span>
                                                        <span>{u.phone}</span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <Badge variant="outline" className="w-fit text-xs">
                                        {u.posts_count ?? 0} posts
                                    </Badge>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            <PaginationBar paginator={users} />
        </StudioLayout>
    );
}
