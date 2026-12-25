import { Form, Head, Link, router, usePage } from '@inertiajs/react';
import DOMPurify from 'dompurify';
import { ArrowLeft, Clock, Eye, MessageSquare, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo } from 'react';
import CommentContent from '@/components/CommentContent';
import UserAvatar from '@/components/UserAvatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import PublicLayout from '@/layouts/PublicLayout';
import type { Comment, Post, SharedProps } from '@/types';

export default function BlogShow({ post }: { post: Post }) {
    const page = usePage<SharedProps>();
    const currentUser = page.props.auth?.user;
    const flashStatus = typeof page.flash?.status === 'string' ? page.flash.status : page.props.status;

    const safeHtml = useMemo(() => {
        if (typeof window === 'undefined') return post.content;
        return DOMPurify.sanitize(post.content, {
            ADD_TAGS: ['iframe', 'video'],
            ADD_ATTR: ['allow', 'allowfullscreen', 'controls', 'playsinline', 'frameborder', 'target', 'rel'],
        });
    }, [post.content]);

    function canDeleteComment(comment: Comment): boolean {
        if (!currentUser) return false;
        if (currentUser.role === 'admin') return true;
        if (comment.user_id !== null && comment.user_id === currentUser.id) return true;
        return post.user_id === currentUser.id;
    }

    function deleteComment(commentId: number) {
        router.delete(`/studio/comments/${commentId}`, { preserveScroll: true });
    }

    return (
        <PublicLayout>
            <Head title={post.title} />

            <article className="mx-auto max-w-3xl px-4 sm:px-6 pt-10 pb-12">
                <Link
                    href="/"
                    className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-8"
                >
                    <ArrowLeft className="h-4 w-4" />
                    All articles
                </Link>

                <header className="space-y-4">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        {post.status === 'draft' && <Badge variant="destructive">Draft Preview</Badge>}
                        {post.category && (
                            <Link href={`/?category=${post.category.slug}`}>
                                <Badge variant="secondary">{post.category.name}</Badge>
                            </Link>
                        )}
                        <time dateTime={post.published_at || post.created_at}>
                            {new Date(post.published_at || post.created_at).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                            })}
                        </time>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1.5">
                            <UserAvatar src={post.user?.avatar} name={post.user?.name || 'Staff'} size="xs" />
                            <span>{post.user?.name || 'Staff'}</span>
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {post.reading_time || 1} min read
                        </span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                            <Eye className="h-3.5 w-3.5" />
                            {post.views ?? 0} views
                        </span>
                    </div>

                    <h1 className="font-serif text-4xl sm:text-5xl leading-[1.12] tracking-tight text-foreground">
                        {post.title}
                    </h1>

                    {post.excerpt && <p className="text-lg text-muted-foreground leading-relaxed">{post.excerpt}</p>}

                    {post.tags && post.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                            {post.tags.map((tag) => (
                                <Link
                                    key={tag.id}
                                    href={`/?tag=${tag.slug}`}
                                    className="rounded-md border border-border bg-card px-2.5 py-0.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
                                >
                                    #{tag.name}
                                </Link>
                            ))}
                        </div>
                    )}
                </header>

                {post.cover_image && (
                    <div className="mt-8 overflow-hidden rounded-xl border border-border bg-muted">
                        <img src={post.cover_image} alt={post.title} className="w-full max-h-[460px] object-cover" />
                    </div>
                )}

                <Separator className="my-8" />

                <div className="prose-editorial" dangerouslySetInnerHTML={{ __html: safeHtml }} />

                {post.user && (
                    <div className="mt-12 rounded-xl border border-border bg-card p-5 sm:p-6 flex flex-col sm:flex-row items-start gap-4">
                        <UserAvatar src={post.user.avatar} name={post.user.name} size="lg" />
                        <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="font-semibold text-base text-foreground">{post.user.name}</span>
                                <span className="text-xs text-muted-foreground">@{post.user.username}</span>
                                <Badge variant="secondary" className="capitalize text-[10px] px-1.5 py-0">
                                    {post.user.role}
                                </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground leading-relaxed">
                                {post.user.bio || 'Writing notes, essays, and stories on this journal.'}
                            </p>
                        </div>
                    </div>
                )}

                <Separator className="my-12" />

                <section id="comments" className="space-y-8">
                    <div className="flex items-center justify-between">
                        <h2 className="font-serif text-2xl tracking-tight text-foreground flex items-center gap-2">
                            <MessageSquare className="h-5 w-5 text-muted-foreground" />
                            Comments ({post.comments?.length ?? 0})
                        </h2>
                    </div>

                    {flashStatus && (
                        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300">
                            {flashStatus}
                        </div>
                    )}

                    <div className="rounded-xl border border-border bg-card p-5">
                        <Form
                            action={`/posts/${post.slug}/comments`}
                            method="post"
                            resetOnSuccess={['body', 'author_name']}
                            options={{ preserveScroll: true }}
                            className="space-y-4"
                        >
                            {({ errors, processing }) => (
                                <>
                                    {currentUser ? (
                                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                            <UserAvatar src={currentUser.avatar} name={currentUser.name} size="xs" />
                                            <span>Commenting as</span>
                                            <span className="font-medium text-foreground">{currentUser.name}</span>
                                            <Badge variant="secondary" className="capitalize text-[10px] px-1.5 py-0">
                                                {currentUser.role}
                                            </Badge>
                                        </div>
                                    ) : (
                                        <div className="space-y-1.5">
                                            <Label htmlFor="author_name">Your Name (Anonymous)</Label>
                                            <Input
                                                id="author_name"
                                                name="author_name"
                                                placeholder="Enter your name"
                                                required
                                            />
                                            {errors.author_name && (
                                                <p className="text-xs text-destructive">{errors.author_name}</p>
                                            )}
                                        </div>
                                    )}

                                    <div className="space-y-1.5">
                                        <Label htmlFor="body">Comment</Label>
                                        <Textarea
                                            id="body"
                                            name="body"
                                            rows={3}
                                            placeholder="Write a comment… Paste image, GIF, or video/YouTube URLs to embed them automatically."
                                            required
                                        />
                                        {errors.body && <p className="text-xs text-destructive">{errors.body}</p>}
                                    </div>

                                    <div className="flex justify-end">
                                        <Button type="submit" size="sm" disabled={processing}>
                                            {processing ? 'Posting…' : 'Post Comment'}
                                        </Button>
                                    </div>
                                </>
                            )}
                        </Form>
                    </div>

                    <div className="space-y-4">
                        {(!post.comments || post.comments.length === 0) && (
                            <p className="text-sm text-muted-foreground">No comments yet. Start the conversation.</p>
                        )}

                        {post.comments?.map((comment, idx) => (
                            <motion.div
                                key={comment.id}
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.2) }}
                                className="rounded-xl border border-border bg-card p-5 space-y-2.5"
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2.5">
                                        <UserAvatar
                                            src={comment.user?.avatar}
                                            name={comment.author_name}
                                            size="sm"
                                        />
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="text-sm font-medium text-foreground">
                                                {comment.author_name}
                                            </span>
                                            {comment.user ? (
                                                <Badge variant="secondary" className="capitalize text-[10px] px-1.5 py-0">
                                                    {comment.user.role}
                                                </Badge>
                                            ) : (
                                                <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                                    Anonymous
                                                </Badge>
                                            )}
                                            <span className="text-xs text-muted-foreground">
                                                {new Date(comment.created_at).toLocaleDateString('en-US', {
                                                    month: 'short',
                                                    day: 'numeric',
                                                    year: 'numeric',
                                                })}
                                            </span>
                                        </div>
                                    </div>

                                    {canDeleteComment(comment) && (
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                            onClick={() => deleteComment(comment.id)}
                                            title="Delete comment"
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                    )}
                                </div>

                                <CommentContent body={comment.body} />
                            </motion.div>
                        ))}
                    </div>
                </section>
            </article>
        </PublicLayout>
    );
}
