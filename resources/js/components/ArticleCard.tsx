import { Link } from '@inertiajs/react';
import { Clock, Eye, MessageSquare } from 'lucide-react';
import { motion } from 'motion/react';
import UserAvatar from '@/components/UserAvatar';
import { Badge } from '@/components/ui/badge';
import type { Post } from '@/types';

export default function ArticleCard({ post, index = 0 }: { post: Post; index?: number }) {
    return (
        <motion.article
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
                duration: 0.28,
                delay: Math.min(index * 0.04, 0.24),
                ease: [0.22, 1, 0.36, 1],
            }}
            className="group h-full flex flex-col rounded-xl border border-border bg-card shadow-xs overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-foreground/30 hover:shadow-md"
        >
            <Link href={`/posts/${post.slug}`} className="block aspect-[16/9] w-full shrink-0 overflow-hidden bg-muted">
                {post.cover_image ? (
                    <img
                        src={post.cover_image}
                        alt={post.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                ) : (
                    <div className="flex h-full w-full items-center justify-center bg-muted/80 text-xs font-medium text-muted-foreground/70">
                        {post.category?.name || 'Article'}
                    </div>
                )}
            </Link>

            <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    {post.category ? (
                        <Badge variant="secondary" className="font-normal">
                            {post.category.name}
                        </Badge>
                    ) : (
                        <span>Article</span>
                    )}
                    <time dateTime={post.published_at || post.created_at}>
                        {new Date(post.published_at || post.created_at).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric',
                        })}
                    </time>
                </div>

                <Link href={`/posts/${post.slug}`} className="mt-2.5 block">
                    <h2 className="text-base sm:text-[17px] font-semibold leading-snug tracking-tight text-foreground line-clamp-2 min-h-[2.75rem] group-hover:underline underline-offset-4">
                        {post.title}
                    </h2>
                </Link>

                <p className="mt-2 text-[13.5px] text-muted-foreground line-clamp-2 leading-relaxed min-h-[2.75rem]">
                    {post.excerpt || ''}
                </p>

                <div className="mt-auto pt-3.5 flex items-center gap-1.5 overflow-hidden min-h-[1.5rem]">
                    {post.tags && post.tags.length > 0 && (
                        <>
                            {post.tags.slice(0, 3).map((t) => (
                                <span
                                    key={t.id}
                                    className="shrink-0 text-[11px] text-muted-foreground bg-muted px-2 py-0.5 rounded"
                                >
                                    #{t.name}
                                </span>
                            ))}
                            {post.tags.length > 3 && (
                                <span className="shrink-0 text-[11px] text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                                    +{post.tags.length - 3}
                                </span>
                            )}
                        </>
                    )}
                </div>

                <div className="mt-3 pt-3 flex items-center justify-between border-t border-border/60 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1.5 min-w-0">
                        <UserAvatar src={post.user?.avatar} name={post.user?.name || 'Staff'} size="xs" />
                        <span className="truncate">{post.user?.name || 'Staff'}</span>
                    </span>
                    <div className="flex items-center gap-3 shrink-0">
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
                    </div>
                </div>
            </div>
        </motion.article>
    );
}
