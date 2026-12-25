import { Form, Head, router } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import StudioLayout from '@/layouts/StudioLayout';
import type { Tag } from '@/types';

export default function TagsIndex({ tags }: { tags: Tag[] }) {
    const confirm = useConfirm();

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

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">All Topics ({tags.length})</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {tags.length === 0 ? (
                            <p className="text-sm text-muted-foreground py-6 text-center">No topics yet.</p>
                        ) : (
                            <div className="divide-y divide-border">
                                {tags.map((tag) => (
                                    <div key={tag.id} className="py-3 flex items-center justify-between gap-4">
                                        <div className="flex items-center gap-2">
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
                                            className="text-muted-foreground hover:text-destructive"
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
            </div>
        </StudioLayout>
    );
}
