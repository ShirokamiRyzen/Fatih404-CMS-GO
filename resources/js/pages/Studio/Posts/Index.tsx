import { Head, Link, router } from '@inertiajs/react';
import { Clock, ExternalLink, Eye, MessageSquare, PenLine, Search, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import PaginationBar from '@/components/PaginationBar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import StudioLayout from '@/layouts/StudioLayout';
import type { Category, Paginator, Post } from '@/types';

interface PostFilters {
    q: string;
    status: string;
    category_id: number;
}

export default function PostsIndex({
    posts,
    filters,
    categories,
}: {
    posts: Paginator<Post>;
    filters: PostFilters;
    categories: Category[];
}) {
    const confirm = useConfirm();
    const [q, setQ] = useState(filters?.q || '');

    function applyFilter(patch: Partial<PostFilters>) {
        const merged = {
            q: filters?.q || '',
            status: filters?.status || '',
            category_id: filters?.category_id || 0,
            ...patch,
        };
        const next: Record<string, string | number> = {};
        if (merged.q) next.q = merged.q;
        if (merged.status) next.status = merged.status;
        if (merged.category_id > 0) next.category_id = merged.category_id;
        router.get('/studio/posts', next, { preserveState: true, replace: true });
    }

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        applyFilter({ q: q.trim() });
    }

    function clearFilters() {
        setQ('');
        router.get('/studio/posts', {}, { preserveState: true, replace: true });
    }

    const hasFilters = Boolean(filters?.q) || Boolean(filters?.status) || (filters?.category_id ?? 0) > 0;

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

            <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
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

                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5">
                        {['', 'published', 'draft'].map((st) => (
                            <Button
                                key={st || 'all'}
                                size="sm"
                                variant={(filters?.status || '') === st ? 'default' : 'outline'}
                                onClick={() => applyFilter({ status: st })}
                                className="capitalize"
                            >
                                {st || 'All'}
                            </Button>
                        ))}
                    </div>

                    {categories.length > 0 && (
                        <select
                            aria-label="Filter by category"
                            value={filters?.category_id || ''}
                            onChange={(e) => applyFilter({ category_id: Number(e.target.value) || 0 })}
                            className="h-9 max-w-[180px] rounded-md border border-input bg-card px-2.5 text-sm text-foreground"
                        >
                            <option value="">All categories</option>
                            {categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                    {cat.name}
                                </option>
                            ))}
                        </select>
                    )}

                    {hasFilters && (
                        <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
                            <X className="h-3.5 w-3.5" />
                            Reset
                        </Button>
                    )}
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

            <PaginationBar paginator={posts} />
        </StudioLayout>
    );
}
