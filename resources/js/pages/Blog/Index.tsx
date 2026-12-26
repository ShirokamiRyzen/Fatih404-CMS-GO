import { Head, Link, router } from '@inertiajs/react';
import { Calendar, Clock, Eye, Hash, MessageSquare, Search, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import UserAvatar from '@/components/UserAvatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import PublicLayout from '@/layouts/PublicLayout';
import type { Category, Paginator, Post, Tag } from '@/types';

interface Filters {
    q: string;
    category: string;
    tag: string;
    year: number;
    month: number;
    day: number;
}

const MONTHS = [
    { value: 1, label: 'January' },
    { value: 2, label: 'February' },
    { value: 3, label: 'March' },
    { value: 4, label: 'April' },
    { value: 5, label: 'May' },
    { value: 6, label: 'June' },
    { value: 7, label: 'July' },
    { value: 8, label: 'August' },
    { value: 9, label: 'September' },
    { value: 10, label: 'October' },
    { value: 11, label: 'November' },
    { value: 12, label: 'December' },
];

export default function BlogIndex({
    posts,
    categories,
    tags,
    years,
    filters,
}: {
    posts: Paginator<Post>;
    categories: Category[];
    tags: Tag[];
    years: number[];
    filters: Filters;
}) {
    const [searchText, setSearchText] = useState(filters.q || '');

    function applyFilter(patch: Partial<Filters>) {
        const next: Record<string, string | number> = {};
        const merged = { ...filters, ...patch };
        if (merged.q) next.q = merged.q;
        if (merged.category) next.category = merged.category;
        if (merged.tag) next.tag = merged.tag;
        if (merged.year > 0) next.year = merged.year;
        if (merged.month > 0) next.month = merged.month;
        if (merged.day > 0) next.day = merged.day;

        router.get('/', next, { preserveState: true, replace: true });
    }

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        applyFilter({ q: searchText.trim() });
    }

    function clearAllFilters() {
        setSearchText('');
        router.get('/', {}, { preserveState: true, replace: true });
    }

    const hasActiveFilters =
        Boolean(filters.q) ||
        Boolean(filters.category) ||
        Boolean(filters.tag) ||
        filters.year > 0 ||
        filters.month > 0 ||
        filters.day > 0;

    return (
        <PublicLayout>
            <Head title="Journal" />

            <section className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-10 pt-8 sm:pt-12 pb-8">
                <div className="max-w-2xl space-y-3">
                    <h1 className="font-serif text-3xl sm:text-5xl tracking-tight text-foreground">
                        Notes, essays, and stories.
                    </h1>
                    <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                        A minimalist editorial space. Filter by category, topic hashtag, or publication date.
                    </p>
                </div>

                <div className="mt-8 space-y-4 rounded-xl border border-border bg-card p-4 sm:p-5 shadow-xs transition-colors">
                    <div className="flex flex-col md:flex-row gap-3">
                        <form onSubmit={handleSearch} className="relative flex-1 flex gap-2">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    value={searchText}
                                    onChange={(e) => setSearchText(e.target.value)}
                                    placeholder="Search articles…"
                                    className="pl-9"
                                />
                            </div>
                            <Button type="submit" variant="secondary">
                                Search
                            </Button>
                        </form>

                        <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mr-1">
                                <Calendar className="h-3.5 w-3.5" />
                            </div>

                            <select
                                aria-label="Filter by year"
                                value={filters.year || ''}
                                onChange={(e) => applyFilter({ year: Number(e.target.value) || 0 })}
                                className="h-9 rounded-md border border-input bg-card px-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                            >
                                <option value="">Year</option>
                                {years.map((y) => (
                                    <option key={y} value={y}>
                                        {y}
                                    </option>
                                ))}
                            </select>

                            <select
                                aria-label="Filter by month"
                                value={filters.month || ''}
                                onChange={(e) => applyFilter({ month: Number(e.target.value) || 0 })}
                                className="h-9 rounded-md border border-input bg-card px-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                            >
                                <option value="">Month</option>
                                {MONTHS.map((m) => (
                                    <option key={m.value} value={m.value}>
                                        {m.label}
                                    </option>
                                ))}
                            </select>

                            <select
                                aria-label="Filter by day"
                                value={filters.day || ''}
                                onChange={(e) => applyFilter({ day: Number(e.target.value) || 0 })}
                                className="h-9 rounded-md border border-input bg-card px-2.5 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                            >
                                <option value="">Day</option>
                                {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                                    <option key={d} value={d}>
                                        {d}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {(categories.length > 0 || tags.length > 0) && (
                        <div className="flex flex-col gap-2.5 pt-2 border-t border-border/60">
                            {categories.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-xs font-medium text-muted-foreground mr-1">Categories:</span>
                                    <button
                                        type="button"
                                        onClick={() => applyFilter({ category: '' })}
                                        className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                            !filters.category
                                                ? 'bg-primary text-primary-foreground'
                                                : 'bg-muted text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        All
                                    </button>
                                    {categories.map((cat) => (
                                        <button
                                            key={cat.id}
                                            type="button"
                                            onClick={() =>
                                                applyFilter({
                                                    category: filters.category === cat.slug ? '' : cat.slug,
                                                })
                                            }
                                            className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                                                filters.category === cat.slug
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'bg-muted text-muted-foreground hover:text-foreground'
                                            }`}
                                        >
                                            {cat.name}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {tags.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-xs font-medium text-muted-foreground mr-1 inline-flex items-center gap-1">
                                        <Hash className="h-3 w-3" />
                                        Topics:
                                    </span>
                                    {tags.map((tag) => (
                                        <button
                                            key={tag.id}
                                            type="button"
                                            onClick={() =>
                                                applyFilter({
                                                    tag: filters.tag === tag.slug ? '' : tag.slug,
                                                })
                                            }
                                            className={`rounded-md px-2 py-0.5 text-xs transition-colors cursor-pointer border ${
                                                filters.tag === tag.slug
                                                    ? 'border-primary bg-primary text-primary-foreground'
                                                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                                            }`}
                                        >
                                            #{tag.name}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {hasActiveFilters && (
                        <div className="flex items-center justify-between pt-2 border-t border-border/60 text-xs">
                            <span className="text-muted-foreground">
                                Showing {posts.total} {posts.total === 1 ? 'article' : 'articles'}
                            </span>
                            <Button variant="ghost" size="sm" onClick={clearAllFilters} className="h-7 px-2 text-xs">
                                <X className="h-3.5 w-3.5" />
                                Clear filters
                            </Button>
                        </div>
                    )}
                </div>
            </section>

            <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 pb-12">
                {posts.data.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border bg-card/50 py-16 text-center">
                        <p className="font-serif text-2xl text-foreground">No articles found</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Try adjusting your filters or publish a new article from the Studio.
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {posts.data.map((post, idx) => (
                            <motion.article
                                key={post.id}
                                initial={{ opacity: 0, y: 12 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{
                                    duration: 0.28,
                                    delay: Math.min(idx * 0.04, 0.24),
                                    ease: [0.22, 1, 0.36, 1],
                                }}
                                className="group h-full flex flex-col rounded-xl border border-border bg-card shadow-xs overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/30 hover:shadow-md"
                            >
                                <Link
                                    href={`/posts/${post.slug}`}
                                    className="block aspect-[16/9] w-full shrink-0 overflow-hidden bg-muted"
                                >
                                    {post.cover_image ? (
                                        <img
                                            src={post.cover_image}
                                            alt={post.title}
                                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center bg-muted/80 text-xs font-medium text-muted-foreground/70">
                                            {post.category?.name || 'Article'}
                                        </div>
                                    )}
                                </Link>

                                <div className="flex flex-1 flex-col p-5">
                                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                                        {post.category ? (
                                            <Badge variant="secondary" className="font-normal">
                                                {post.category.name}
                                            </Badge>
                                        ) : (
                                            <span>Article</span>
                                        )}
                                        <time dateTime={post.published_at || post.created_at}>
                                            {new Date(post.published_at || post.created_at).toLocaleDateString(
                                                'en-US',
                                                {
                                                    year: 'numeric',
                                                    month: 'short',
                                                    day: 'numeric',
                                                },
                                            )}
                                        </time>
                                    </div>

                                    <Link href={`/posts/${post.slug}`} className="mt-2.5 block">
                                        <h2 className="text-base sm:text-[17px] font-semibold leading-snug tracking-tight text-foreground line-clamp-2 min-h-[2.75rem] group-hover:underline underline-offset-4">
                                            {post.title}
                                        </h2>
                                    </Link>

                                    <p className="mt-2 text-[13.5px] text-muted-foreground line-clamp-2 leading-relaxed min-h-[2.75rem]">
                                        {post.excerpt || ''}
                                    </p>

                                    <div className="mt-auto pt-3.5 flex items-center gap-1.5 overflow-hidden min-h-[1.5rem]">
                                        {post.tags && post.tags.length > 0 && (
                                            <>
                                                {post.tags.slice(0, 3).map((t) => (
                                                    <span
                                                        key={t.id}
                                                        className="shrink-0 text-[11px] text-muted-foreground bg-muted px-2 py-0.5 rounded"
                                                    >
                                                        #{t.name}
                                                    </span>
                                                ))}
                                                {post.tags.length > 3 && (
                                                    <span className="shrink-0 text-[11px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                                                        +{post.tags.length - 3}
                                                    </span>
                                                )}
                                            </>
                                        )}
                                    </div>

                                    <div className="mt-3 pt-3 flex items-center justify-between border-t border-border/60 text-xs text-muted-foreground">
                                        <span className="inline-flex items-center gap-1.5 min-w-0">
                                            <UserAvatar
                                                src={post.user?.avatar}
                                                name={post.user?.name || 'Staff'}
                                                size="xs"
                                            />
                                            <span className="truncate">{post.user?.name || 'Staff'}</span>
                                        </span>
                                        <div className="flex items-center gap-3 shrink-0">
                                            <span className="inline-flex items-center gap-1">
                                                <Clock className="h-3.5 w-3.5" />
                                                {post.reading_time || 1}m
                                            </span>
                                            <span className="inline-flex items-center gap-1">
                                                <Eye className="h-3.5 w-3.5" />
                                                {post.views ?? 0}
                                            </span>
                                            <span className="inline-flex items-center gap-1">
                                                <MessageSquare className="h-3.5 w-3.5" />
                                                {post.comments_count ?? 0}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </motion.article>
                        ))}
                    </div>
                )}

                {posts.last_page > 1 && (
                    <div className="mt-10 flex items-center justify-center gap-2">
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
            </section>
        </PublicLayout>
    );
}
