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
import type { Category, Paginator } from '@/types';

export default function CategoriesIndex({
    categories,
    filters,
}: {
    categories: Paginator<Category>;
    filters: { q: string };
}) {
    const confirm = useConfirm();
    const [q, setQ] = useState(filters?.q || '');

    function handleSearch(e: React.FormEvent) {
        e.preventDefault();
        const trimmed = q.trim();
        router.get('/studio/categories', trimmed ? { q: trimmed } : {}, { preserveState: true, replace: true });
    }

    function clearSearch() {
        setQ('');
        router.get('/studio/categories', {}, { preserveState: true, replace: true });
    }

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

                <div className="space-y-4 min-w-0">
                    <Card>
                        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <CardTitle className="text-base">All Categories ({categories.total})</CardTitle>
                            <form onSubmit={handleSearch} className="flex gap-2 w-full sm:w-auto">
                                <div className="relative flex-1 sm:w-56">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                                    <Input
                                        value={q}
                                        onChange={(e) => setQ(e.target.value)}
                                        placeholder="Search categories…"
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
                            {categories.data.length === 0 ? (
                                <p className="text-sm text-muted-foreground py-6 text-center">No categories found.</p>
                            ) : (
                                <div className="divide-y divide-border">
                                    {categories.data.map((cat) => (
                                        <div key={cat.id} className="py-3 flex items-center justify-between gap-4">
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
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
                                                className="text-muted-foreground hover:text-destructive shrink-0"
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

                    <PaginationBar paginator={categories} />
                </div>
            </div>
        </StudioLayout>
    );
}
