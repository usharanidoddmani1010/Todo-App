import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Github, Loader2, Mail } from 'lucide-react';
import { AuthLayout } from '@/components/AuthLayout';
import { Logo } from '@/components/Logo';
import { PasswordInput } from '@/components/PasswordInput';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { useAppToast } from '@/hooks/use-app-toast';
import { signInSchema, type SignInValues } from '@/lib/validations';
import { getProviders, signInWithEmail, signInWithGithub, signInWithGoogle } from '@/services/auth';

export default function LoginPage() {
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
  } = useForm<SignInValues>({ resolver: zodResolver(signInSchema), defaultValues: { remember: true } });

  const onSubmit = async (values: SignInValues) => {
    setSubmitting(true);
    try {
      const { error } = await signInWithEmail(values.email, values.password);
      if (error) throw error;
      toast.success('Welcome back!', 'You are now signed in.');
      navigate('/app');
    } catch (e) {
      toast.error('Sign in failed', e instanceof Error ? e.message : 'Unknown error');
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
      toast.error(`${provider} sign in failed`, e instanceof Error ? e.message : 'Unknown error');
      setOauthLoading(null);
    }
  };

  return (
    <AuthLayout>
      <div className="lg:hidden mb-8">
        <Logo size="md" />
      </div>
      <div className="mb-8">
        <h2 className="font-display text-2xl font-bold">Welcome back</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">Sign in to continue to your workspace.</p>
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
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">or continue with email</span>
            </div>
          </div>
        </>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">Email</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" className="pl-9" {...register('email')} />
          </div>
          {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link to="/forgot-password" className="text-xs text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
          <PasswordInput id="password" autoComplete="current-password" placeholder="••••••••" {...register('password')} />
          {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
        </div>

        <div className="flex items-center gap-2">
          <Checkbox
            id="remember"
            defaultChecked
            onCheckedChange={(v) => setValue('remember', v === true)}
          />
          <Label htmlFor="remember" className="text-sm font-normal text-muted-foreground">
            Remember me on this device
          </Label>
        </div>

        <Button type="submit" className="w-full" disabled={submitting}>
          {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          Sign in
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Don&apos;t have an account?{' '}
        <Link to="/signup" className="font-medium text-primary hover:underline">
          Sign up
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
