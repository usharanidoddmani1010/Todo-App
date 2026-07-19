import { CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Logo({ className, size = 'md' }: { className?: string; size?: 'sm' | 'md' | 'lg' }) {
  const dims = size === 'lg' ? 'h-11 w-11' : size === 'sm' ? 'h-8 w-8' : 'h-10 w-10';
  const icon = size === 'lg' ? 24 : size === 'sm' ? 16 : 20;
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div
        className={cn(
          'relative grid place-items-center rounded-xl bg-gradient-to-br from-primary to-accent text-white shadow-lg shadow-primary/30',
          dims,
        )}
      >
        <CheckCircle2 size={icon} strokeWidth={2.5} />
      </div>
      <span className="font-display text-xl font-bold tracking-tight">
        Task<span className="gradient-text">Flow</span>
      </span>
    </div>
  );
}
