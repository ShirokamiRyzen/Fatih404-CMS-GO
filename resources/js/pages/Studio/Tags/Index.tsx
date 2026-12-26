import { Form, Head, router } from '@inertiajs/react';
import { Search, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import PaginationBar from '@/components/PaginationBar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import StudioLayout from '@/layouts/StudioLayout';
import type { Paginator, Tag } from '@/types';

export default function TagsIndex({ tags, filters }: { tags: Paginator<Tag>; filters: { q: string } }) {
    const confirm = useConfirm();
    const [q, setQ] = useState(filters?.q || '');

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        const trimmed = q.trim();
        router.get('/studio/tags', trimmed ? { q: trimmed } : {}, { preserveState: true, replace: true });
    }

    function clearSearch() {
        setQ('');
        router.get('/studio/tags', {}, { preserveState: true, replace: true });
    }

    async function handleDelete(tag: Tag) {
        const ok = await confirm({
            title: `Delete topic #${tag.name}?`,
            description: 'This topic hashtag will be detached from all articles.',
            confirmLabel: 'Delete',
            variant: 'destructive',
        });
        if (ok) {
            router.delete(`/studio/tags/${tag.id}`);
        }
    }

    return (
        <StudioLayout title="Topics & Hashtags">
            <Head title="Topics" />

            <div className="grid gap-6 lg:grid-cols-[340px_1fr] min-w-0">
                <Card className="h-fit min-w-0">
                    <CardHeader>
                        <CardTitle className="text-base">Add Topic</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Form action="/studio/tags" method="post" resetOnSuccess className="space-y-4">
                            {({ errors, processing }) => (
                                <>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="name">Topic / Hashtag</Label>
                                        <Input id="name" name="name" placeholder="golang" required />
                                        {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                                    </div>
                                    <Button type="submit" disabled={processing} className="w-full">
                                        {processing ? 'Saving…' : 'Create Topic'}
                                    </Button>
                                </>
                            )}
                        </Form>
                    </CardContent>
                </Card>

                <div className="space-y-4 min-w-0">
                    <Card>
                        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <CardTitle className="text-base">All Topics ({tags.total})</CardTitle>
                            <form onSubmit={handleSearch} className="flex gap-2 w-full sm:w-auto">
                                <div className="relative flex-1 sm:w-56">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        value={q}
                                        onChange={(e) => setQ(e.target.value)}
                                        placeholder="Search topics…"
                                        className="pl-9 h-9"
                                    />
                                </div>
                                <Button type="submit" variant="secondary" size="sm">
                                    Filter
                                </Button>
                                {filters?.q && (
                                    <Button type="button" variant="ghost" size="sm" onClick={clearSearch}>
                                        <X className="h-3.5 w-3.5" />
                                    </Button>
                                )}
                            </form>
                        </CardHeader>
                        <CardContent>
                            {tags.data.length === 0 ? (
                                <p className="text-sm text-muted-foreground py-6 text-center">No topics found.</p>
                            ) : (
                                <div className="divide-y divide-border">
                                    {tags.data.map((tag) => (
                                        <div key={tag.id} className="py-3 flex items-center justify-between gap-4">
                                            <div className="flex flex-wrap items-center gap-2 min-w-0">
                                                <span className="font-medium text-sm">#{tag.name}</span>
                                                <Badge variant="outline" className="text-[11px] font-mono">
                                                    {tag.slug}
                                                </Badge>
                                                <Badge variant="secondary" className="text-[11px]">
                                                    {tag.posts_count ?? 0} posts
                                                </Badge>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="text-muted-foreground hover:text-destructive shrink-0"
                                                onClick={() => handleDelete(tag)}
                                                title="Delete"
                                            >
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>

                    <PaginationBar paginator={tags} />
                </div>
            </div>
        </StudioLayout>
    );
}
