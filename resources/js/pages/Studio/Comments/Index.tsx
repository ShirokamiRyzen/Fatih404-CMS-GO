import { Head, Link, router } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import CommentContent from '@/components/CommentContent';
import UserAvatar from '@/components/UserAvatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import StudioLayout from '@/layouts/StudioLayout';
import type { Comment, Paginator } from '@/types';

export default function CommentsIndex({ comments }: { comments: Paginator<Comment> }) {
    function handleDelete(comment: Comment) {
        if (confirm('Delete this comment?')) {
            router.delete(`/studio/comments/${comment.id}`);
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
                                    <CommentContent body={comment.body} />
                                </div>

                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="text-muted-foreground hover:text-destructive shrink-0"
                                    onClick={() => handleDelete(comment)}
                                    title="Delete comment"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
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
