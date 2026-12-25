import { Head, Link, router, usePage } from '@inertiajs/react';
import { Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import CommentContent from '@/components/CommentContent';
import UserAvatar from '@/components/UserAvatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { Textarea } from '@/components/ui/textarea';
import StudioLayout from '@/layouts/StudioLayout';
import type { Comment, Paginator, SharedProps } from '@/types';

export default function CommentsIndex({ comments }: { comments: Paginator<Comment> }) {
    const currentUser = usePage<SharedProps>().props.auth?.user;
    const confirm = useConfirm();
    const [editingId, setEditingId] = useState<number | null>(null);
    const [editBody, setEditBody] = useState('');
    const [saving, setSaving] = useState(false);

    function canEdit(comment: Comment): boolean {
        if (!currentUser) return false;
        if (currentUser.role === 'admin') return true;
        return comment.user_id !== null && comment.user_id === currentUser.id;
    }

    function startEdit(comment: Comment) {
        setEditingId(comment.id);
        setEditBody(comment.body);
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

    return (
        <StudioLayout title="Comments">
            <Head title="Comments" />

            <div className="rounded-xl border border-border bg-card overflow-hidden">
                {comments.data.length === 0 ? (
                    <div className="py-12 text-center text-sm text-muted-foreground">No comments yet.</div>
                ) : (
                    <div className="divide-y divide-border">
                        {comments.data.map((comment) => (
                            <div key={comment.id} className="p-5 flex items-start justify-between gap-4">
                                <div className="space-y-2 min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                        <UserAvatar
                                            src={comment.user?.avatar}
                                            name={comment.author_name}
                                            size="xs"
                                        />
                                        <span className="font-medium text-sm text-foreground">{comment.author_name}</span>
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
                                        {comment.post && (
                                            <>
                                                <span className="text-muted-foreground">on</span>
                                                <Link
                                                    href={`/posts/${comment.post.slug}`}
                                                    className="font-medium hover:underline truncate"
                                                >
                                                    {comment.post.title}
                                                </Link>
                                            </>
                                        )}
                                    </div>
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
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                    {canEdit(comment) && (
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="text-muted-foreground hover:text-foreground"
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
                                        className="text-muted-foreground hover:text-destructive"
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

            {comments.last_page > 1 && (
                <div className="flex items-center justify-center gap-2">
                    {comments.prev_page_url && (
                        <Button asChild variant="outline" size="sm">
                            <Link href={comments.prev_page_url}>Previous</Link>
                        </Button>
                    )}
                    <span className="text-xs text-muted-foreground px-3">
                        Page {comments.current_page} of {comments.last_page}
                    </span>
                    {comments.next_page_url && (
                        <Button asChild variant="outline" size="sm">
                            <Link href={comments.next_page_url}>Next</Link>
                        </Button>
                    )}
                </div>
            )}
        </StudioLayout>
    );
}
