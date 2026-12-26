import { Head, Link, router, usePage } from '@inertiajs/react';
import { Clock, ExternalLink, Pencil, Reply, Search, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import CommentContent from '@/components/CommentContent';
import PaginationBar from '@/components/PaginationBar';
import UserAvatar from '@/components/UserAvatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import StudioLayout from '@/layouts/StudioLayout';
import type { Comment, Paginator, SharedProps } from '@/types';

interface CommentFilters {
    q: string;
    type: string;
    post_id: number;
}

interface PostOption {
    id: number;
    title: string;
    slug: string;
}

function formatDateTime(iso: string): string {
    return new Date(iso).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    });
}

export default function CommentsIndex({
    comments,
    filters,
    posts,
}: {
    comments: Paginator<Comment>;
    filters: CommentFilters;
    posts: PostOption[];
}) {
    const currentUser = usePage<SharedProps>().props.auth?.user;
    const confirm = useConfirm();
    const [q, setQ] = useState(filters?.q || '');
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editBody, setEditBody] = useState('');
    const [saving, setSaving] = useState(false);

    const [replyingId, setReplyingId] = useState<number | null>(null);
    const [replyBody, setReplyBody] = useState('');
    const [replying, setReplying] = useState(false);

    function applyFilter(patch: Partial<CommentFilters>) {
        const merged = {
            q: filters?.q || '',
            type: filters?.type || '',
            post_id: filters?.post_id || 0,
            ...patch,
        };
        const next: Record<string, string | number> = {};
        if (merged.q) next.q = merged.q;
        if (merged.type) next.type = merged.type;
        if (merged.post_id > 0) next.post_id = merged.post_id;
        router.get('/studio/comments', next, { preserveState: true, replace: true });
    }

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        applyFilter({ q: q.trim() });
    }

    function clearFilters() {
        setQ('');
        router.get('/studio/comments', {}, { preserveState: true, replace: true });
    }

    function canEdit(comment: Comment): boolean {
        if (!currentUser) return false;
        if (currentUser.role === 'admin') return true;
        return comment.user_id !== null && comment.user_id === currentUser.id;
    }

    function startEdit(comment: Comment) {
        setReplyingId(null);
        setEditingId(comment.id);
        setEditBody(comment.body);
    }

    function startReply(comment: Comment) {
        setEditingId(null);
        if (replyingId === comment.id) {
            setReplyingId(null);
            return;
        }
        setReplyingId(comment.id);
        setReplyBody('');
    }

    function submitEdit(commentId: number, e: React.FormEvent) {
        e.preventDefault();
        if (!editBody.trim()) return;
        setSaving(true);
        router.patch(
            `/studio/comments/${commentId}`,
            { body: editBody },
            {
                preserveScroll: true,
                onSuccess: () => setEditingId(null),
                onFinish: () => setSaving(false),
            },
        );
    }

    function submitReply(commentId: number, e: React.FormEvent) {
        e.preventDefault();
        if (!replyBody.trim()) return;
        setReplying(true);
        router.post(
            `/studio/comments/${commentId}/reply`,
            { body: replyBody },
            {
                preserveScroll: true,
                onSuccess: () => {
                    setReplyingId(null);
                    setReplyBody('');
                },
                onFinish: () => setReplying(false),
            },
        );
    }

    async function handleDelete(comment: Comment) {
        const ok = await confirm({
            title: 'Delete comment?',
            description: `Delete this comment by ${comment.author_name}? This action cannot be undone.`,
            confirmLabel: 'Delete',
            variant: 'destructive',
        });
        if (ok) {
            router.delete(`/studio/comments/${comment.id}`, { preserveScroll: true });
        }
    }

    const hasFilters = Boolean(filters?.q) || Boolean(filters?.type) || (filters?.post_id ?? 0) > 0;

    return (
        <StudioLayout title="Comments">
            <Head title="Comments" />

            <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
                <form onSubmit={handleSearch} className="flex gap-2 flex-1 max-w-md">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            placeholder="Search comment or author…"
                            className="pl-9"
                        />
                    </div>
                    <Button type="submit" variant="secondary">
                        Filter
                    </Button>
                </form>

                <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5">
                        {[
                            { value: '', label: 'All' },
                            { value: 'root', label: 'Top-level' },
                            { value: 'reply', label: 'Replies' },
                        ].map((opt) => (
                            <Button
                                key={opt.value || 'all'}
                                size="sm"
                                variant={(filters?.type || '') === opt.value ? 'default' : 'outline'}
                                onClick={() => applyFilter({ type: opt.value })}
                            >
                                {opt.label}
                            </Button>
                        ))}
                    </div>

                    {posts.length > 0 && (
                        <select
                            aria-label="Filter by article"
                            value={filters?.post_id || ''}
                            onChange={(e) => applyFilter({ post_id: Number(e.target.value) || 0 })}
                            className="h-9 max-w-[220px] rounded-md border border-input bg-card px-2.5 text-sm text-foreground"
                        >
                            <option value="">All articles</option>
                            {posts.map((p) => (
                                <option key={p.id} value={p.id}>
                                    {p.title}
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
                {comments.data.length === 0 ? (
                    <div className="py-12 text-center text-sm text-muted-foreground">No comments found.</div>
                ) : (
                    <div className="divide-y divide-border">
                        {comments.data.map((comment) => (
                            <div
                                key={comment.id}
                                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                            >
                                <div className="space-y-2.5 min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                        <UserAvatar src={comment.user?.avatar} name={comment.author_name} size="xs" />
                                        <span className="font-medium text-sm text-foreground">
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
                                        {comment.parent_id !== null && (
                                            <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                                Reply
                                            </Badge>
                                        )}
                                        <span className="inline-flex items-center gap-1 text-muted-foreground">
                                            <Clock className="h-3 w-3" />
                                            {formatDateTime(comment.created_at)}
                                        </span>
                                    </div>

                                    {comment.post && (
                                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
                                            <span>On article:</span>
                                            <Link
                                                href={`/posts/${comment.post.slug}#comment-${comment.id}`}
                                                className="inline-flex items-center gap-1 font-medium text-foreground hover:underline truncate max-w-full"
                                                title="Go to comment on article"
                                            >
                                                <span className="truncate">{comment.post.title}</span>
                                                <ExternalLink className="h-3 w-3 shrink-0" />
                                            </Link>
                                        </div>
                                    )}

                                    {editingId === comment.id ? (
                                        <form onSubmit={(e) => submitEdit(comment.id, e)} className="space-y-2.5 pt-1">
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
                                                    onClick={() => setEditingId(null)}
                                                >
                                                    Cancel
                                                </Button>
                                                <Button type="submit" size="sm" disabled={saving}>
                                                    {saving ? 'Saving…' : 'Save Changes'}
                                                </Button>
                                            </div>
                                        </form>
                                    ) : (
                                        <CommentContent body={comment.body} />
                                    )}

                                    {replyingId === comment.id && (
                                        <form
                                            onSubmit={(e) => submitReply(comment.id, e)}
                                            className="space-y-2.5 pt-3 mt-3 border-t border-border"
                                        >
                                            <Textarea
                                                value={replyBody}
                                                onChange={(e) => setReplyBody(e.target.value)}
                                                rows={2}
                                                placeholder={`Reply to ${comment.author_name}…`}
                                                required
                                            />
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => setReplyingId(null)}
                                                >
                                                    Cancel
                                                </Button>
                                                <Button type="submit" size="sm" disabled={replying}>
                                                    {replying ? 'Posting…' : 'Post Reply'}
                                                </Button>
                                            </div>
                                        </form>
                                    )}
                                </div>

                                <div className="flex items-center gap-1 shrink-0 self-end sm:self-start">
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
                                        onClick={() => startReply(comment)}
                                        title="Reply to comment"
                                    >
                                        <Reply className="h-3.5 w-3.5" />
                                        Reply
                                    </Button>
                                    {canEdit(comment) && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                            onClick={() =>
                                                editingId === comment.id ? setEditingId(null) : startEdit(comment)
                                            }
                                            title="Edit comment"
                                        >
                                            <Pencil className="h-4 w-4" />
                                        </Button>
                                    )}
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:text-destructive"
                                        onClick={() => void handleDelete(comment)}
                                        title="Delete comment"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <PaginationBar paginator={comments} />
        </StudioLayout>
    );
}
