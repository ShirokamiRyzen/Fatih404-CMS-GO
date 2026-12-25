import { Head } from '@inertiajs/react';
import { Terminal } from 'lucide-react';
import UserAvatar from '@/components/UserAvatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import StudioLayout from '@/layouts/StudioLayout';
import type { User } from '@/types';

export default function UsersIndex({ users }: { users: User[] }) {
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

            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Registered Accounts ({users.length})</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="divide-y divide-border">
                        {users.map((u) => (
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
                </CardContent>
            </Card>
        </StudioLayout>
    );
}
