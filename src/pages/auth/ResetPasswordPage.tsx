import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { AuthLayout } from '@/components/AuthLayout';
import { Logo } from '@/components/Logo';
import { PasswordInput } from '@/components/PasswordInput';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useAppToast } from '@/hooks/use-app-toast';
import { resetSchema, type ResetValues } from '@/lib/validations';
import { updateNewPassword } from '@/services/auth';

export default function ResetPasswordPage() {
  const navigate = useNavigate();
  const toast = useAppToast();
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
  });

  const onSubmit = async (values: ResetValues) => {
    setSubmitting(true);
    try {
      const { error } = await updateNewPassword(values.password);
      if (error) throw error;
      toast.success('Password updated', 'You can now sign in with your new password.');
      navigate('/app');
    } catch (e) {
      toast.error('Reset failed', e instanceof Error ? e.message : 'The reset link may have expired.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <div className="lg:hidden mb-8">
        <Logo size="md" />
      </div>
      <div className="mb-6">
        <h2 className="font-display text-2xl font-bold">Set a new password</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">Choose a strong password for your account.</p>
      </div>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="password">New password</Label>
          <PasswordInput id="password" autoComplete="new-password" placeholder="••••••••" {...register('password')} />
          {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="confirm_password">Confirm password</Label>
          <PasswordInput id="confirm_password" autoComplete="new-password" placeholder="••••••••" {...register('confirm_password')} />
          {errors.confirm_password && <p className="text-xs text-destructive">{errors.confirm_password.message}</p>}
        </div>
        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Update password
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        <Link to="/login" className="font-medium text-primary hover:underline">Back to sign in</Link>
      </p>
    </AuthLayout>
  );
}
