import { Form, Link, router, usePage } from '@inertiajs/react';
import { ArrowLeft, Clock, Eye, MessageSquare, Pencil, Reply, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import CommentContent from '@/components/CommentContent';
import ImageLightbox, { type LightboxImage } from '@/components/ImageLightbox';
import UserAvatar from '@/components/UserAvatar';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { sanitizeArticleHtml } from '@/lib/sanitize';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import PublicLayout from '@/layouts/PublicLayout';
import type { Comment, Post, SharedProps } from '@/types';

type CommentNode = Comment & { replies: CommentNode[] };

function buildCommentTree(comments: Comment[]): CommentNode[] {
    const map = new Map<number, CommentNode>();
    for (const c of comments) {
        map.set(c.id, { ...c, replies: [] });
    }
    const roots: CommentNode[] = [];
    for (const c of comments) {
        const node = map.get(c.id)!;
        if (c.parent_id !== null && map.has(c.parent_id)) {
            map.get(c.parent_id)!.replies.push(node);
        } else {
            roots.push(node);
        }
    }
    return roots;
}

const COMMENTS_PAGE_SIZE = 10;

function containsComment(node: CommentNode, targetId: number): boolean {
    if (node.id === targetId) return true;
    return node.replies.some((r) => containsComment(r, targetId));
}

export default function BlogShow({ post }: { post: Post }) {
    const page = usePage<SharedProps>();
    const currentUser = page.props.auth?.user;
    const confirm = useConfirm();
    const [replyingToId, setReplyingToId] = useState<number | null>(null);
    const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
    const [editBody, setEditBody] = useState('');
    const [editProcessing, setEditProcessing] = useState(false);
    const [lightboxImage, setLightboxImage] = useState<LightboxImage | null>(null);
    const [visibleRootCount, setVisibleRootCount] = useState(COMMENTS_PAGE_SIZE);
    const [highlightedCommentId, setHighlightedCommentId] = useState<number | null>(null);

    const safeHtml = useMemo(() => sanitizeArticleHtml(post.content), [post.content]);
    const commentTree = useMemo(() => buildCommentTree(post.comments ?? []), [post.comments]);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        let highlightTimer: number | undefined;
        let scrollTimer: number | undefined;

        function focusCommentFromHash() {
            const match = /^#comment-(\d+)$/.exec(window.location.hash);
            if (!match) return;
            const targetId = Number(match[1]);
            if (!targetId) return;

            const rootIdx = commentTree.findIndex((node) => containsComment(node, targetId));
            if (rootIdx >= 0) {
                setVisibleRootCount((prev) => {
                    const needed = Math.ceil((rootIdx + 1) / COMMENTS_PAGE_SIZE) * COMMENTS_PAGE_SIZE;
                    return Math.max(prev, needed);
                });
            }

            setHighlightedCommentId(targetId);
            scrollTimer = window.setTimeout(() => {
                document.getElementById(`comment-${targetId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 80);
            highlightTimer = window.setTimeout(() => {
                setHighlightedCommentId((curr) => (curr === targetId ? null : curr));
            }, 2600);
        }

        focusCommentFromHash();
        window.addEventListener('hashchange', focusCommentFromHash);
        return () => {
            window.removeEventListener('hashchange', focusCommentFromHash);
            if (highlightTimer) window.clearTimeout(highlightTimer);
            if (scrollTimer) window.clearTimeout(scrollTimer);
        };
    }, [commentTree]);

    function handleArticleContentClick(e: React.MouseEvent<HTMLDivElement>) {
        const target = e.target;
        if (!(target instanceof HTMLImageElement)) return;
        if (target.closest('a[href]')) return;
        const src = target.currentSrc || target.src;
        if (!src) return;
        setLightboxImage({
            src,
            alt: target.alt || post.title,
            caption: target.closest('figure')?.querySelector('figcaption')?.textContent?.trim() || undefined,
        });
    }

    const visibleComments = commentTree.slice(0, visibleRootCount);
    const remainingRootComments = Math.max(0, commentTree.length - visibleComments.length);

    function canEditComment(comment: Comment): boolean {
        if (!currentUser) return false;
        if (currentUser.role === 'admin') return true;
        return comment.user_id !== null && comment.user_id === currentUser.id;
    }

    function canDeleteComment(comment: Comment): boolean {
        if (!currentUser) return false;
        if (currentUser.role === 'admin') return true;
        if (comment.user_id !== null && comment.user_id === currentUser.id) return true;
        return post.user_id === currentUser.id;
    }

    function startEditComment(comment: Comment) {
        setReplyingToId(null);
        setEditingCommentId(comment.id);
        setEditBody(comment.body);
    }

    function submitEditComment(commentId: number, e: React.FormEvent) {
        e.preventDefault();
        if (!editBody.trim()) return;
        setEditProcessing(true);
        router.patch(
            `/studio/comments/${commentId}`,
            { body: editBody },
            {
                preserveScroll: true,
                onSuccess: () => setEditingCommentId(null),
                onFinish: () => setEditProcessing(false),
            },
        );
    }

    async function deleteComment(comment: Comment) {
        const ok = await confirm({
            title: 'Delete comment?',
            description: `Are you sure you want to delete this comment by ${comment.author_name}? This action cannot be undone.`,
            confirmLabel: 'Delete',
            variant: 'destructive',
        });
        if (ok) {
            router.delete(`/studio/comments/${comment.id}`, { preserveScroll: true });
        }
    }

    function renderCommentNode(comment: CommentNode, depth: number, idx: number) {
        const isReplying = replyingToId === comment.id;
        const isEditing = editingCommentId === comment.id;
        const isHighlighted = highlightedCommentId === comment.id;

        return (
            <div key={comment.id} id={`comment-${comment.id}`} className="scroll-mt-24">
                <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: Math.min(idx * 0.03, 0.2) }}
                    className={`rounded-xl border border-border bg-card p-3.5 sm:p-5 space-y-2.5 transition-shadow ${
                        isHighlighted ? 'ring-2 ring-primary/50 border-primary/40' : ''
                    }`}
                >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                            <UserAvatar src={comment.user?.avatar} name={comment.author_name} size="sm" />
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-medium text-foreground">{comment.author_name}</span>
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
                                    {new Date(comment.created_at).toLocaleString('en-US', {
                                        month: 'short',
                                        day: 'numeric',
                                        year: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                    })}
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-1">
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                                onClick={() => {
                                    setEditingCommentId(null);
                                    setReplyingToId(isReplying ? null : comment.id);
                                }}
                            >
                                <Reply className="h-3.5 w-3.5" />
                                Reply
                            </Button>

                            {canEditComment(comment) && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 text-muted-foreground hover:text-foreground"
                                    onClick={() => (isEditing ? setEditingCommentId(null) : startEditComment(comment))}
                                    title="Edit comment"
                                >
                                    <Pencil className="h-3.5 w-3.5" />
                                </Button>
                            )}

                            {canDeleteComment(comment) && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                    onClick={() => void deleteComment(comment)}
                                    title="Delete comment"
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                            )}
                        </div>
                    </div>

                    {isEditing ? (
                        <form onSubmit={(e) => submitEditComment(comment.id, e)} className="space-y-3 pt-1">
                            <Textarea
                                value={editBody}
                                onChange={(e) => setEditBody(e.target.value)}
                                rows={3}
                                required
                            />
                            <div className="flex justify-end gap-2">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setEditingCommentId(null)}
                                >
                                    Cancel
                                </Button>
                                <Button type="submit" size="sm" disabled={editProcessing}>
                                    {editProcessing ? 'Saving…' : 'Save Changes'}
                                </Button>
                            </div>
                        </form>
                    ) : (
                        <CommentContent body={comment.body} onImageClick={setLightboxImage} />
                    )}

                    {isReplying && (
                        <div className="pt-3 mt-3 border-t border-border">
                            <Form
                                action={`/posts/${post.slug}/comments`}
                                method="post"
                                resetOnSuccess={['body', 'author_name']}
                                onSuccess={() => setReplyingToId(null)}
                                options={{ preserveScroll: true }}
                                className="space-y-3"
                            >
                                {({ errors, processing }) => (
                                    <>
                                        <input type="hidden" name="parent_id" value={comment.id} />

                                        {!currentUser && (
                                            <div className="space-y-1">
                                                <Label htmlFor={`reply-author-${comment.id}`} className="text-xs">
                                                    Your Name (Anonymous)
                                                </Label>
                                                <Input
                                                    id={`reply-author-${comment.id}`}
                                                    name="author_name"
                                                    placeholder="Enter your name"
                                                    required
                                                />
                                                {errors.author_name && (
                                                    <p className="text-xs text-destructive">{errors.author_name}</p>
                                                )}
                                            </div>
                                        )}

                                        <div className="space-y-1">
                                            <Label htmlFor={`reply-body-${comment.id}`} className="text-xs">
                                                Reply to {comment.author_name}
                                            </Label>
                                            <Textarea
                                                id={`reply-body-${comment.id}`}
                                                name="body"
                                                rows={2}
                                                placeholder="Write a reply…"
                                                required
                                            />
                                            {errors.body && <p className="text-xs text-destructive">{errors.body}</p>}
                                        </div>

                                        <div className="flex justify-end gap-2">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => setReplyingToId(null)}
                                            >
                                                Cancel
                                            </Button>
                                            <Button type="submit" size="sm" disabled={processing}>
                                                {processing ? 'Posting…' : 'Post Reply'}
                                            </Button>
                                        </div>
                                    </>
                                )}
                            </Form>
                        </div>
                    )}
                </motion.div>

                {comment.replies.length > 0 &&
                    (depth < 3 ? (
                        <div className="relative">
                            {comment.replies.map((reply, rIdx) => {
                                const isLast = rIdx === comment.replies.length - 1;
                                return (
                                    <div key={reply.id} className="relative pl-8 sm:pl-10 pt-3">
                                        {!isLast && (
                                            <span
                                                aria-hidden="true"
                                                className="pointer-events-none absolute left-4 sm:left-5 top-0 bottom-0 w-px bg-border"
                                            />
                                        )}
                                        <span
                                            aria-hidden="true"
                                            className="pointer-events-none absolute left-4 sm:left-5 top-0 h-[40px] sm:h-[46px] w-4 sm:w-5 rounded-bl-xl border-b border-l border-border"
                                        />
                                        {renderCommentNode(reply, depth + 1, rIdx)}
                                    </div>
                                );
                            })}
                        </div>
                    ) : (
                        <div className="pt-3 space-y-3">
                            {comment.replies.map((reply, rIdx) => renderCommentNode(reply, depth + 1, rIdx))}
                        </div>
                    ))}
            </div>
        );
    }

    return (
        <PublicLayout>
            <article className="mx-auto max-w-5xl px-3 sm:px-6 lg:px-10 pt-5 sm:pt-8 pb-10 sm:pb-12">
                <Link
                    href="/"
                    className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-6"
                >
                    <ArrowLeft className="h-4 w-4" />
                    All articles
                </Link>

                <div className="rounded-2xl border border-border bg-card p-4 sm:p-8 lg:p-10 shadow-xs min-w-0 overflow-x-clip">
                    <header className="space-y-4">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            {post.status === 'draft' && <Badge variant="destructive">Draft Preview</Badge>}
                            {post.category && (
                                <Link href={`/search?category=${post.category.slug}`}>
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

                        <h1 className="font-serif text-2xl sm:text-4xl lg:text-5xl leading-[1.18] sm:leading-[1.12] tracking-tight text-foreground">
                            {post.title}
                        </h1>

                        {post.excerpt && (
                            <p className="text-sm sm:text-lg text-muted-foreground leading-relaxed">{post.excerpt}</p>
                        )}

                        {post.tags && post.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                                {post.tags.map((tag) => (
                                    <Link
                                        key={tag.id}
                                        href={`/search?tag=${tag.slug}`}
                                        className="rounded-md border border-border bg-card px-2.5 py-0.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
                                    >
                                        #{tag.name}
                                    </Link>
                                ))}
                            </div>
                        )}
                    </header>

                    {post.cover_image && (
                        <button
                            type="button"
                            onClick={() => setLightboxImage({ src: post.cover_image!, alt: post.title })}
                            className="group mt-8 block w-full aspect-[16/9] overflow-hidden rounded-xl border border-border bg-muted cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            aria-label={`View full cover image: ${post.title}`}
                        >
                            <img
                                src={post.cover_image}
                                alt={post.title}
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
                            />
                        </button>
                    )}

                    <Separator className="my-8" />

                    <div
                        className="prose-editorial prose-zoomable"
                        onClick={handleArticleContentClick}
                        dangerouslySetInnerHTML={{ __html: safeHtml }}
                    />
                </div>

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
                        <h2 className="font-serif text-xl sm:text-2xl tracking-tight text-foreground flex items-center gap-2">
                            <MessageSquare className="h-5 w-5 text-muted-foreground" />
                            Comments ({post.comments?.length ?? 0})
                        </h2>
                    </div>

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
                        {commentTree.length === 0 && (
                            <p className="text-sm text-muted-foreground">No comments yet. Start the conversation.</p>
                        )}

                        {visibleComments.map((comment, idx) => renderCommentNode(comment, 0, idx))}

                        {remainingRootComments > 0 && (
                            <div className="pt-2 flex justify-center">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={() => setVisibleRootCount((prev) => prev + COMMENTS_PAGE_SIZE)}
                                >
                                    Load comments ({remainingRootComments} more)
                                </Button>
                            </div>
                        )}
                    </div>
                </section>
            </article>

            <ImageLightbox image={lightboxImage} onClose={() => setLightboxImage(null)} />
        </PublicLayout>
    );
}
