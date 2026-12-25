import { Form, Head, router } from '@inertiajs/react';
import { Camera, KeyRound, Trash2, UserCheck } from 'lucide-react';
import { useRef, useState } from 'react';
import AvatarCropper from '@/components/AvatarCropper';
import UserAvatar from '@/components/UserAvatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useConfirm } from '@/components/ui/confirm-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import StudioLayout from '@/layouts/StudioLayout';
import type { User } from '@/types';

export default function ProfileEdit({ user }: { user: User }) {
    const confirm = useConfirm();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [cropOpen, setCropOpen] = useState(false);
    const [uploadingAvatar, setUploadingAvatar] = useState(false);
    const [bioLength, setBioLength] = useState(user.bio?.length ?? 0);

    function handleFilePicked(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (file) {
            setSelectedFile(file);
            setCropOpen(true);
        }
        e.target.value = '';
    }

    function handleCroppedConfirm(croppedFile: File) {
        setCropOpen(false);
        setSelectedFile(null);
        setUploadingAvatar(true);

        router.post(
            '/studio/profile/avatar',
            { avatar: croppedFile },
            {
                forceFormData: true,
                preserveScroll: true,
                onFinish: () => setUploadingAvatar(false),
            },
        );
    }

    async function handleRemoveAvatar() {
        const ok = await confirm({
            title: 'Remove profile photo?',
            description: 'Your avatar will revert to your initials.',
            confirmLabel: 'Remove',
            variant: 'destructive',
        });
        if (ok) {
            router.delete('/studio/profile/avatar', { preserveScroll: true });
        }
    }

    return (
        <StudioLayout title="Profile">
            <Head title="Profile" />

            <div className="grid gap-6 lg:grid-cols-[340px_1fr] min-w-0">
                <Card className="h-fit min-w-0">
                    <CardHeader>
                        <CardTitle className="text-base">Profile Photo</CardTitle>
                        <CardDescription>
                            Optional 1:1 avatar shown beside your articles and comments.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col items-center gap-4">
                        <UserAvatar src={user.avatar} name={user.name} size="xl" />

                        <div className="text-center space-y-1">
                            <div className="flex items-center justify-center gap-1.5">
                                <span className="font-medium text-sm">{user.name}</span>
                                <Badge variant="secondary" className="capitalize text-[10px] px-1.5 py-0">
                                    {user.role}
                                </Badge>
                            </div>
                            <p className="text-xs text-muted-foreground">@{user.username}</p>
                        </div>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleFilePicked}
                        />

                        <div className="flex flex-col gap-2 w-full">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="w-full"
                                disabled={uploadingAvatar}
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <Camera className="h-4 w-4" />
                                {uploadingAvatar ? 'Uploading…' : user.avatar ? 'Change & Crop Photo' : 'Upload & Crop Photo'}
                            </Button>

                            {user.avatar && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="w-full text-muted-foreground hover:text-destructive"
                                    onClick={handleRemoveAvatar}
                                >
                                    <Trash2 className="h-4 w-4" />
                                    Remove Photo
                                </Button>
                            )}
                        </div>
                    </CardContent>
                </Card>

                <div className="space-y-6 min-w-0">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base flex items-center gap-2">
                                <UserCheck className="h-4 w-4 text-muted-foreground" />
                                Account &amp; Bio
                            </CardTitle>
                            <CardDescription>
                                Update your public author profile and motivational quote shown below your articles.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Form action="/studio/profile" method="put" options={{ preserveScroll: true }} className="space-y-4">
                                {({ errors, processing }) => (
                                    <>
                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <div className="space-y-1.5">
                                                <Label htmlFor="name">Full Name</Label>
                                                <Input id="name" name="name" defaultValue={user.name} required />
                                                {errors.name && <p className="text-xs text-destructive">{errors.name}</p>}
                                            </div>

                                            <div className="space-y-1.5">
                                                <Label htmlFor="username">Username</Label>
                                                <Input
                                                    id="username"
                                                    name="username"
                                                    defaultValue={user.username}
                                                    required
                                                />
                                                {errors.username && (
                                                    <p className="text-xs text-destructive">{errors.username}</p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <div className="space-y-1.5">
                                                <Label htmlFor="email">Email</Label>
                                                <Input
                                                    id="email"
                                                    name="email"
                                                    type="email"
                                                    defaultValue={user.email}
                                                    required
                                                />
                                                {errors.email && (
                                                    <p className="text-xs text-destructive">{errors.email}</p>
                                                )}
                                            </div>

                                            <div className="space-y-1.5">
                                                <Label htmlFor="phone">Phone (optional)</Label>
                                                <Input
                                                    id="phone"
                                                    name="phone"
                                                    defaultValue={user.phone || ''}
                                                    placeholder="+6281234567890"
                                                />
                                                {errors.phone && (
                                                    <p className="text-xs text-destructive">{errors.phone}</p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="space-y-1.5">
                                            <div className="flex items-center justify-between">
                                                <Label htmlFor="bio">Bio / Motivational Quote</Label>
                                                <span className="text-[11px] text-muted-foreground">
                                                    {bioLength}/500
                                                </span>
                                            </div>
                                            <Textarea
                                                id="bio"
                                                name="bio"
                                                rows={3}
                                                maxLength={500}
                                                defaultValue={user.bio || ''}
                                                onChange={(e) => setBioLength(e.target.value.length)}
                                                placeholder="Share a short bio or a motivational quote for your readers…"
                                            />
                                            {errors.bio && <p className="text-xs text-destructive">{errors.bio}</p>}
                                        </div>

                                        <div className="flex justify-end">
                                            <Button type="submit" disabled={processing}>
                                                {processing ? 'Saving…' : 'Save Profile'}
                                            </Button>
                                        </div>
                                    </>
                                )}
                            </Form>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base flex items-center gap-2">
                                <KeyRound className="h-4 w-4 text-muted-foreground" />
                                Change Password
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Form
                                action="/studio/profile/password"
                                method="put"
                                resetOnSuccess
                                options={{ preserveScroll: true }}
                                className="space-y-4"
                            >
                                {({ errors, processing }) => (
                                    <>
                                        <div className="space-y-1.5">
                                            <Label htmlFor="current_password">Current Password</Label>
                                            <Input
                                                id="current_password"
                                                name="current_password"
                                                type="password"
                                                required
                                            />
                                            {errors.current_password && (
                                                <p className="text-xs text-destructive">{errors.current_password}</p>
                                            )}
                                        </div>

                                        <div className="grid gap-4 sm:grid-cols-2">
                                            <div className="space-y-1.5">
                                                <Label htmlFor="password">New Password</Label>
                                                <Input id="password" name="password" type="password" required />
                                                {errors.password && (
                                                    <p className="text-xs text-destructive">{errors.password}</p>
                                                )}
                                            </div>

                                            <div className="space-y-1.5">
                                                <Label htmlFor="password_confirmation">Confirm New Password</Label>
                                                <Input
                                                    id="password_confirmation"
                                                    name="password_confirmation"
                                                    type="password"
                                                    required
                                                />
                                            </div>
                                        </div>

                                        <div className="flex justify-end">
                                            <Button type="submit" variant="outline" disabled={processing}>
                                                {processing ? 'Updating…' : 'Update Password'}
                                            </Button>
                                        </div>
                                    </>
                                )}
                            </Form>
                        </CardContent>
                    </Card>
                </div>
            </div>

            <AvatarCropper
                file={selectedFile}
                open={cropOpen}
                onClose={() => {
                    setCropOpen(false);
                    setSelectedFile(null);
                }}
                onConfirm={handleCroppedConfirm}
            />
        </StudioLayout>
    );
}
