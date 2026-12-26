import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    Code2,
    Columns2,
    ExternalLink,
    Eye,
    Globe,
    ImagePlus,
    PenLine,
    Plus,
    Trash2,
    X,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import RichTextEditor from '@/components/editor/RichTextEditor';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';
import StudioLayout from '@/layouts/StudioLayout';
import { sanitizeArticleHtml } from '@/lib/sanitize';
import { cn } from '@/lib/utils';
import type { Category, Post, Tag } from '@/types';

type ViewMode = 'write' | 'split' | 'preview';
type EditorFormat = 'visual' | 'html';

const HTML_SNIPPETS = [
    {
        label: '2-Col Grid',
        html: `\n<div class="grid-2">\n  <div>\n    <h3>Column 1</h3>\n    <p>First column content…</p>\n  </div>\n  <div>\n    <h3>Column 2</h3>\n    <p>Second column content…</p>\n  </div>\n</div>\n`,
    },
    {
        label: 'Callout',
        html: `\n<div class="callout-tip">\n  <strong>Tip:</strong> Highlight key takeaways or notes here.\n</div>\n`,
    },
    {
        label: 'Figure',
        html: `\n<figure>\n  <img src="/storage/uploads/images/your-image.jpg" alt="Description" />\n  <figcaption>Image caption goes here</figcaption>\n</figure>\n`,
    },
    {
        label: 'Table',
        html: `\n<table>\n  <thead>\n    <tr><th>Feature</th><th>Details</th></tr>\n  </thead>\n  <tbody>\n    <tr><td>Item 1</td><td>Description 1</td></tr>\n    <tr><td>Item 2</td><td>Description 2</td></tr>\n  </tbody>\n</table>\n`,
    },
    {
        label: 'Details',
        html: `\n<details>\n  <summary>Click to expand details</summary>\n  <p>Hidden details content goes here.</p>\n</details>\n`,
    },
    {
        label: 'Math (LaTeX)',
        html: `\n<div data-type="block-math" data-latex="E = mc^2"></div>\n`,
    },
];

function formatDateInput(iso: string | null): string {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toISOString().slice(0, 16);
}

