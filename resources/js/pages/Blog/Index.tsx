import { Head, Link } from '@inertiajs/react';
import ArticleCard from '@/components/ArticleCard';
import { Button } from '@/components/ui/button';
import PublicLayout from '@/layouts/PublicLayout';
import type { Paginator, Post } from '@/types';

export default function BlogIndex({ posts }: { posts: Paginator<Post> }) {
    return (
        <PublicLayout>
            <Head title="Journal" />

            <section className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-10 pt-8 sm:pt-12 pb-8">
                <div className="max-w-2xl space-y-3">
                    <h1 className="font-serif text-3xl sm:text-5xl tracking-tight text-foreground">
                        Notes, essays, and stories.
                    </h1>
                    <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                        A minimalist editorial space for notes, essays, and stories.
                    </p>
                </div>
            </section>

            <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-10 pb-12">
                {posts.data.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border bg-card/50 py-16 text-center">
                        <p className="font-serif text-2xl text-foreground">No articles found</p>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Publish a new article from the Studio to see it here.
                        </p>
                    </div>
                ) : (
                    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {posts.data.map((post, idx) => (
                            <ArticleCard key={post.id} post={post} index={idx} />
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
