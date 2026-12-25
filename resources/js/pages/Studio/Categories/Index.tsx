import { Form, Head, router } from '@inertiajs/react';
import { Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import StudioLayout from '@/layouts/StudioLayout';
import type { Category } from '@/types';

export default function CategoriesIndex({ categories }: { categories: Category[] }) {
    const confirm = useConfirm();

    async function handleDelete(cat: Category) {
        const ok = await confirm({
            title: `Delete category "${cat.name}"?`,
            description: 'Posts in this category will remain published without a category.',
            confirmLabel: 'Delete',
            variant: 'destructive',
        });
        if (ok) {
            router.delete(`/studio/categories/${cat.id}`);
        }
    }

    return (
        <StudioLayout title="Categories">
            <Head title="Categories" />

            <div className="grid gap-6 lg:grid-cols-[340px_1fr] min-w-0">
                <Card className="h-fit min-w-0">
                    <CardHeader>
                        <CardTitle className="text-base">Add Category</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Form action="/studio/categories" method="post" resetOnSuccess className="space-y-4">
                            {({ errors, processing }) => (
                                <>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="name">Name</Label>
                                        <Input id="name" name="name" placeholder="Engineering" required />
                                        {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                                    </div>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="description">Description (optional)</Label>
                                        <Input id="description" name="description" placeholder="Short summary…" />
                                        {errors.description && (
                                            <p className="text-xs text-destructive">{errors.description}</p>
                                        )}
                                    </div>
                                    <Button type="submit" disabled={processing} className="w-full">
                                        {processing ? 'Saving…' : 'Create Category'}
                                    </Button>
                                </>
                            )}
                        </Form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">All Categories ({categories.length})</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {categories.length === 0 ? (
                            <p className="text-sm text-muted-foreground py-6 text-center">No categories yet.</p>
                        ) : (
                            <div className="divide-y divide-border">
                                {categories.map((cat) => (
                                    <div key={cat.id} className="py-3 flex items-center justify-between gap-4">
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2">
                                                <span className="font-medium text-sm">{cat.name}</span>
                                                <Badge variant="outline" className="text-[11px] font-mono">
                                                    /{cat.slug}
                                                </Badge>
                                                <Badge variant="secondary" className="text-[11px]">
                                                    {cat.posts_count ?? 0} posts
                                                </Badge>
                                            </div>
                                            {cat.description && (
                                                <p className="text-xs text-muted-foreground mt-0.5 truncate">
                                                    {cat.description}
                                                </p>
                                            )}
                                        </div>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="text-muted-foreground hover:text-destructive"
                                            onClick={() => handleDelete(cat)}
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
