import { Head, router } from '@inertiajs/react';
import { Calendar, Hash, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import ArticleCard from '@/components/ArticleCard';
import PaginationBar from '@/components/PaginationBar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import PublicLayout from '@/layouts/PublicLayout';
import type { Category, Paginator, Post, Tag } from '@/types';

interface AuthorOption {
    id: number;
    name: string;
    username: string;
    avatar: string | null;
}

interface SearchFilters {
    q: string;
    in: string;
    category: string;
    tag: string;
    tags: string;
    tag_mode: string;
    author: string;
    date_from: string;
    date_to: string;
    year: number;
    month: number;
    day: number;
    min_read: number;
    max_read: number;
    min_views: number;
    has_cover: string;
    sort: string;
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

function parseInitialTags(filters: SearchFilters): string[] {
    const set = new Set<string>();
    if (filters.tags) {
        for (const t of filters.tags.split(',')) {
            const trimmed = t.trim();
            if (trimmed) set.add(trimmed);
        }
    }
    if (filters.tag?.trim()) {
        set.add(filters.tag.trim());
    }
    return Array.from(set);
}

export default function BlogSearch({
    posts,
    categories,
    tags,
    authors,
    years,
    filters,
}: {
    posts: Paginator<Post>;
    categories: Category[];
    tags: Tag[];
    authors: AuthorOption[];
    years: number[];
    filters: SearchFilters;
}) {
    const [q, setQ] = useState(filters.q || '');
    const [searchIn, setSearchIn] = useState(filters.in || 'all');
    const [category, setCategory] = useState(filters.category || '');
    const [selectedTags, setSelectedTags] = useState<string[]>(() => parseInitialTags(filters));
    const [tagMode, setTagMode] = useState(filters.tag_mode || 'any');
    const [author, setAuthor] = useState(filters.author || '');
    const [dateFrom, setDateFrom] = useState(filters.date_from || '');
    const [dateTo, setDateTo] = useState(filters.date_to || '');
    const [year, setYear] = useState(filters.year ? String(filters.year) : '');
    const [month, setMonth] = useState(filters.month ? String(filters.month) : '');
    const [day, setDay] = useState(filters.day ? String(filters.day) : '');
    const [minRead, setMinRead] = useState(filters.min_read ? String(filters.min_read) : '');
    const [maxRead, setMaxRead] = useState(filters.max_read ? String(filters.max_read) : '');
    const [minViews, setMinViews] = useState(filters.min_views ? String(filters.min_views) : '');
    const [hasCover, setHasCover] = useState(filters.has_cover === '1' || filters.has_cover === 'true');
    const [sort, setSort] = useState(filters.sort || 'newest');

    useEffect(() => {
        setQ(filters.q || '');
        setSearchIn(filters.in || 'all');
        setCategory(filters.category || '');
        setSelectedTags(parseInitialTags(filters));
        setTagMode(filters.tag_mode || 'any');
        setAuthor(filters.author || '');
        setDateFrom(filters.date_from || '');
        setDateTo(filters.date_to || '');
        setYear(filters.year ? String(filters.year) : '');
        setMonth(filters.month ? String(filters.month) : '');
        setDay(filters.day ? String(filters.day) : '');
        setMinRead(filters.min_read ? String(filters.min_read) : '');
        setMaxRead(filters.max_read ? String(filters.max_read) : '');
        setMinViews(filters.min_views ? String(filters.min_views) : '');
        setHasCover(filters.has_cover === '1' || filters.has_cover === 'true');
        setSort(filters.sort || 'newest');
    }, [filters]);

    function buildParams(
        overrides?: Partial<{
            q: string;
            in: string;
            category: string;
            tags: string[];
            tag_mode: string;
            author: string;
            date_from: string;
            date_to: string;
            year: string;
            month: string;
            day: string;
            min_read: string;
            max_read: string;
            min_views: string;
            has_cover: boolean;
            sort: string;
        }>,
    ) {
        const state = {
            q: overrides?.q !== undefined ? overrides.q : q,
            in: overrides?.in !== undefined ? overrides.in : searchIn,
            category: overrides?.category !== undefined ? overrides.category : category,
            tags: overrides?.tags !== undefined ? overrides.tags : selectedTags,
            tag_mode: overrides?.tag_mode !== undefined ? overrides.tag_mode : tagMode,
            author: overrides?.author !== undefined ? overrides.author : author,
            date_from: overrides?.date_from !== undefined ? overrides.date_from : dateFrom,
            date_to: overrides?.date_to !== undefined ? overrides.date_to : dateTo,
            year: overrides?.year !== undefined ? overrides.year : year,
            month: overrides?.month !== undefined ? overrides.month : month,
            day: overrides?.day !== undefined ? overrides.day : day,
            min_read: overrides?.min_read !== undefined ? overrides.min_read : minRead,
            max_read: overrides?.max_read !== undefined ? overrides.max_read : maxRead,
            min_views: overrides?.min_views !== undefined ? overrides.min_views : minViews,
            has_cover: overrides?.has_cover !== undefined ? overrides.has_cover : hasCover,
            sort: overrides?.sort !== undefined ? overrides.sort : sort,
        };

        const params: Record<string, string | number> = {};
        if (state.q.trim()) params.q = state.q.trim();
        if (state.in && state.in !== 'all') params.in = state.in;
        if (state.category) params.category = state.category;
        if (state.tags.length > 0) params.tags = state.tags.join(',');
        if (state.tags.length > 1 && state.tag_mode === 'all') params.tag_mode = 'all';
        if (state.author) params.author = state.author;
        if (state.date_from) params.date_from = state.date_from;
        if (state.date_to) params.date_to = state.date_to;
        if (Number(state.year) > 0) params.year = Number(state.year);
        if (Number(state.month) > 0) params.month = Number(state.month);
        if (Number(state.day) > 0) params.day = Number(state.day);
        if (Number(state.min_read) > 0) params.min_read = Number(state.min_read);
        if (Number(state.max_read) > 0) params.max_read = Number(state.max_read);
        if (Number(state.min_views) > 0) params.min_views = Number(state.min_views);
        if (state.has_cover) params.has_cover = '1';
        if (state.sort && state.sort !== 'newest') params.sort = state.sort;
        return params;
    }

    function submitSearch(e?: React.FormEvent) {
        if (e) e.preventDefault();
        router.get('/search', buildParams(), { preserveState: true, replace: true });
    }

    function resetAll() {
        setQ('');
        setSearchIn('all');
        setCategory('');
        setSelectedTags([]);
        setTagMode('any');
        setAuthor('');
        setDateFrom('');
        setDateTo('');
        setYear('');
        setMonth('');
        setDay('');
        setMinRead('');
        setMaxRead('');
        setMinViews('');
        setHasCover(false);
        setSort('newest');
        router.get('/search', {}, { preserveState: true, replace: true });
    }

    function toggleTag(slug: string) {
        setSelectedTags((prev) => (prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug]));
    }

    const activeFilterTags = parseInitialTags(filters);
    const activeChips: { key: string; label: string; onRemove: () => void }[] = [];
    if (filters.q) {
        activeChips.push({
            key: 'q',
            label: `Keyword: "${filters.q}"`,
            onRemove: () => {
                setQ('');
                router.get('/search', buildParams({ q: '' }), { preserveState: true, replace: true });
            },
        });
    }
    if (filters.in && filters.in !== 'all') {
        activeChips.push({
            key: 'in',
            label: `Field: ${filters.in}`,
            onRemove: () => {
                setSearchIn('all');
                router.get('/search', buildParams({ in: 'all' }), { preserveState: true, replace: true });
            },
        });
    }
    if (filters.category) {
        const catObj = categories.find((c) => c.slug === filters.category);
        activeChips.push({
            key: 'category',
            label: `Category: ${catObj?.name || filters.category}`,
            onRemove: () => {
                setCategory('');
                router.get('/search', buildParams({ category: '' }), { preserveState: true, replace: true });
            },
        });
    }
    for (const slug of activeFilterTags) {
        const tagObj = tags.find((t) => t.slug === slug);
        activeChips.push({
            key: `tag-${slug}`,
            label: `#${tagObj?.name || slug}`,
            onRemove: () => {
                const next = activeFilterTags.filter((item) => item !== slug);
                setSelectedTags(next);
                router.get('/search', buildParams({ tags: next }), { preserveState: true, replace: true });
            },
        });
    }
    if (filters.author) {
        const authorObj = authors.find((a) => a.username === filters.author);
        activeChips.push({
            key: 'author',
            label: `Author: ${authorObj?.name || filters.author}`,
            onRemove: () => {
                setAuthor('');
                router.get('/search', buildParams({ author: '' }), { preserveState: true, replace: true });
            },
        });
    }
    if (filters.date_from) {
        activeChips.push({
            key: 'date_from',
            label: `From: ${filters.date_from}`,
            onRemove: () => {
                setDateFrom('');
                router.get('/search', buildParams({ date_from: '' }), { preserveState: true, replace: true });
            },
        });
    }
    if (filters.date_to) {
        activeChips.push({
            key: 'date_to',
            label: `To: ${filters.date_to}`,
            onRemove: () => {
                setDateTo('');
                router.get('/search', buildParams({ date_to: '' }), { preserveState: true, replace: true });
            },
        });
    }
    if (filters.year > 0) {
        activeChips.push({
            key: 'year',
            label: `Year: ${filters.year}`,
            onRemove: () => {
                setYear('');
                router.get('/search', buildParams({ year: '' }), { preserveState: true, replace: true });
            },
        });
    }
    if (filters.month > 0) {
        const mLabel = MONTHS.find((m) => m.value === filters.month)?.label || String(filters.month);
        activeChips.push({
            key: 'month',
            label: `Month: ${mLabel}`,
            onRemove: () => {
                setMonth('');
                router.get('/search', buildParams({ month: '' }), { preserveState: true, replace: true });
            },
        });
    }
    if (filters.day > 0) {
        activeChips.push({
            key: 'day',
            label: `Day: ${filters.day}`,
            onRemove: () => {
                setDay('');
                router.get('/search', buildParams({ day: '' }), { preserveState: true, replace: true });
            },
        });
    }
    if (filters.min_read > 0 || filters.max_read > 0) {
        const readLabel =
            filters.min_read > 0 && filters.max_read > 0
                ? `Read: ${filters.min_read}–${filters.max_read}m`
                : filters.min_read > 0
                  ? `Read: ≥ ${filters.min_read}m`
                  : `Read: ≤ ${filters.max_read}m`;
        activeChips.push({
            key: 'read',
            label: readLabel,
            onRemove: () => {
                setMinRead('');
                setMaxRead('');
                router.get('/search', buildParams({ min_read: '', max_read: '' }), {
                    preserveState: true,
                    replace: true,
                });
            },
        });
    }
    if (filters.min_views > 0) {
        activeChips.push({
            key: 'min_views',
            label: `Views: ≥ ${filters.min_views}`,
            onRemove: () => {
                setMinViews('');
                router.get('/search', buildParams({ min_views: '' }), { preserveState: true, replace: true });
            },
        });
    }
    if (filters.has_cover === '1' || filters.has_cover === 'true') {
        activeChips.push({
            key: 'has_cover',
            label: 'Has cover image',
            onRemove: () => {
                setHasCover(false);
                router.get('/search', buildParams({ has_cover: false }), { preserveState: true, replace: true });
            },
        });
    }
    if (filters.sort && filters.sort !== 'newest') {
        activeChips.push({
            key: 'sort',
            label: `Sort: ${filters.sort.replace('_', ' ')}`,
            onRemove: () => {
                setSort('newest');
                router.get('/search', buildParams({ sort: 'newest' }), { preserveState: true, replace: true });
            },
        });
    }

    return (
        <PublicLayout>
            <Head title={filters.q ? `Search: ${filters.q}` : 'Advanced Search'} />

            <section className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-10 pt-8 sm:pt-10 pb-6">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div className="space-y-2">
                        <div className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                            <SlidersHorizontal className="h-3.5 w-3.5" />
                            Advanced Search
                        </div>
                        <h1 className="font-serif text-3xl sm:text-4xl tracking-tight text-foreground">
                            Find articles with precision.
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Combine keyword scope, categories, multiple topics, authors, date ranges, reading time, and
                            sorting.
                        </p>
                    </div>
                </div>

                <form
                    onSubmit={submitSearch}
                    className="mt-6 space-y-5 rounded-xl border border-border bg-card p-4 sm:p-6 shadow-xs"
                >
                    {/* Row 1: Keyword, Search In, Sort */}
                    <div className="grid gap-4 md:grid-cols-12">
                        <div className="md:col-span-6 space-y-1.5">
                            <Label htmlFor="adv-q">Keyword</Label>
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                <Input
                                    id="adv-q"
                                    value={q}
                                    onChange={(e) => setQ(e.target.value)}
                                    placeholder="Search title, excerpt, or article body…"
                                    className="pl-9"
                                />
                            </div>
                        </div>

                        <div className="md:col-span-3 space-y-1.5">
                            <Label htmlFor="adv-in">Search in</Label>
                            <select
                                id="adv-in"
                                value={searchIn}
                                onChange={(e) => setSearchIn(e.target.value)}
                                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                            >
                                <option value="all">Title, excerpt &amp; body</option>
                                <option value="title">Title only</option>
                                <option value="excerpt">Excerpt only</option>
                                <option value="content">Article body only</option>
                            </select>
                        </div>

                        <div className="md:col-span-3 space-y-1.5">
                            <Label htmlFor="adv-sort">Sort by</Label>
                            <select
                                id="adv-sort"
                                value={sort}
                                onChange={(e) => setSort(e.target.value)}
                                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                            >
                                <option value="newest">Newest first</option>
                                <option value="oldest">Oldest first</option>
                                <option value="most_viewed">Most viewed</option>
                                <option value="longest">Longest read</option>
                                <option value="shortest">Shortest read</option>
                                <option value="title_asc">Title (A → Z)</option>
                                <option value="title_desc">Title (Z → A)</option>
                            </select>
                        </div>
                    </div>

                    {/* Row 2: Category, Author, Reading Time, Min Views */}
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                        <div className="space-y-1.5">
                            <Label htmlFor="adv-category">Category</Label>
                            <select
                                id="adv-category"
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                            >
                                <option value="">All categories</option>
                                {categories.map((cat) => (
                                    <option key={cat.id} value={cat.slug}>
                                        {cat.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="adv-author">Author</Label>
                            <select
                                id="adv-author"
                                value={author}
                                onChange={(e) => setAuthor(e.target.value)}
                                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                            >
                                <option value="">All authors</option>
                                {authors.map((a) => (
                                    <option key={a.id} value={a.username}>
                                        {a.name} (@{a.username})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="adv-min-read">Min read (min)</Label>
                            <Input
                                id="adv-min-read"
                                type="number"
                                min={1}
                                value={minRead}
                                onChange={(e) => setMinRead(e.target.value)}
                                placeholder="e.g. 3"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="adv-max-read">Max read (min)</Label>
                            <Input
                                id="adv-max-read"
                                type="number"
                                min={1}
                                value={maxRead}
                                onChange={(e) => setMaxRead(e.target.value)}
                                placeholder="e.g. 15"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="adv-min-views">Min views</Label>
                            <Input
                                id="adv-min-views"
                                type="number"
                                min={0}
                                value={minViews}
                                onChange={(e) => setMinViews(e.target.value)}
                                placeholder="e.g. 100"
                            />
                        </div>
                    </div>

                    {/* Row 3: Publication Date Range & Exact Date */}
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 pt-2 border-t border-border/60">
                        <div className="space-y-1.5">
                            <Label htmlFor="adv-date-from" className="inline-flex items-center gap-1.5">
                                <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                                Published from
                            </Label>
                            <Input
                                id="adv-date-from"
                                type="date"
                                value={dateFrom}
                                onChange={(e) => setDateFrom(e.target.value)}
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="adv-date-to">Published to</Label>
                            <Input
                                id="adv-date-to"
                                type="date"
                                value={dateTo}
                                onChange={(e) => setDateTo(e.target.value)}
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="adv-year">Year</Label>
                            <select
                                id="adv-year"
                                value={year}
                                onChange={(e) => setYear(e.target.value)}
                                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                            >
                                <option value="">Any year</option>
                                {years.map((y) => (
                                    <option key={y} value={y}>
                                        {y}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="adv-month">Month</Label>
                            <select
                                id="adv-month"
                                value={month}
                                onChange={(e) => setMonth(e.target.value)}
                                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                            >
                                <option value="">Any month</option>
                                {MONTHS.map((m) => (
                                    <option key={m.value} value={m.value}>
                                        {m.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="adv-day">Day</Label>
                            <select
                                id="adv-day"
                                value={day}
                                onChange={(e) => setDay(e.target.value)}
                                className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                            >
                                <option value="">Any day</option>
                                {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                                    <option key={d} value={d}>
                                        {d}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Row 4: Topics / Tags */}
                    {tags.length > 0 && (
                        <div className="space-y-2.5 pt-2 border-t border-border/60">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs font-medium text-muted-foreground inline-flex items-center gap-1.5">
                                    <Hash className="h-3.5 w-3.5" />
                                    Topics ({selectedTags.length} selected)
                                </span>

                                <div className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/40 p-0.5 text-xs">
                                    <button
                                        type="button"
                                        onClick={() => setTagMode('any')}
                                        className={`rounded px-2 py-0.5 transition-colors cursor-pointer ${
                                            tagMode !== 'all'
                                                ? 'bg-background text-foreground shadow-xs font-medium'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        Match any
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setTagMode('all')}
                                        className={`rounded px-2 py-0.5 transition-colors cursor-pointer ${
                                            tagMode === 'all'
                                                ? 'bg-background text-foreground shadow-xs font-medium'
                                                : 'text-muted-foreground hover:text-foreground'
                                        }`}
                                    >
                                        Match all
                                    </button>
                                </div>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                                {tags.map((tag) => {
                                    const active = selectedTags.includes(tag.slug);
                                    return (
                                        <button
                                            key={tag.id}
                                            type="button"
                                            onClick={() => toggleTag(tag.slug)}
                                            className={`rounded-md px-2.5 py-1 text-xs transition-colors cursor-pointer border ${
                                                active
                                                    ? 'border-primary bg-primary text-primary-foreground'
                                                    : 'border-border bg-background text-muted-foreground hover:text-foreground'
                                            }`}
                                        >
                                            #{tag.name}
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Row 5: Options & Actions */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-border/60">
                        <label className="inline-flex items-center gap-2 text-sm text-foreground cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={hasCover}
                                onChange={(e) => setHasCover(e.target.checked)}
                                className="h-4 w-4 rounded border-input accent-primary"
                            />
                            Only articles with cover image
                        </label>

                        <div className="flex items-center gap-2">
                            <Button type="button" variant="ghost" size="sm" onClick={resetAll}>
                                <RotateCcw className="h-3.5 w-3.5" />
                                Reset all
                            </Button>
                            <Button type="submit" size="sm">
                                <Search className="h-3.5 w-3.5" />
                                Apply Filters
                            </Button>
                        </div>
                    </div>
                </form>

                {/* Active filter summary */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm text-muted-foreground">
                            {posts.total} {posts.total === 1 ? 'article' : 'articles'} found
                        </span>
                        {activeChips.map((chip) => (
                            <Badge key={chip.key} variant="secondary" className="gap-1 pr-1 font-normal">
                                <span>{chip.label}</span>
                                <button
                                    type="button"
                                    onClick={chip.onRemove}
                                    aria-label={`Remove ${chip.label}`}
                                    className="rounded-full p-0.5 hover:bg-muted-foreground/20 cursor-pointer"
                                >
                                    <X className="h-3 w-3" />
                                </button>
                            </Badge>
                        ))}
                    </div>
                </div>
            </section>

            <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 pb-12">
                {posts.data.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border bg-card/50 py-16 text-center">
                        <p className="font-serif text-2xl text-foreground">No matching articles</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Try broadening your search parameters or resetting the filters.
                        </p>
                        <Button variant="outline" size="sm" onClick={resetAll} className="mt-4">
                            Reset all filters
                        </Button>
                    </div>
                ) : (
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {posts.data.map((post, idx) => (
                            <ArticleCard key={post.id} post={post} index={idx} />
                        ))}
                    </div>
                )}

                <div className="mt-10">
                    <PaginationBar paginator={posts} />
                </div>
            </section>
        </PublicLayout>
    );
}
