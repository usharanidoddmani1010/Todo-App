import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Github, Loader2, Mail, User } from 'lucide-react';
import { AuthLayout } from '@/components/AuthLayout';
import { Logo } from '@/components/Logo';
import { PasswordInput } from '@/components/PasswordInput';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useAppToast } from '@/hooks/use-app-toast';
import { signUpSchema, type SignUpValues } from '@/lib/validations';
import { getProviders, signInWithGithub, signInWithGoogle, signUpWithEmail } from '@/services/auth';

export default function SignupPage() {
  const navigate = useNavigate();
  const toast = useAppToast();
  const [submitting, setSubmitting] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<string | null>(null);
  const [providers, setProviders] = useState<string[]>([]);

  useEffect(() => {
    getProviders().then(setProviders).catch(() => setProviders([]));
  }, []);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { accept_terms: false },
  });

  const onSubmit = async (values: SignUpValues) => {
    setSubmitting(true);
    try {
      const { data, error } = await signUpWithEmail(values.email, values.password, {
        first_name: values.first_name,
        last_name: values.last_name,
      });
      if (error) throw error;
      if (data.session) {
        toast.success('Welcome to TaskFlow!', 'Your account is ready.');
        navigate('/app');
      } else {
        toast.success('Check your inbox', 'We sent a verification link to your email.');
        navigate('/verify-email', { state: { email: values.email } });
      }
    } catch (e) {
      toast.error('Sign up failed', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOAuth = async (provider: 'google' | 'github') => {
    setOauthLoading(provider);
    try {
      const fn = provider === 'google' ? signInWithGoogle : signInWithGithub;
      const { error } = await fn();
      if (error) throw error;
    } catch (e) {
      toast.error(`${provider} sign up failed`, e instanceof Error ? e.message : 'Unknown error');
      setOauthLoading(null);
    }
  };

  return (
    <AuthLayout>
      <div className="lg:hidden mb-8">
        <Logo size="md" />
      </div>
      <div className="mb-6">
        <h2 className="font-display text-2xl font-bold">Create your account</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">Start organizing your work in minutes.</p>
      </div>

      {(providers.includes('google') || providers.includes('github')) && (
        <>
          <div className="grid grid-cols-2 gap-3">
            {providers.includes('google') && (
              <Button type="button" variant="outline" onClick={() => handleOAuth('google')} disabled={oauthLoading !== null}>
                {oauthLoading === 'google' ? <Loader2 className="h-4 w-4 animate-spin" /> : <GoogleIcon />}
                Google
              </Button>
            )}
            {providers.includes('github') && (
              <Button type="button" variant="outline" onClick={() => handleOAuth('github')} disabled={oauthLoading !== null}>
                {oauthLoading === 'github' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Github className="h-4 w-4" />}
                GitHub
              </Button>
            )}
          </div>
          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">or sign up with email</span>
            </div>
          </div>
        </>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="first_name">First name</Label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input id="first_name" autoComplete="given-name" placeholder="Ada" className="pl-9" {...register('first_name')} />
            </div>
            {errors.first_name && <p className="text-xs text-destructive">{errors.first_name.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="last_name">Last name</Label>
            <Input id="last_name" autoComplete="family-name" placeholder="Lovelace" {...register('last_name')} />
            {errors.last_name && <p className="text-xs text-destructive">{errors.last_name.message}</p>}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" className="pl-9" {...register('email')} />
          </div>
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="password">Password</Label>
          <PasswordInput id="password" autoComplete="new-password" placeholder="••••••••" {...register('password')} />
          {errors.password ? (
            <p className="text-xs text-destructive">{errors.password.message}</p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Min 8 chars, with upper, lower, number & special character.
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="confirm_password">Confirm password</Label>
          <PasswordInput id="confirm_password" autoComplete="new-password" placeholder="••••••••" {...register('confirm_password')} />
          {errors.confirm_password && <p className="text-xs text-destructive">{errors.confirm_password.message}</p>}
        </div>

        <div className="flex items-start gap-2">
          <Checkbox
            id="terms"
            className="mt-0.5"
            onCheckedChange={(v) => setValue('accept_terms', v === true)}
          />
          <Label htmlFor="terms" className="text-sm font-normal text-muted-foreground">
            I agree to the{' '}
            <a href="#" className="text-primary hover:underline">Terms of Service</a> and{' '}
            <a href="#" className="text-primary hover:underline">Privacy Policy</a>.
          </Label>
        </div>
        {errors.accept_terms && <p className="text-xs text-destructive">{errors.accept_terms.message}</p>}

        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Create account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link to="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}

function GoogleIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
    </svg>
  );
}
