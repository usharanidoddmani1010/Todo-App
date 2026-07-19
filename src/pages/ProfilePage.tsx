import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Camera, Loader2, Lock, Trash2, User as UserIcon } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAppToast } from '@/hooks/use-app-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { PasswordInput } from '@/components/PasswordInput';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { profileSchema, passwordSchema, type ProfileFormValues, type PasswordFormValues } from '@/lib/validations';
import { changePassword, deleteAccount, updateProfile, uploadAvatar } from '@/services/profile';
import { useNavigate } from 'react-router-dom';

export default function ProfilePage() {
  const { profile, refreshProfile, signOut } = useAuth();
  const toast = useAppToast();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { first_name: profile?.first_name ?? '', last_name: profile?.last_name ?? '' },
  });

  const passwordForm = useForm<PasswordFormValues>({ resolver: zodResolver(passwordSchema) });

  const initials =
    (profile?.first_name?.[0] ?? '') + (profile?.last_name?.[0] ?? '') || profile?.email?.[0]?.toUpperCase() || 'U';

  const onAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    setUploading(true);
    try {
      const url = await uploadAvatar(profile.id, file);
      await updateProfile(profile.id, { avatar_url: url });
      await refreshProfile();
      toast.success('Avatar updated');
    } catch (err) {
      toast.error('Upload failed', err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setUploading(false);
    }
  };

  const onProfile = async (values: ProfileFormValues) => {
    if (!profile) return;
    setSavingProfile(true);
    try {
      await updateProfile(profile.id, values);
      await refreshProfile();
      toast.success('Profile updated');
    } catch (e) {
      toast.error('Update failed', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setSavingProfile(false);
    }
  };

  const onPassword = async (values: PasswordFormValues) => {
    setSavingPassword(true);
    try {
      await changePassword(values.password);
      passwordForm.reset();
      toast.success('Password changed', 'Sign in with your new password next time.');
    } catch (e) {
      toast.error('Could not change password', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setSavingPassword(false);
    }
  };

  const onDelete = async () => {
    if (!profile) return;
    setDeleting(true);
    try {
      // Best-effort: sign out (RLS prevents further access). Full account deletion
      // requires a service-role edge function; we clear the local session.
      await signOut();
      toast.success('Account session closed', 'Contact support to permanently delete your account data.');
      navigate('/login');
    } catch (e) {
      toast.error('Could not delete account', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight">Profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">Manage your personal information and security.</p>
      </div>

      <Card className="glass p-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="relative">
            <Avatar className="h-24 w-24 border-2 border-border">
              <AvatarImage src={profile?.avatar_url ?? undefined} />
              <AvatarFallback className="bg-primary/15 text-primary text-2xl font-semibold">{initials}</AvatarFallback>
            </Avatar>
            <button
              onClick={() => fileRef.current?.click()}
              disabled={uploading}
              className="absolute -bottom-1 -right-1 grid h-8 w-8 place-items-center rounded-full bg-primary text-white shadow-lg hover:bg-primary/90 focus-ring"
              aria-label="Change avatar"
            >
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onAvatar} />
          </div>
          <div>
            <p className="font-display text-xl font-semibold">{profile?.first_name} {profile?.last_name}</p>
            <p className="text-sm text-muted-foreground">{profile?.email}</p>
            <p className="mt-1 text-xs text-muted-foreground">Member since {new Date(profile?.created_at ?? Date.now()).toLocaleDateString()}</p>
          </div>
        </div>
      </Card>

      <Card className="glass p-6">
        <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold">
          <UserIcon className="h-4 w-4" /> Personal information
        </h2>
        <form onSubmit={profileForm.handleSubmit(onProfile)} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="first_name">First name</Label>
            <Input {...profileForm.register('first_name')} />
            {profileForm.formState.errors.first_name && <p className="text-xs text-destructive">{profileForm.formState.errors.first_name.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="last_name">Last name</Label>
            <Input {...profileForm.register('last_name')} />
            {profileForm.formState.errors.last_name && <p className="text-xs text-destructive">{profileForm.formState.errors.last_name.message}</p>}
          </div>
          <div className="sm:col-span-2">
            <Button type="submit" disabled={savingProfile}>
              {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Save changes
            </Button>
          </div>
        </form>
      </Card>

      <Card className="glass p-6">
        <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold">
          <Lock className="h-4 w-4" /> Change password
        </h2>
        <form onSubmit={passwordForm.handleSubmit(onPassword)} className="grid gap-4 sm:max-w-md">
          <div className="space-y-1.5">
            <Label htmlFor="new_password">New password</Label>
            <PasswordInput id="new_password" autoComplete="new-password" {...passwordForm.register('password')} />
            {passwordForm.formState.errors.password && <p className="text-xs text-destructive">{passwordForm.formState.errors.password.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="confirm_new">Confirm new password</Label>
            <PasswordInput id="confirm_new" autoComplete="new-password" {...passwordForm.register('confirm_password')} />
            {passwordForm.formState.errors.confirm_password && <p className="text-xs text-destructive">{passwordForm.formState.errors.confirm_password.message}</p>}
          </div>
          <div>
            <Button type="submit" disabled={savingPassword}>
              {savingPassword ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Update password
            </Button>
          </div>
        </form>
      </Card>

      <Card className="glass border-destructive/30 p-6">
        <h2 className="mb-2 font-display text-lg font-semibold text-destructive">Danger zone</h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Sign out and end your session. Your data stays protected by Row Level Security.
        </p>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" className="gap-2" disabled={deleting}>
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
              Delete account
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete your account?</AlertDialogTitle>
              <AlertDialogDescription>
                This will sign you out and revoke access. To permanently erase your data, contact support. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={onDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Continue
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Card>
    </div>
  );
}

