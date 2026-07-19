import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  accent?: 'primary' | 'success' | 'warning' | 'destructive' | 'accent';
  hint?: string;
}

const accents = {
  primary: 'from-primary/20 to-primary/5 text-primary',
  success: 'from-success/20 to-success/5 text-success',
  warning: 'from-warning/20 to-warning/5 text-warning',
  destructive: 'from-destructive/20 to-destructive/5 text-destructive',
  accent: 'from-accent/20 to-accent/5 text-accent',
} as const;

export function StatCard({ label, value, icon, accent = 'primary', hint }: StatCardProps) {
  return (
    <div className="glass glass-hover relative overflow-hidden rounded-2xl p-5">
      <div className={cn('absolute -right-6 -top-6 h-24 w-24 rounded-full bg-gradient-to-br opacity-60 blur-2xl', accents[accent])} />
      <div className="relative flex items-start justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className="mt-2 font-display text-3xl font-bold">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </div>
        <div className={cn('grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br', accents[accent])}>
          {icon}
        </div>
      </div>
    </div>
  );
}
