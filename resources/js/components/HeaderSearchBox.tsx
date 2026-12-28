import { Link, router } from '@inertiajs/react';
import { ArrowRight, Clock, Loader2, Search, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface SearchSuggestion {
    id: number;
    title: string;
    slug: string;
    excerpt: string | null;
    cover_image: string | null;
    category: string | null;
    author: string | null;
    reading_time: number;
    published_at: string | null;
}

interface SuggestionResponse {
    query: string;
    total: number;
    results: SearchSuggestion[];
}

export default function HeaderSearchBox() {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchSuggestion[]>([]);
    const [total, setTotal] = useState(0);
    const [searchedQuery, setSearchedQuery] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    const trimmed = query.trim();
    const advancedHref = trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search';

    useEffect(() => {
        function handlePointerDown(e: MouseEvent) {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setIsOpen(false);
            }
        }
        function handleKeyDown(e: KeyboardEvent) {
            if (e.key === 'Escape') {
                setIsOpen(false);
            }
        }
        document.addEventListener('mousedown', handlePointerDown);
        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('mousedown', handlePointerDown);
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, []);

    useEffect(() => {
        if (!trimmed) {
            setResults([]);
            setTotal(0);
            setSearchedQuery('');
            setIsLoading(false);
            return;
        }

        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            setIsLoading(true);
            setIsOpen(true);
            try {
                const res = await fetch(`/search/suggestions?q=${encodeURIComponent(trimmed)}`, {
                    signal: controller.signal,
                    headers: { Accept: 'application/json' },
                });
                if (!res.ok) return;
                const data = (await res.json()) as SuggestionResponse;
                setResults(data.results || []);
                setTotal(data.total || 0);
                setSearchedQuery(data.query || trimmed);
                setIsOpen(true);
            } catch (err) {
                if ((err as Error).name !== 'AbortError') {
                    setResults([]);
                    setTotal(0);
                }
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        }, 1000);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [trimmed]);

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        setIsOpen(false);
        router.get('/search', trimmed ? { q: trimmed } : {});
    }

    function handleClear() {
        setQuery('');
        setResults([]);
        setTotal(0);
        setSearchedQuery('');
        setIsLoading(false);
        setIsOpen(false);
    }

    const showDropdown = isOpen && (Boolean(trimmed) || isLoading);

    return (
        <div ref={containerRef} className="relative flex-1 max-w-md min-w-0">
            <form
                onSubmit={handleSubmit}
                className="flex items-center h-9 rounded-lg border border-input bg-background/80 dark:bg-card/80 focus-within:ring-1 focus-within:ring-ring transition-colors"
            >
                <Search className="ml-2.5 h-4 w-4 shrink-0 text-muted-foreground" />
                <input
                    id="header-search"
                    name="q"
                    type="search"
                    value={query}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        if (e.target.value.trim()) {
                            setIsOpen(true);
                        } else {
                            setIsOpen(false);
                        }
                    }}
                    onFocus={() => {
                        if (trimmed) setIsOpen(true);
                    }}
                    placeholder="Search articles…"
                    aria-label="Search articles"
                    className="w-full min-w-0 bg-transparent px-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none [&::-webkit-search-cancel-button]:hidden"
                />

                {isLoading ? (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 shrink-0 animate-spin text-muted-foreground" />
                ) : (
                    query && (
                        <button
                            type="button"
                            onClick={handleClear}
                            aria-label="Clear search"
                            className="mr-1 rounded p-0.5 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        >
                            <X className="h-3.5 w-3.5" />
                        </button>
                    )
                )}

                <Link
                    href={advancedHref}
                    onClick={() => setIsOpen(false)}
                    title="Advanced Search"
                    className="mr-1 inline-flex shrink-0 items-center gap-1 rounded-md border border-border/80 bg-muted/70 px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                >
                    <SlidersHorizontal className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Advanced</span>
                </Link>
            </form>

            {showDropdown && (
                <div className="fixed inset-x-3 top-14 mt-1.5 sm:absolute sm:inset-x-auto sm:left-0 sm:right-0 sm:top-full sm:mt-2 z-50 rounded-xl border border-border bg-card shadow-lg overflow-hidden">
                    {isLoading && searchedQuery !== trimmed ? (
                        <div className="flex items-center gap-2 px-4 py-4 text-xs text-muted-foreground">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            <span>Searching…</span>
                        </div>
                    ) : searchedQuery === trimmed && results.length === 0 ? (
                        <div className="px-4 py-5 text-center">
                            <p className="text-sm font-medium text-foreground">No matching articles</p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                                Try another keyword or use Advanced Search for more filters.
                            </p>
                        </div>
                    ) : results.length > 0 ? (
                        <ul className="divide-y divide-border/60 max-h-96 overflow-y-auto">
                            {results.map((item) => (
                                <li key={item.id}>
                                    <Link
                                        href={`/posts/${item.slug}`}
                                        onClick={() => setIsOpen(false)}
                                        className="flex items-start gap-3 px-3.5 py-2.5 hover:bg-muted/60 transition-colors"
                                    >
                                        {item.cover_image && (
                                            <img
                                                src={item.cover_image}
                                                alt={item.title}
                                                className="h-11 w-16 shrink-0 rounded-md object-cover bg-muted"
                                            />
                                        )}
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-medium text-foreground truncate">{item.title}</p>
                                            {item.excerpt && (
                                                <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
                                                    {item.excerpt}
                                                </p>
                                            )}
                                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted-foreground">
                                                {item.category && (
                                                    <span className="rounded bg-muted px-1.5 py-0.5 text-foreground/80">
                                                        {item.category}
                                                    </span>
                                                )}
                                                <span className="inline-flex items-center gap-1">
                                                    <Clock className="h-3 w-3" />
                                                    {item.reading_time || 1}m
                                                </span>
                                                {item.published_at && (
                                                    <span>
                                                        {new Date(item.published_at).toLocaleDateString('en-US', {
                                                            month: 'short',
                                                            day: 'numeric',
                                                            year: 'numeric',
                                                        })}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <div className="px-4 py-3 text-xs text-muted-foreground">Waiting to search…</div>
                    )}

                    <div className="flex items-center justify-between gap-2 border-t border-border bg-muted/40 px-3.5 py-2 text-xs">
                        {trimmed && total > 0 ? (
                            <Link
                                href={advancedHref}
                                onClick={() => setIsOpen(false)}
                                className="inline-flex items-center gap-1 whitespace-nowrap font-medium text-foreground hover:underline underline-offset-4"
                            >
                                View all {total} {total === 1 ? 'result' : 'results'}
                                <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                        ) : (
                            <span className="text-muted-foreground">Press Enter to search</span>
                        )}

                        <Link
                            href={advancedHref}
                            onClick={() => setIsOpen(false)}
                            className="inline-flex items-center gap-1 whitespace-nowrap text-muted-foreground hover:text-foreground transition-colors"
                        >
                            <SlidersHorizontal className="h-3 w-3" />
                            Advanced Search
                        </Link>
                    </div>
                </div>
            )}
        </div>
    );
}
