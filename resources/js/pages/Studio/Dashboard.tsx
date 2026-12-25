import { Head, Link } from '@inertiajs/react';
import { Clock, Eye, FileText, Globe, MessageSquare, PenLine } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import StudioLayout from '@/layouts/StudioLayout';
import type { Post } from '@/types';

export default function Dashboard({
    stats,
    recentPosts,
}: {
    stats: {
        total_posts: number;
        published_posts: number;
        draft_posts: number;
        total_comments: number;
        total_views: number;
    };
    recentPosts: Post[];
}) {
    const cards = [
        {
            label: 'Total Articles',
            value: stats.total_posts,
            subtitle: `${stats.draft_posts} drafts pending`,
            icon: FileText,
            gradient: 'from-pink-500 via-fuchsia-500 to-rose-500',
        },
        {
            label: 'Published',
            value: stats.published_posts,
            subtitle: 'Live on journal',
            icon: Globe,
            gradient: 'from-violet-500 via-purple-600 to-indigo-600',
        },
        {
            label: 'Total Views',
            value: stats.total_views,
            subtitle: 'All-time readers',
            icon: Eye,
            gradient: 'from-rose-500 via-red-500 to-orange-500',
        },
        {
            label: 'Comments',
            value: stats.total_comments,
            subtitle: 'Reader discussions',
            icon: MessageSquare,
            gradient: 'from-emerald-500 via-teal-500 to-cyan-600',
        },
    ];

    return (
        <StudioLayout
            title="Overview"
            actions={
                <Button asChild size="sm">
                    <Link href="/studio/posts/create">
                        <PenLine className="h-4 w-4" />
                        <span className="hidden sm:inline">Write Article</span>
                    </Link>
                </Button>
            }
        >
            <Head title="Studio Overview" />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {cards.map((item) => {
                    const Icon = item.icon;
                    return (
                        <div
                            key={item.label}
                            className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${item.gradient} p-5 text-white shadow-sm transition-transform duration-200 hover:-translate-y-0.5`}
                        >
                            {/* Decorative translucent shapes */}
                            <div className="pointer-events-none absolute -right-5 -bottom-6 h-24 w-24 rounded-full bg-white/15" />
                            <div className="pointer-events-none absolute right-8 -top-6 h-16 w-16 rotate-12 rounded-2xl bg-white/10" />

                            <div className="relative flex items-start justify-between gap-2">
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-white/90">
                                    {item.label}
                                </span>
                                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/20 backdrop-blur-xs shrink-0">
                                    <Icon className="h-4 w-4 text-white" />
                                </span>
                            </div>

                            <div className="relative mt-3 text-3xl font-bold tracking-tight">{item.value}</div>
                            <p className="relative mt-1 text-xs text-white/85">{item.subtitle}</p>
                        </div>
                    );
                })}
            </div>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-base flex items-center gap-2">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        Recent Articles
                    </CardTitle>
                    <Button asChild variant="ghost" size="sm">
                        <Link href="/studio/posts">View all</Link>
                    </Button>
                </CardHeader>
                <CardContent>
                    {recentPosts.length === 0 ? (
                        <p className="text-sm text-muted-foreground py-6 text-center">
                            No articles yet. Start writing your first post.
                        </p>
                    ) : (
                        <div className="divide-y divide-border">
                            {recentPosts.map((post) => (
                                <div
                                    key={post.id}
                                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                >
                                    <div className="min-w-0 space-y-1">
                                        <Link
                                            href={`/studio/posts/${post.id}/edit`}
                                            className="font-medium text-sm hover:underline truncate block"
                                        >
                                            {post.title}
                                        </Link>
                                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                            <Badge
                                                variant={post.status === 'published' ? 'success' : 'secondary'}
                                                className="capitalize text-[10px] px-1.5 py-0"
                                            >
                                                {post.status}
                                            </Badge>
                                            {post.category && <span>{post.category.name}</span>}
                                            <span>·</span>
                                            <span>{post.user?.name}</span>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3 text-xs text-muted-foreground shrink-0">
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
                                        <Button asChild variant="outline" size="sm">
                                            <Link href={`/studio/posts/${post.id}/edit`}>Edit</Link>
                                        </Button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </StudioLayout>
    );
}
