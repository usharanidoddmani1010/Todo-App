import { supabase } from '@/lib/supabase';

export async function signInWithEmail(email: string, password: string) {
  return supabase.auth.signInWithPassword({ email, password });
}

export async function signUpWithEmail(
  email: string,
  password: string,
  metadata: { first_name: string; last_name: string },
) {
  return supabase.auth.signUp({
    email,
    password,
    options: { data: metadata },
  });
}

export async function signInWithGoogle() {
  return supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: window.location.origin + '/app' },
  });
}

export async function signInWithGithub() {
  return supabase.auth.signInWithOAuth({
    provider: 'github',
    options: { redirectTo: window.location.origin + '/app' },
  });
}

export async function resetPassword(email: string) {
  return supabase.auth.resetPasswordForEmail(email, {
    redirectTo: window.location.origin + '/reset-password',
  });
}

export async function resendVerification(email: string) {
  return supabase.auth.resend({ type: 'signup', email });
}

export async function updateNewPassword(newPassword: string) {
  return supabase.auth.updateUser({ password: newPassword });
}

export async function getProviders(): Promise<string[]> {
  try {
    const url = `${import.meta.env.VITE_SUPABASE_URL}/auth/v1/settings`;
    const res = await fetch(url, {
      headers: { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY },
    });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.external ?? {}) as Record<string, boolean>
      ? Object.entries(data.external as Record<string, boolean>)
          .filter(([, v]) => v)
          .map(([k]) => k)
      : [];
  } catch {
    return [];
  }
}
