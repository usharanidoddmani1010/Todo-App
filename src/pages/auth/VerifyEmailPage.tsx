import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CheckCircle2, Loader2, Mail } from 'lucide-react';
import { AuthLayout } from '@/components/AuthLayout';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAppToast } from '@/hooks/use-app-toast';
import { forgotSchema, type ForgotValues } from '@/lib/validations';
import { resendVerification, resetPassword } from '@/services/auth';

export default function VerifyEmailPage() {
  const location = useLocation();
  const email = (location.state as { email?: string } | null)?.email ?? '';
  const toast = useAppToast();
  const [sending, setSending] = useState<'reset' | 'resend' | null>(null);
  const [sent, setSent] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email },
  });

  const onResend = async (values: ForgotValues) => {
    setSending('resend');
    try {
      const { error } = await resendVerification(values.email);
      if (error) throw error;
      toast.success('Verification email sent', `Check ${values.email} for a new link.`);
      setSent(true);
    } catch (e) {
      toast.error('Could not resend', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setSending(null);
    }
  };

  return (
    <AuthLayout>
      <div className="lg:hidden mb-8">
        <Logo size="md" />
      </div>
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Mail className="h-7 w-7" />
        </div>
        <h2 className="font-display text-2xl font-bold">Verify your email</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          We sent a verification link{email ? <> to <span className="font-medium text-foreground">{email}</span></> : ' to your inbox'}.
          Click the link to activate your account.
        </p>
      </div>

      {sent && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success">
          <CheckCircle2 className="h-4 w-4" /> Verification email sent. Check your inbox.
        </div>
      )}

      <form onSubmit={handleSubmit(onResend)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="email" type="email" placeholder="you@example.com" className="pl-9" {...register('email')} />
          </div>
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>
        <Button type="submit" className="w-full" disabled={sending !== null}>
          {sending === 'resend' ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Resend verification email
        </Button>
      </form>

      <div className="mt-6 space-y-2 text-center text-sm text-muted-foreground">
        <p>
          Already verified?{' '}
          <Link to="/login" className="font-medium text-primary hover:underline">Sign in</Link>
        </p>
        <p>
          Wrong address?{' '}
          <Link to="/signup" className="font-medium text-primary hover:underline">Create a new account</Link>
        </p>
      </div>
    </AuthLayout>
  );
}
