import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Loader2, MailCheck } from 'lucide-react';
import { AuthLayout } from '@/components/AuthLayout';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAppToast } from '@/hooks/use-app-toast';
import { forgotSchema, type ForgotValues } from '@/lib/validations';
import { resetPassword } from '@/services/auth';

export default function ForgotPasswordPage() {
  const toast = useAppToast();
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
  });

  const onSubmit = async (values: ForgotValues) => {
    setSubmitting(true);
    try {
      const { error } = await resetPassword(values.email);
      if (error) throw error;
      setSent(true);
      toast.success('Reset link sent', `Check ${values.email} for instructions.`);
    } catch (e) {
      toast.error('Request failed', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <div className="lg:hidden mb-8">
        <Logo size="md" />
      </div>
      <Link to="/login" className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Back to sign in
      </Link>

      {sent ? (
        <div className="text-center">
          <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-success/10 text-success">
            <MailCheck className="h-7 w-7" />
          </div>
          <h2 className="font-display text-2xl font-bold">Check your inbox</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            We sent a password reset link to your email. It expires in a few hours.
          </p>
          <Button asChild className="mt-6 w-full">
            <Link to="/login">Return to sign in</Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="mb-6">
            <h2 className="font-display text-2xl font-bold">Forgot password</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Enter your email and we&apos;ll send a secure link to reset your password.
            </p>
          </div>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" {...register('email')} />
              {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Send reset link
            </Button>
          </form>
        </>
      )}
    </AuthLayout>
  );
}
