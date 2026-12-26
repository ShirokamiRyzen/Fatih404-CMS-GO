import { Form, Head, router, usePage } from '@inertiajs/react';
import { Bot, Check, Copy, KeyRound, Terminal, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import StudioLayout from '@/layouts/StudioLayout';
import type { APIToken, SharedProps } from '@/types';

function CopyBlock({ code, label }: { code: string; label?: string }) {
    const [copied, setCopied] = useState(false);

    function handleCopy() {
        void navigator.clipboard?.writeText(code);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
    }

    return (
        <div className="relative max-w-full rounded-lg border border-border bg-muted/60 overflow-hidden">
            {label && (
                <div className="flex items-center justify-between border-b border-border px-3 py-1.5 text-[11px] font-medium text-muted-foreground">
                    <span>{label}</span>
                    <button
                        type="button"
                        onClick={handleCopy}
                        className="inline-flex items-center gap-1 text-foreground hover:opacity-80 cursor-pointer"
                    >
                        {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                        {copied ? 'Copied' : 'Copy'}
                    </button>
                </div>
            )}
            <pre className="p-3.5 text-xs font-mono text-foreground overflow-x-auto leading-relaxed">{code}</pre>
            {!label && (
                <button
                    type="button"
                    onClick={handleCopy}
                    className="absolute right-2.5 top-2.5 rounded-md border border-border bg-card p-1.5 text-muted-foreground hover:text-foreground cursor-pointer"
                    title="Copy"
                >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
            )}
        </div>
    );
}

const MCP_TOOLS = [
    { name: 'list_posts', args: 'status?, q?, category_id?, category_slug?, page?, limit?', desc: 'List paginated posts (Admin: all, Writer: own) with filters.' },
    { name: 'get_post', args: 'id? | slug?', desc: 'Fetch a single post with tags and comments.' },
    {
        name: 'create_post',
        args: 'title, content, excerpt?, cover_image?, meta_title?, meta_description?, og_image?, category_slug?, tags?, status?',
        desc: 'Write and publish rich HTML (.grid-2, .grid-3, .callout, <figure>, <table>, <details>) and LaTeX math ($...$, $$...$$, data-latex) with SEO metadata.',
    },
    {
        name: 'update_post',
        args: 'id, title?, content?, excerpt?, meta_title?, meta_description?, og_image?, category_slug?, tags?, status?',
        desc: 'Update an existing article, layout HTML, or SEO/OpenGraph fields.',
    },
    { name: 'delete_post', args: 'id', desc: 'Delete an article.' },
    { name: 'list_categories', args: 'q?, page?, limit?', desc: 'List paginated categories with optional search.' },
    { name: 'create_category', args: 'name, description?', desc: 'Create a category (Admin only).' },
    { name: 'list_tags', args: 'q?, page?, limit?', desc: 'List paginated topic hashtags with optional search.' },
    { name: 'list_users', args: 'q?, role?, page?, limit?', desc: 'List registered accounts (Admin only).' },
    { name: 'list_comments', args: 'post_id?, q?, type?, page?, limit?', desc: 'List paginated comments with search & type filters.' },
    {
        name: 'create_comment',
        args: 'post_id, body, parent_id?',
        desc: 'Create a comment or reply on an accessible post.',
    },
    { name: 'reply_comment', args: 'comment_id, body', desc: 'Reply to an existing comment.' },
    { name: 'update_comment', args: 'id, body', desc: 'Update a comment (author or admin).' },
    { name: 'delete_comment', args: 'id', desc: 'Delete a comment (author, post author, or admin).' },
    {
        name: 'upload_media',
        args: 'filename?, content_base64? | source_url?, mime_type?',
        desc: 'Upload image, GIF, video, or document (PDF, Office, TXT, MD, CSV, ZIP) and get its public URL.',
    },
    { name: 'list_media', args: 'kind?, q?, page?, limit?', desc: 'List uploaded media files with filters.' },
    { name: 'delete_media', args: 'id', desc: 'Delete an uploaded media file (owner or admin).' },
];

export default function DeveloperIndex({ tokens, appUrl }: { tokens: APIToken[]; appUrl: string }) {
    const confirm = useConfirm();
    const page = usePage<SharedProps>();
    const newToken = typeof page.flash?.new_token === 'string' ? page.flash.new_token : null;
    const baseUrl = appUrl || (typeof window !== 'undefined' ? window.location.origin : 'http://127.0.0.1:8000');
    const displayToken = newToken || 'cms_YOUR_API_TOKEN_HERE';

    const mcpConfigJson = JSON.stringify(
        {
            mcpServers: {
                'fatih404-cms': {
                    url: `${baseUrl}/api/mcp`,
                    headers: {
                        Authorization: `Bearer ${displayToken}`,
                    },
                },
            },
        },
        null,
        2,
    );

    const curlCreatePost = `curl -X POST "${baseUrl}/api/v1/posts" \\
  -H "Authorization: Bearer ${displayToken}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "title": "Writing with AI Agents",
    "excerpt": "Published directly through the CMS REST API.",
    "meta_title": "Writing with AI Agents | Engineering",
    "meta_description": "How to publish rich HTML articles via MCP & REST API.",
    "content": "<div class=\"callout-tip\"><strong>Tip:</strong> Rich HTML layouts are supported!</div><p>Hello from an AI agent!</p>",
    "tags": ["ai", "golang"],
    "status": "published"
  }'`;

    const curlMcpCall = `curl -X POST "${baseUrl}/api/mcp" \\
  -H "Authorization: Bearer ${displayToken}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "tools/call",
    "params": {
      "name": "create_post",
      "arguments": {
        "title": "Drafted via MCP",
        "content": "<p>Generated via Model Context Protocol.</p>",
        "tags": ["mcp", "automation"],
        "status": "draft"
      }
    }
  }'`;

    async function revokeToken(token: APIToken) {
        const ok = await confirm({
            title: `Revoke token "${token.name}"?`,
            description: 'Any AI agent or script using this token will immediately lose access.',
            confirmLabel: 'Revoke',
            variant: 'destructive',
        });
        if (ok) {
            router.delete(`/studio/api-tokens/${token.id}`);
        }
    }

    return (
        <StudioLayout title="API & MCP Documentation">
            <Head title="API & MCP" />

            {newToken && (
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-amber-700 dark:text-amber-300">
                        <KeyRound className="h-4 w-4" />
                        Save your new personal access token
                    </div>
                    <p className="text-xs text-muted-foreground">
                        This token is shown only once. Copy it now and paste it into your AI agent or MCP client.
                    </p>
                    <CopyBlock code={newToken} />
                </div>
            )}

            <div className="grid gap-6 lg:grid-cols-[360px_1fr] min-w-0">
                <div className="space-y-6 min-w-0">
                    <Card className="min-w-0 overflow-hidden">
                        <CardHeader>
                            <CardTitle className="text-base flex items-center gap-2">
                                <KeyRound className="h-4 w-4 text-muted-foreground" />
                                Generate API Token
                            </CardTitle>
                            <CardDescription>
                                Tokens inherit your account role ({page.props.auth.user?.role}).
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Form action="/studio/api-tokens" method="post" resetOnSuccess className="space-y-4">
                                {({ errors, processing }) => (
                                    <>
                                        <div className="space-y-1.5">
                                            <Label htmlFor="token-name">Token Name</Label>
                                            <Input
                                                id="token-name"
                                                name="name"
                                                placeholder="e.g. Claude / Antigravity Agent"
                                                required
                                            />
                                            {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                                        </div>
                                        <Button type="submit" disabled={processing} className="w-full">
                                            {processing ? 'Generating…' : 'Create Token'}
                                        </Button>
                                    </>
                                )}
                            </Form>
                        </CardContent>
                    </Card>

                    <Card className="min-w-0 overflow-hidden">
                        <CardHeader>
                            <CardTitle className="text-base">Active Tokens ({tokens.length})</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {tokens.length === 0 ? (
                                <p className="text-sm text-muted-foreground py-4 text-center">
                                    No tokens yet. Create one above to connect an AI agent.
                                </p>
                            ) : (
                                <div className="divide-y divide-border">
                                    {tokens.map((tok) => (
                                        <div key={tok.id} className="py-3 flex items-center justify-between gap-3">
                                            <div className="min-w-0 space-y-0.5">
                                                <p className="text-sm font-medium truncate">{tok.name}</p>
                                                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                    <code className="font-mono">{tok.token_prefix}…</code>
                                                    <span>·</span>
                                                    <span>
                                                        {tok.last_used_at
                                                            ? `Used ${new Date(tok.last_used_at).toLocaleDateString()}`
                                                            : 'Never used'}
                                                    </span>
                                                </div>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="text-muted-foreground hover:text-destructive shrink-0"
                                                onClick={() => revokeToken(tok)}
                                                title="Revoke token"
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

                <Card className="min-w-0 overflow-hidden">
                    <CardHeader>
                        <CardTitle className="text-base flex items-center gap-2">
                            <Bot className="h-4 w-4 text-muted-foreground" />
                            Connect AI Agents
                        </CardTitle>
                        <CardDescription>
                            Use the Streamable HTTP MCP Server for AI assistants or the REST API v1 for scripts.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Tabs defaultValue="mcp">
                            <TabsList>
                                <TabsTrigger value="mcp">MCP Server</TabsTrigger>
                                <TabsTrigger value="rest">REST API v1</TabsTrigger>
                            </TabsList>

                            <TabsContent value="mcp" className="space-y-5 pt-2">
                                <div className="space-y-2">
                                    <div className="flex items-center gap-2 text-sm font-medium">
                                        <span>Endpoint:</span>
                                        <Badge variant="outline" className="font-mono">
                                            POST {baseUrl}/api/mcp
                                        </Badge>
                                    </div>
                                    <p className="text-xs text-muted-foreground leading-relaxed">
                                        Add this server to Antigravity, Claude Desktop, Cursor, or any MCP-compatible
                                        client using Bearer authentication:
                                    </p>
                                    <CopyBlock label="mcp_config.json" code={mcpConfigJson} />
                                </div>

                                <div className="space-y-2">
                                    <h3 className="text-sm font-medium">Available MCP Tools</h3>
                                    <div className="rounded-lg border border-border divide-y divide-border text-xs">
                                        {MCP_TOOLS.map((tool) => (
                                            <div
                                                key={tool.name}
                                                className="p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                                            >
                                                <div>
                                                    <code className="font-mono font-semibold text-foreground">
                                                        {tool.name}
                                                    </code>
                                                    <span className="text-muted-foreground ml-2">({tool.args})</span>
                                                </div>
                                                <span className="text-muted-foreground">{tool.desc}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <h3 className="text-sm font-medium flex items-center gap-1.5">
                                        <Terminal className="h-3.5 w-3.5 text-muted-foreground" />
                                        Test with curl
                                    </h3>
                                    <CopyBlock label="JSON-RPC tools/call" code={curlMcpCall} />
                                </div>
                            </TabsContent>

                            <TabsContent value="rest" className="space-y-5 pt-2">
                                <div className="space-y-2">
                                    <p className="text-xs text-muted-foreground leading-relaxed">
                                        Send{' '}
                                        <code className="font-mono text-foreground">
                                            Authorization: Bearer &lt;token&gt;
                                        </code>{' '}
                                        on every request under{' '}
                                        <code className="font-mono text-foreground">{baseUrl}/api/v1</code>.
                                    </p>
                                    <div className="rounded-lg border border-border divide-y divide-border text-xs font-mono">
                                        <div className="p-2.5 flex justify-between">
                                            <span>GET /api/v1/me</span>
                                            <span className="font-sans text-muted-foreground">Current user</span>
                                        </div>
                                        <div className="p-2.5 flex justify-between">
                                            <span>GET /api/v1/posts</span>
                                            <span className="font-sans text-muted-foreground">List posts</span>
                                        </div>
                                        <div className="p-2.5 flex justify-between">
                                            <span>POST /api/v1/posts</span>
                                            <span className="font-sans text-muted-foreground">Create post</span>
                                        </div>
                                        <div className="p-2.5 flex justify-between">
                                            <span>GET / PUT / DELETE /api/v1/posts/{'{post}'}</span>
                                            <span className="font-sans text-muted-foreground">Manage post</span>
                                        </div>
                                        <div className="p-2.5 flex justify-between">
                                            <span>GET / POST /api/v1/categories</span>
                                            <span className="font-sans text-muted-foreground">
                                                Categories (POST Admin)
                                            </span>
                                        </div>
                                        <div className="p-2.5 flex justify-between">
                                            <span>GET /api/v1/tags &amp; /api/v1/comments</span>
                                            <span className="font-sans text-muted-foreground">Tags &amp; comments</span>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <h3 className="text-sm font-medium">Example: Create &amp; Publish Article</h3>
                                    <CopyBlock label="curl" code={curlCreatePost} />
                                </div>
                            </TabsContent>
                        </Tabs>
                    </CardContent>
                </Card>
            </div>
        </StudioLayout>
    );
}
