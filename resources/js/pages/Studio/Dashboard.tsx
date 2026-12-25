import { Head, Link } from '@inertiajs/react';
import { Clock, Eye, FileText, MessageSquare, PenLine } from 'lucide-react';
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
        { label: 'Total Articles', value: stats.total_posts },
        { label: 'Published', value: stats.published_posts },
        { label: 'Total Views', value: stats.total_views },
        { label: 'Comments', value: stats.total_comments },
    ];

    return (
        <StudioLayout
            title="Overview"
            actions={
                <Button asChild size="sm">
                    <Link href="/studio/posts/create">
                        <PenLine className="h-4 w-4" />
                        Write Article
                    </Link>
                </Button>
            }
        >
            <Head title="Studio Overview" />

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {cards.map((item) => (
                    <Card key={item.label}>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                                {item.label}
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="text-3xl font-semibold tracking-tight">{item.value}</div>
                        </CardContent>
                    </Card>
                ))}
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
                                <div key={post.id} className="py-3 flex items-center justify-between gap-4">
                                    <div className="min-w-0 space-y-1">
                                        <Link
                                            href={`/studio/posts/${post.id}/edit`}
                                            className="font-medium text-sm hover:underline truncate block"
                                        >
                                            {post.title}
                                        </Link>
                                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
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