export default function PostEditor({
    post,
    categories,
    allTags,
}: {
    post: Post | null;
    categories: Category[];
    allTags: Tag[];
}) {
    const isEditing = Boolean(post);
    const coverInputRef = useRef<HTMLInputElement>(null);
    const htmlImageInputRef = useRef<HTMLInputElement>(null);
    const [tagInput, setTagInput] = useState('');
    const [uploadingCover, setUploadingCover] = useState(false);
    const [uploadingHtmlImg, setUploadingHtmlImg] = useState(false);
    const [viewMode, setViewMode] = useState<ViewMode>('write');
    const [editorFormat, setEditorFormat] = useState<EditorFormat>('visual');

    const {
        data,
        setData,
        post: submitPost,
        put,
        processing,
        errors,
    } = useForm({
        title: post?.title || '',
        excerpt: post?.excerpt || '',
        content: post?.content || '<p></p>',
        cover_image: post?.cover_image || '',
        meta_title: post?.meta_title || '',
        meta_description: post?.meta_description || '',
        og_image: post?.og_image || '',
        category_id: post?.category_id ? String(post.category_id) : '',
        tags: post?.tags?.map((t) => t.name) || ([] as string[]),
        status: (post?.status || 'draft') as 'draft' | 'published',
        published_at: formatDateInput(post?.published_at || null),
    });

    const sanitizedPreview = useMemo(() => sanitizeArticleHtml(data.content), [data.content]);

    const selectedCategory = categories.find((c) => String(c.id) === data.category_id);

    const estimatedReadingMinutes = useMemo(() => {
        const plain = data.content.replace(/<[^>]*>/g, ' ').trim();
        const words = plain ? plain.split(/\s+/).length : 0;
        return Math.max(1, Math.ceil(words / 200));
    }, [data.content]);

    function addTag(raw: string) {
        const clean = raw.trim().replace(/^#/, '');
        if (!clean) return;
        if (!data.tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
            setData('tags', [...data.tags, clean]);
        }
        setTagInput('');
    }

    function removeTag(tag: string) {
        setData(
            'tags',
            data.tags.filter((t) => t !== tag),
        );
    }

    async function handleCoverUpload(file: File) {
        setUploadingCover(true);
        try {
            const formData = new FormData();
            formData.append('file', file);
            const res = await fetch('/studio/media', {
                method: 'POST',
                headers: { 'Sec-Fetch-Site': 'same-origin', Accept: 'application/json' },
                body: formData,
            });
            if (res.ok) {
                const json = (await res.json()) as { url: string };
                setData('cover_image', json.url);
            }
        } finally {
            setUploadingCover(false);
        }
    }

    async function handleHtmlImageUpload(file: File) {
        setUploadingHtmlImg(true);
        try {
            const formData = new FormData();
            formData.append('file', file);
            const res = await fetch('/studio/media', {
                method: 'POST',
                headers: { 'Sec-Fetch-Site': 'same-origin', Accept: 'application/json' },
                body: formData,
            });
            if (res.ok) {
                const json = (await res.json()) as { url: string };
                setData(
                    'content',
                    `${data.content}\n<figure>\n  <img src="${json.url}" alt="${file.name}" />\n  <figcaption></figcaption>\n</figure>\n`,
                );
            }
        } finally {
            setUploadingHtmlImg(false);
        }
    }

    function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        const payload = {
            ...data,
            category_id: data.category_id ? Number(data.category_id) : null,
            excerpt: data.excerpt.trim() || null,
            cover_image: data.cover_image.trim() || null,
            meta_title: data.meta_title.trim() || null,
            meta_description: data.meta_description.trim() || null,
            og_image: data.og_image.trim() || null,
            published_at: data.published_at.trim() || null,
        };

        if (isEditing && post) {
            router.put(`/studio/posts/${post.id}`, payload);
        } else {
            router.post('/studio/posts', payload);
        }
    }

    const confirm = useConfirm();

    async function handleDelete() {
        if (!post) return;
        const ok = await confirm({
            title: `Delete "${post.title}"?`,
            description: 'This article and all its comments will be permanently deleted.',
            confirmLabel: 'Delete',
            variant: 'destructive',
        });
        if (ok) {
            router.delete(`/studio/posts/${post.id}`);
        }
    }

    void submitPost;
    void put;

    const previewCard = (
        <div className="rounded-xl border border-border bg-card p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <Badge variant={data.status === 'published' ? 'success' : 'secondary'} className="capitalize">
                    {data.status}
                </Badge>
                {selectedCategory && <Badge variant="outline">{selectedCategory.name}</Badge>}
                <span>
                    {data.published_at
                        ? new Date(data.published_at).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric',
                          })
                        : 'Today'}
                </span>
                <span className="inline-flex items-center gap-1">
                    <ClockIcon />
                    {estimatedReadingMinutes} min read
                </span>
            </div>

            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-foreground leading-tight">
                {data.title.trim() || 'Untitled article'}
            </h2>

            {data.excerpt.trim() && <p className="text-base text-muted-foreground leading-relaxed">{data.excerpt}</p>}

            {data.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                    {data.tags.map((tag) => (
                        <span
                            key={tag}
                            className="rounded-md border border-border bg-muted/50 px-2.5 py-0.5 text-xs text-muted-foreground"
                        >
                            #{tag}
                        </span>
                    ))}
                </div>
            )}

            {data.cover_image.trim() && (
                <div className="aspect-[16/9] overflow-hidden rounded-lg border border-border bg-muted">
                    <img src={data.cover_image} alt={data.title || 'Cover'} className="h-full w-full object-cover" />
                </div>
            )}

            <Separator />

            <div
                className="prose-editorial min-h-[280px]"
                dangerouslySetInnerHTML={{
                    __html: sanitizedPreview || '<p class="text-muted-foreground">Nothing to preview yet.</p>',
                }}
            />
        </div>
    );

    const editorArea =
        editorFormat === 'visual' ? (
            <RichTextEditor content={data.content} onChange={(html) => setData('content', html)} />
        ) : (
            <div className="rounded-xl border border-border bg-card overflow-hidden">
                <div className="flex flex-wrap items-center gap-1.5 border-b border-border bg-muted/40 px-3 py-2">
                    <span className="text-[11px] font-medium text-muted-foreground mr-1">Insert layout:</span>
                    {HTML_SNIPPETS.map((s) => (
                        <Button
                            key={s.label}
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-7 px-2 text-xs"
                            onClick={() => setData('content', data.content + s.html)}
                        >
                            + {s.label}
                        </Button>
                    ))}
                    <input
                        ref={htmlImageInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) void handleHtmlImageUpload(file);
                            e.target.value = '';
                        }}
                    />
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-xs"
                        disabled={uploadingHtmlImg}
                        onClick={() => htmlImageInputRef.current?.click()}
                    >
                        <ImagePlus className="h-3.5 w-3.5" />
                        {uploadingHtmlImg ? 'Uploading…' : 'Upload Img'}
                    </Button>
                </div>
                <Textarea
                    value={data.content}
                    onChange={(e) => setData('content', e.target.value)}
                    rows={20}
                    spellCheck={false}
                    className="border-0 rounded-none font-mono text-xs leading-relaxed min-h-[440px] focus-visible:ring-0"
                    placeholder="<p>Write rich HTML here…</p>"
                />
            </div>
        );

    return (
        <StudioLayout
            title={isEditing ? 'Edit Article' : 'New Article'}
            actions={
                <div className="flex items-center gap-2">
                    <div className="inline-flex items-center rounded-lg border border-border bg-muted p-0.5">
                        {(
                            [
                                { id: 'write', label: 'Write', icon: PenLine },
                                { id: 'split', label: 'Split', icon: Columns2 },
                                { id: 'preview', label: 'Preview', icon: Eye },
                            ] as const
                        ).map((mode) => {
                            const Icon = mode.icon;
                            const active = viewMode === mode.id;
                            return (
                                <button
                                    key={mode.id}
                                    type="button"
                                    onClick={() => setViewMode(mode.id)}
                                    className={cn(
                                        'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                                        active
                                            ? 'bg-card text-foreground shadow-xs'
                                            : 'text-muted-foreground hover:text-foreground',
                                    )}
                                >
                                    <Icon className="h-3.5 w-3.5" />
                                    <span className="hidden sm:inline">{mode.label}</span>
                                </button>
                            );
                        })}
                    </div>

                    <Button asChild variant="outline" size="sm">
                        <Link href="/studio/posts">
                            <ArrowLeft className="h-4 w-4" />
                            <span className="hidden sm:inline">Back</span>
                        </Link>
                    </Button>
                    {post && (
                        <Button asChild variant="outline" size="sm">
                            <Link href={`/posts/${post.slug}`}>
                                <ExternalLink className="h-4 w-4" />
                                <span className="hidden sm:inline">Open</span>
                            </Link>
                        </Button>
                    )}
                </div>
            }
        >
            <Head title={isEditing ? `Edit: ${post?.title}` : 'New Article'} />

            <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[1fr_320px] min-w-0">
                <div className="space-y-5 min-w-0">
                    {viewMode !== 'preview' && (
                        <>
                            <div className="space-y-1.5">
                                <Label htmlFor="title">Title</Label>
                                <Input
                                    id="title"
                                    value={data.title}
                                    onChange={(e) => setData('title', e.target.value)}
                                    placeholder="Article title…"
                                    className="h-11 text-base font-medium"
                                    required
                                />
                                {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="excerpt">Excerpt</Label>
                                <Textarea
                                    id="excerpt"
                                    rows={2}
                                    value={data.excerpt}
                                    onChange={(e) => setData('excerpt', e.target.value)}
                                    placeholder="A concise summary shown on the blog index…"
                                />
                                {errors.excerpt && <p className="text-xs text-destructive">{errors.excerpt}</p>}
                            </div>

                            <div className="flex items-center justify-between gap-2">
                                <Label>Content</Label>
                                <div className="inline-flex items-center rounded-md border border-border bg-muted p-0.5">
                                    <button
                                        type="button"
                                        onClick={() => setEditorFormat('visual')}
                                        className={cn(
                                            'inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                                            editorFormat === 'visual'
                                                ? 'bg-card text-foreground shadow-xs'
                                                : 'text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        <PenLine className="h-3 w-3" />
                                        Visual
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setEditorFormat('html')}
                                        className={cn(
                                            'inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                                            editorFormat === 'html'
                                                ? 'bg-card text-foreground shadow-xs'
                                                : 'text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        <Code2 className="h-3 w-3" />
                                        HTML
                                    </button>
                                </div>
                            </div>
                        </>
                    )}

                    {viewMode === 'write' && (
                        <div className="space-y-1.5">
                            {editorArea}
                            {errors.content && <p className="text-xs text-destructive">{errors.content}</p>}
                        </div>
                    )}

                    {viewMode === 'split' && (
                        <div className="grid gap-5 xl:grid-cols-2 items-start">
                            <div className="space-y-1.5 min-w-0">
                                {editorArea}
                                {errors.content && <p className="text-xs text-destructive">{errors.content}</p>}
                            </div>
                            <div className="space-y-1.5 min-w-0">
                                <Label>Live Preview</Label>
                                {previewCard}
                            </div>
                        </div>
                    )}

                    {viewMode === 'preview' && <div className="space-y-1.5">{previewCard}</div>}
                </div>

                <div className="space-y-5 min-w-0">
                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm">Publishing</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="status">Status</Label>
                                <select
                                    id="status"
                                    value={data.status}
                                    onChange={(e) => setData('status', e.target.value as 'draft' | 'published')}
                                    className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                                >
                                    <option value="draft">Draft</option>
                                    <option value="published">Published</option>
                                </select>
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="published_at">Publish Date (UTC)</Label>
                                <Input
                                    id="published_at"
                                    type="datetime-local"
                                    value={data.published_at}
                                    onChange={(e) => setData('published_at', e.target.value)}
                                />
                                {errors.published_at && (
                                    <p className="text-xs text-destructive">{errors.published_at}</p>
                                )}
                            </div>

                            <div className="flex flex-col gap-2 pt-2">
                                <Button type="submit" disabled={processing} className="w-full">
                                    {processing ? 'Saving…' : isEditing ? 'Save Changes' : 'Create Article'}
                                </Button>
                                {isEditing && (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        className="w-full text-destructive hover:text-destructive"
                                        onClick={handleDelete}
                                    >
                                        <Trash2 className="h-4 w-4" />
                                        Delete Article
                                    </Button>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm">Category &amp; Topics</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-1.5">
                                <Label htmlFor="category_id">Category</Label>
                                <select
                                    id="category_id"
                                    value={data.category_id}
                                    onChange={(e) => setData('category_id', e.target.value)}
                                    className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                                >
                                    <option value="">Uncategorized</option>
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.id}>
                                            {cat.name}
                                        </option>
                                    ))}
                                </select>
                                {errors.category_id && <p className="text-xs text-destructive">{errors.category_id}</p>}
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="tag-input">Hashtags / Topics</Label>
                                <div className="flex gap-1.5">
                                    <Input
                                        id="tag-input"
                                        value={tagInput}
                                        onChange={(e) => setTagInput(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' || e.key === ',') {
                                                e.preventDefault();
                                                addTag(tagInput);
                                            }
                                        }}
                                        placeholder="e.g. golang, design"
                                    />
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        size="icon"
                                        onClick={() => addTag(tagInput)}
                                    >
                                        <Plus className="h-4 w-4" />
                                    </Button>
                                </div>

                                {data.tags.length > 0 && (
                                    <div className="flex flex-wrap gap-1.5 pt-1">
                                        {data.tags.map((tag) => (
                                            <Badge key={tag} variant="secondary" className="gap-1 pr-1">
                                                #{tag}
                                                <button
                                                    type="button"
                                                    onClick={() => removeTag(tag)}
                                                    className="rounded-full p-0.5 hover:bg-muted-foreground/20 cursor-pointer"
                                                >
                                                    <X className="h-3 w-3" />
                                                </button>
                                            </Badge>
                                        ))}
                                    </div>
                                )}

                                {allTags.length > 0 && (
                                    <div className="pt-1">
                                        <p className="text-[11px] text-muted-foreground mb-1">Existing topics:</p>
                                        <div className="flex flex-wrap gap-1">
                                            {allTags.slice(0, 12).map((t) => (
                                                <button
                                                    key={t.id}
                                                    type="button"
                                                    onClick={() => addTag(t.name)}
                                                    className="text-[11px] rounded border border-border px-1.5 py-0.5 text-muted-foreground hover:text-foreground cursor-pointer"
                                                >
                                                    #{t.name}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm">Cover Image</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {data.cover_image && (
                                <div className="relative aspect-[16/9] rounded-lg overflow-hidden border border-border bg-muted">
                                    <img src={data.cover_image} alt="Cover" className="h-full w-full object-cover" />
                                    <button
                                        type="button"
                                        onClick={() => setData('cover_image', '')}
                                        className="absolute top-2 right-2 rounded-full bg-zinc-900/80 p-1 text-white hover:bg-zinc-900 cursor-pointer"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                </div>
                            )}

                            <Input
                                value={data.cover_image}
                                onChange={(e) => setData('cover_image', e.target.value)}
                                placeholder="https://... or upload below"
                            />

                            <input
                                ref={coverInputRef}
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) void handleCoverUpload(file);
                                    e.target.value = '';
                                }}
                            />
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="w-full"
                                disabled={uploadingCover}
                                onClick={() => coverInputRef.current?.click()}
                            >
                                <ImagePlus className="h-4 w-4" />
                                {uploadingCover ? 'Uploading…' : 'Upload Cover Image'}
                            </Button>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-3">
                            <CardTitle className="text-sm flex items-center gap-1.5">
                                <Globe className="h-4 w-4 text-muted-foreground" />
                                SEO &amp; OpenGraph
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="meta_title">Meta Title (optional)</Label>
                                <Input
                                    id="meta_title"
                                    value={data.meta_title}
                                    onChange={(e) => setData('meta_title', e.target.value)}
                                    maxLength={160}
                                    placeholder={data.title || 'Defaults to article title'}
                                />
                                {errors.meta_title && <p className="text-xs text-destructive">{errors.meta_title}</p>}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="meta_description">Meta Description (optional)</Label>
                                <Textarea
                                    id="meta_description"
                                    rows={2}
                                    value={data.meta_description}
                                    onChange={(e) => setData('meta_description', e.target.value)}
                                    maxLength={320}
                                    placeholder={data.excerpt || 'Defaults to excerpt or content summary'}
                                />
                                {errors.meta_description && (
                                    <p className="text-xs text-destructive">{errors.meta_description}</p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="og_image">OpenGraph Image URL (optional)</Label>
                                <Input
                                    id="og_image"
                                    value={data.og_image}
                                    onChange={(e) => setData('og_image', e.target.value)}
                                    placeholder="Defaults to cover image or /og-default.png"
                                />
                                {errors.og_image && <p className="text-xs text-destructive">{errors.og_image}</p>}
                            </div>

                            <div className="rounded-lg border border-border bg-muted/40 p-3 space-y-1">
                                <p className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 truncate">
                                    /posts/{post?.slug || 'article-slug-dd-mm-yyyy'}
                                </p>
                                <p className="text-xs font-semibold text-foreground line-clamp-1">
                                    {data.meta_title.trim() || data.title.trim() || 'Article Title'}
                                </p>
                                <p className="text-[11px] text-muted-foreground line-clamp-2">
                                    {data.meta_description.trim() ||
                                        data.excerpt.trim() ||
                                        'Auto-generated summary from article content.'}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </form>
        </StudioLayout>
    );
}

function ClockIcon() {
    return (
        <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
        </svg>
    );
}
