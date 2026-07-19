import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { Button } from '@/components/ui/button';

export default function NotFoundPage() {
  return (
    <div className="app-shell grid min-h-screen place-items-center px-6">
      <div className="text-center">
        <Logo size="lg" className="justify-center" />
        <div className="mx-auto my-6 grid h-16 w-16 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Compass className="h-8 w-8" />
        </div>
        <h1 className="font-display text-5xl font-bold">404</h1>
        <p className="mt-2 text-muted-foreground">This page wandered off your task list.</p>
        <Button asChild className="mt-6">
          <Link to="/app">Back to dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
