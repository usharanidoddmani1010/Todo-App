import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';
import { Logo } from '@/components/Logo';
import { CheckCircle2, ListChecks, Sparkles, TrendingUp } from 'lucide-react';

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="app-shell grid min-h-screen lg:grid-cols-2">
      {/* Left brand panel */}
      <div className="relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between p-12">
        <Link to="/" className="focus-ring rounded-lg">
          <Logo size="md" />
        </Link>
        <div className="max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
            <Sparkles className="h-3.5 w-3.5" /> Premium task management
          </div>
          <h1 className="font-display text-4xl font-bold leading-tight tracking-tight">
            Where focus meets <span className="gradient-text">flow.</span>
          </h1>
          <p className="text-muted-foreground">
            TaskFlow brings the calm of a beautifully organized workspace to your daily
            work. Plan, prioritize, and complete — all in one elegant dashboard.
          </p>
          <ul className="space-y-3 text-sm">
            {[
              { icon: ListChecks, text: 'Powerful todos with priorities, categories & reminders' },
              { icon: TrendingUp, text: 'Real-time dashboard with completion analytics' },
              { icon: CheckCircle2, text: 'Secure authentication with Row Level Security' },
            ].map((f) => (
              <li key={f.text} className="flex items-start gap-3">
                <span className="mt-0.5 grid h-6 w-6 place-items-center rounded-md bg-primary/15 text-primary">
                  <f.icon className="h-3.5 w-3.5" />
                </span>
                <span className="text-foreground/80">{f.text}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-muted-foreground">© {new Date().getFullYear()} TaskFlow. Crafted with care.</p>
      </div>

      {/* Right form panel */}
      <div className="flex items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-md animate-float-in">{children}</div>
      </div>
    </div>
  );
}
