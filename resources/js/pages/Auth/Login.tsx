import { Form, Head, Link } from '@inertiajs/react';
import { Lock, Terminal } from 'lucide-react';
import PageTransition from '@/components/PageTransition';
import ThemeToggle from '@/components/ThemeToggle';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export default function Login() {
    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4 relative transition-colors duration-200">
            <Head title="Sign in" />

            <div className="absolute top-4 right-4">
                <ThemeToggle />
            </div>

            <PageTransition className="w-full max-w-sm space-y-6">
                <div className="text-center space-y-2">
                    <Link href="/" className="inline-flex items-center gap-2">
                        <img src="/app-icon.png" alt="Logo" className="h-10 w-10 rounded-xl object-cover shadow-xs" />
                    </Link>
                    <h1 className="font-serif text-3xl tracking-tight text-foreground">Welcome back</h1>
                    <p className="text-sm text-muted-foreground">Sign in with your email or username</p>
                </div>

                <Card>
                    <CardHeader className="pb-4">
                        <CardTitle className="text-base flex items-center gap-2">
                            <Lock className="h-4 w-4 text-muted-foreground" />
                            Studio Access
                        </CardTitle>
                        <CardDescription>For Admin and Writer accounts</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Form action="/login" method="post" className="space-y-4">
                            {({ errors, processing }) => (
                                <>
                                    <div className="space-y-1.5">
                                        <Label htmlFor="login">Email or Username</Label>
                                        <Input
                                            id="login"
                                            name="login"
                                            type="text"
                                            autoComplete="username"
                                            placeholder="fatih404 or you@example.com"
                                            required
                                        />
                                        {errors.login && <p className="text-xs text-destructive">{errors.login}</p>}
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label htmlFor="password">Password</Label>
                                        <Input
                                            id="password"
                                            name="password"
                                            type="password"
                                            autoComplete="current-password"
                                            required
                                        />
                                        {errors.password && (
                                            <p className="text-xs text-destructive">{errors.password}</p>
                                        )}
                                    </div>

                                    <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            name="remember"
                                            value="true"
                                            className="h-4 w-4 rounded border-input accent-primary"
                                        />
                                        Keep me signed in
                                    </label>

                                    <Button type="submit" className="w-full" disabled={processing}>
                                        {processing ? 'Signing in…' : 'Sign in'}
                                    </Button>
                                </>
                            )}
                        </Form>
                    </CardContent>
                </Card>

                <div className="rounded-lg border border-border/80 bg-card/60 px-4 py-3 text-xs text-muted-foreground flex items-start gap-2.5">
                    <Terminal className="h-4 w-4 shrink-0 mt-0.5 text-muted-foreground" />
                    <div>
                        Public registration is disabled. Create accounts via CLI:
                        <code className="mt-1 block rounded bg-muted px-2 py-1 font-mono text-[11px] text-foreground">
                            go run . user:create
                        </code>
                    </div>
                </div>
            </PageTransition>
        </div>
    );
}
