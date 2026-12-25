import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import Placeholder from '@tiptap/extension-placeholder';
import TextAlign from '@tiptap/extension-text-align';
import Underline from '@tiptap/extension-underline';
import Youtube from '@tiptap/extension-youtube';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
    AlignCenter,
    AlignLeft,
    AlignRight,
    Bold,
    Code,
    Heading1,
    Heading2,
    Heading3,
    ImagePlus,
    Italic,
    Link2,
    List,
    ListOrdered,
    Quote,
    Redo2,
    Strikethrough,
    Underline as UnderlineIcon,
    Undo2,
    Video,
    Clapperboard,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { VideoExtension } from './VideoExtension';

interface RichTextEditorProps {
    content: string;
    onChange: (html: string) => void;
    placeholder?: string;
}

export default function RichTextEditor({
    content,
    onChange,
    placeholder = 'Write your story here…',
}: RichTextEditorProps) {
    const imageInputRef = useRef<HTMLInputElement>(null);
    const videoInputRef = useRef<HTMLInputElement>(null);
    const [uploading, setUploading] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);

    const [linkOpen, setLinkOpen] = useState(false);
    const [linkUrl, setLinkUrl] = useState('');

    const [youtubeOpen, setYoutubeOpen] = useState(false);
    const [youtubeUrl, setYoutubeUrl] = useState('');

    const editor = useEditor({
        extensions: [
            StarterKit.configure({
                heading: { levels: [1, 2, 3] },
            }),
            Underline,
            Link.configure({
                openOnClick: false,
                HTMLAttributes: { rel: 'noopener noreferrer nofollow', target: '_blank' },
            }),
            Image.configure({
                HTMLAttributes: { class: 'rounded-lg border border-border max-w-full h-auto' },
            }),
            VideoExtension,
            Youtube.configure({
                controls: true,
                nocookie: true,
            }),
            TextAlign.configure({
                types: ['heading', 'paragraph'],
            }),
            Placeholder.configure({ placeholder }),
        ],
        content,
        onUpdate({ editor: e }) {
            onChange(e.getHTML());
        },
        editorProps: {
            attributes: {
                class: 'prose-editorial min-h-[420px] px-5 py-4 focus:outline-none',
            },
        },
    });

    useEffect(() => {
        if (editor && content !== editor.getHTML()) {
            editor.commands.setContent(content, { emitUpdate: false });
        }
    }, [content, editor]);

    async function handleFileUpload(file: File, expectedKind: 'image' | 'video') {
        if (!editor) return;
        setUploading(true);
        setUploadError(null);

        try {
            const formData = new FormData();
            formData.append('file', file);

            const res = await fetch('/studio/media', {
                method: 'POST',
                headers: {
                    'Sec-Fetch-Site': 'same-origin',
                    Accept: 'application/json',
                },
                body: formData,
            });

            if (!res.ok) {
                const payload = (await res.json().catch(() => null)) as { message?: string } | null;
                throw new Error(payload?.message || 'Upload failed.');
            }

            const data = (await res.json()) as { url: string; kind: 'image' | 'video' };
            if (data.kind === 'video' || expectedKind === 'video') {
                editor.chain().focus().setVideo({ src: data.url }).run();
            } else {
                editor.chain().focus().setImage({ src: data.url, alt: file.name }).run();
            }
        } catch (err) {
            setUploadError(err instanceof Error ? err.message : 'Upload failed.');
        } finally {
            setUploading(false);
        }
    }

    function applyLink(e: React.FormEvent) {
        e.preventDefault();
        if (!editor) return;
        if (!linkUrl.trim()) {
            editor.chain().focus().unsetLink().run();
        } else {
            editor.chain().focus().extendMarkRange('link').setLink({ href: linkUrl.trim() }).run();
        }
        setLinkUrl('');
        setLinkOpen(false);
    }

    function applyYoutube(e: React.FormEvent) {
        e.preventDefault();
        if (!editor || !youtubeUrl.trim()) return;
        editor.chain().focus().setYoutubeVideo({ src: youtubeUrl.trim() }).run();
        setYoutubeUrl('');
        setYoutubeOpen(false);
    }

    if (!editor) return null;

    const ToolbarButton = ({
        active,
        onClick,
        title,
        children,
    }: {
        active?: boolean;
        onClick: () => void;
        title: string;
        children: React.ReactNode;
    }) => (
        <button
            type="button"
            onClick={onClick}
            title={title}
            className={cn(
                'inline-flex h-8 w-8 items-center justify-center rounded-md text-sm transition-colors cursor-pointer',
                active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
        >
            {children}
        </button>
    );

    return (
        <div className="rounded-xl border border-border bg-card overflow-hidden">
            <div className="flex flex-wrap items-center gap-0.5 border-b border-border bg-muted/40 px-2.5 py-2">
                <ToolbarButton
                    active={editor.isActive('heading', { level: 1 })}
                    onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
                    title="Heading 1"
                >
                    <Heading1 className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                    active={editor.isActive('heading', { level: 2 })}
                    onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                    title="Heading 2"
                >
                    <Heading2 className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                    active={editor.isActive('heading', { level: 3 })}
                    onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
                    title="Heading 3"
                >
                    <Heading3 className="h-4 w-4" />
                </ToolbarButton>

                <span className="mx-1 h-5 w-px bg-border" />

                <ToolbarButton
                    active={editor.isActive('bold')}
                    onClick={() => editor.chain().focus().toggleBold().run()}
                    title="Bold"
                >
                    <Bold className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                    active={editor.isActive('italic')}
                    onClick={() => editor.chain().focus().toggleItalic().run()}
                    title="Italic"
                >
                    <Italic className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                    active={editor.isActive('underline')}
                    onClick={() => editor.chain().focus().toggleUnderline().run()}
                    title="Underline"
                >
                    <UnderlineIcon className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                    active={editor.isActive('strike')}
                    onClick={() => editor.chain().focus().toggleStrike().run()}
                    title="Strikethrough"
                >
                    <Strikethrough className="h-4 w-4" />
                </ToolbarButton>

                <span className="mx-1 h-5 w-px bg-border" />

                <ToolbarButton
                    active={editor.isActive('bulletList')}
                    onClick={() => editor.chain().focus().toggleBulletList().run()}
                    title="Bullet list"
                >
                    <List className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                    active={editor.isActive('orderedList')}
                    onClick={() => editor.chain().focus().toggleOrderedList().run()}
                    title="Numbered list"
                >
                    <ListOrdered className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                    active={editor.isActive('blockquote')}
                    onClick={() => editor.chain().focus().toggleBlockquote().run()}
                    title="Quote"
                >
                    <Quote className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                    active={editor.isActive('codeBlock')}
                    onClick={() => editor.chain().focus().toggleCodeBlock().run()}
                    title="Code block"
                >
                    <Code className="h-4 w-4" />
                </ToolbarButton>

                <span className="mx-1 h-5 w-px bg-border" />

                <ToolbarButton
                    active={editor.isActive({ textAlign: 'left' })}
                    onClick={() => editor.chain().focus().setTextAlign('left').run()}
                    title="Align left"
                >
                    <AlignLeft className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                    active={editor.isActive({ textAlign: 'center' })}
                    onClick={() => editor.chain().focus().setTextAlign('center').run()}
                    title="Align center"
                >
                    <AlignCenter className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton
                    active={editor.isActive({ textAlign: 'right' })}
                    onClick={() => editor.chain().focus().setTextAlign('right').run()}
                    title="Align right"
                >
                    <AlignRight className="h-4 w-4" />
                </ToolbarButton>

                <span className="mx-1 h-5 w-px bg-border" />

                <ToolbarButton
                    active={editor.isActive('link')}
                    onClick={() => {
                        setLinkUrl((editor.getAttributes('link').href as string) || '');
                        setLinkOpen(true);
                    }}
                    title="Insert link"
                >
                    <Link2 className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton onClick={() => imageInputRef.current?.click()} title="Upload image or GIF">
                    <ImagePlus className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton onClick={() => videoInputRef.current?.click()} title="Upload video">
                    <Video className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton onClick={() => setYoutubeOpen(true)} title="Embed YouTube video">
                    <Clapperboard className="h-4 w-4" />
                </ToolbarButton>

                <span className="mx-1 h-5 w-px bg-border" />

                <ToolbarButton onClick={() => editor.chain().focus().undo().run()} title="Undo">
                    <Undo2 className="h-4 w-4" />
                </ToolbarButton>
                <ToolbarButton onClick={() => editor.chain().focus().redo().run()} title="Redo">
                    <Redo2 className="h-4 w-4" />
                </ToolbarButton>

                {uploading && <span className="ml-2 text-xs text-muted-foreground">Uploading…</span>}
            </div>

            {uploadError && (
                <div className="border-b border-destructive/20 bg-destructive/5 px-4 py-2 text-xs text-destructive">
                    {uploadError}
                </div>
            )}

            <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleFileUpload(file, 'image');
                    e.target.value = '';
                }}
            />
            <input
                ref={videoInputRef}
                type="file"
                accept="video/mp4,video/webm,video/ogg,video/quicktime"
                className="hidden"
                onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void handleFileUpload(file, 'video');
                    e.target.value = '';
                }}
            />

            <EditorContent editor={editor} />

            <Dialog open={linkOpen} onOpenChange={setLinkOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Insert Link</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={applyLink} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="editor-link-url">URL</Label>
                            <Input
                                id="editor-link-url"
                                type="url"
                                placeholder="https://example.com"
                                value={linkUrl}
                                onChange={(e) => setLinkUrl(e.target.value)}
                            />
                        </div>
                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="outline" onClick={() => setLinkOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit">Apply</Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            <Dialog open={youtubeOpen} onOpenChange={setYoutubeOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Embed YouTube Video</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={applyYoutube} className="space-y-4">
                        <div className="space-y-1.5">
                            <Label htmlFor="editor-youtube-url">YouTube URL</Label>
                            <Input
                                id="editor-youtube-url"
                                type="url"
                                placeholder="https://www.youtube.com/watch?v=..."
                                value={youtubeUrl}
                                onChange={(e) => setYoutubeUrl(e.target.value)}
                            />
                        </div>
                        <div className="flex justify-end gap-2">
                            <Button type="button" variant="outline" onClick={() => setYoutubeOpen(false)}>
                                Cancel
                            </Button>
                            <Button type="submit">Embed</Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
