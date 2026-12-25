import { Head, Link, router } from '@inertiajs/react';
import { Clock, ExternalLink, Eye, MessageSquare, PenLine, Search, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import StudioLayout from '@/layouts/StudioLayout';
import type { Paginator, Post } from '@/types';

export default function PostsIndex({
    posts,
    filters,
}: {
    posts: Paginator<Post>;
    filters: { q: string; status: string };
}) {
    const confirm = useConfirm();
    const [q, setQ] = useState(filters.q || '');

    function applyFilter(patch: Partial<{ q: string; status: string }>) {
        const merged = { ...filters, ...patch };
        const next: Record<string, string> = {};
        if (merged.q) next.q = merged.q;
        if (merged.status) next.status = merged.status;
        router.get('/studio/posts', next, { preserveState: true, replace: true });
    }

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        applyFilter({ q: q.trim() });
    }

    async function handleDelete(post: Post) {
        const ok = await confirm({
            title: `Delete "${post.title}"?`,
            description: 'This article and all its comments will be permanently deleted.',
            confirmLabel: 'Delete',
            variant: 'destructive',
        });
        if (ok) {
            router.delete(`/studio/posts/${post.id}`);
        }
    }

    return (
        <StudioLayout
            title="Posts"
            actions={
                <Button asChild size="sm">
                    <Link href="/studio/posts/create">
                        <PenLine className="h-4 w-4" />
                        New Article
                    </Link>
                </Button>
            }
        >
            <Head title="Posts" />

            <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                <form onSubmit={handleSearch} className="flex gap-2 flex-1 max-w-md">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            placeholder="Search by title…"
                            className="pl-9"
                        />
                    </div>
                    <Button type="submit" variant="secondary">
                        Filter
                    </Button>
                </form>

                <div className="flex items-center gap-1.5">
                    {['', 'published', 'draft'].map((st) => (
                        <Button
                            key={st || 'all'}
                            size="sm"
                            variant={filters.status === st ? 'default' : 'outline'}
                            onClick={() => applyFilter({ status: st })}
                            className="capitalize"
                        >
                            {st || 'All'}
                        </Button>
                    ))}
                </div>
            </div>

            <div className="rounded-xl border border-border bg-card overflow-hidden">
                {posts.data.length === 0 ? (
                    <div className="py-12 text-center text-sm text-muted-foreground">No posts found.</div>
                ) : (
                    <div className="divide-y divide-border">
                        {posts.data.map((post) => (
                            <div
                                key={post.id}
                                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                            >
                                <div className="min-w-0 space-y-1">
                                    <div className="flex items-center gap-2">
                                        <Link
                                            href={`/studio/posts/${post.id}/edit`}
                                            className="font-medium text-sm hover:underline truncate"
                                        >
                                            {post.title}
                                        </Link>
                                        <Badge
                                            variant={post.status === 'published' ? 'success' : 'secondary'}
                                            className="capitalize text-[10px] px-1.5 py-0"
                                        >
                                            {post.status}
                                        </Badge>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                        <span>{post.user?.name}</span>
                                        {post.category && (
                                            <>
                                                <span>·</span>
                                                <span>{post.category.name}</span>
                                            </>
                                        )}
                                        <span>·</span>
                                        <span className="inline-flex items-center gap-1">
                                            <Clock className="h-3 w-3" />
                                            {post.reading_time || 1}m read
                                        </span>
                                        <span>·</span>
                                        <span className="inline-flex items-center gap-1">
                                            <Eye className="h-3 w-3" />
                                            {post.views ?? 0}
                                        </span>
                                        <span>·</span>
                                        <span className="inline-flex items-center gap-1">
                                            <MessageSquare className="h-3 w-3" />
                                            {post.comments_count ?? 0}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2 shrink-0">
                                    <Button asChild variant="ghost" size="icon" title="Preview">
                                        <Link href={`/posts/${post.slug}`}>
                                            <ExternalLink className="h-4 w-4" />
                                        </Link>
                                    </Button>
                                    <Button asChild variant="outline" size="sm">
                                        <Link href={`/studio/posts/${post.id}/edit`}>Edit</Link>
                                    </Button>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="text-muted-foreground hover:text-destructive"
                                        onClick={() => handleDelete(post)}
                                        title="Delete"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {posts.last_page > 1 && (
                <div className="flex items-center justify-center gap-2">
                    {posts.prev_page_url && (
                        <Button asChild variant="outline" size="sm">
                            <Link href={posts.prev_page_url}>Previous</Link>
                        </Button>
                    )}
                    <span className="text-xs text-muted-foreground px-3">
                        Page {posts.current_page} of {posts.last_page}
                    </span>
                    {posts.next_page_url && (
                        <Button asChild variant="outline" size="sm">
                            <Link href={posts.next_page_url}>Next</Link>
                        </Button>
                    )}
                </div>
            )}
        </StudioLayout>
    );
}
