import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Flame,
  ListTodo,
  Plus,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { isToday, isThisWeek, isPast, parseISO } from 'date-fns';
import { StatCard } from '@/components/StatCard';
import { ProgressCircle } from '@/components/ProgressCircle';
import { EmptyState } from '@/components/EmptyState';
import { TodoCard } from '@/components/todos/TodoCard';
import { TodoDialog } from '@/components/todos/TodoDialog';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAuth } from '@/context/AuthContext';
import { useTodos } from '@/hooks/use-todos';
import { useCategories } from '@/hooks/use-categories';
import {
  archiveTodo,
  deleteTodo,
  duplicateTodo,
  toggleComplete,
  toggleFavorite,
} from '@/services/todos';
import { useAppToast } from '@/hooks/use-app-toast';
import type { Todo } from '@/types';

const QUOTES = [
  'The secret of getting ahead is getting started. — Mark Twain',
  'Focus on being productive instead of busy. — Tim Ferriss',
  'Done is better than perfect.',
  'Small steps every day add up to big results.',
  'Discipline is the bridge between goals and accomplishment.',
];

export default function DashboardPage() {
  const { profile } = useAuth();
  const toast = useAppToast();
  const { todos, loading, reload } = useTodos({ status: 'all' });
  const { categories } = useCategories();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Todo | null>(null);

  const stats = useMemo(() => {
    const active = todos.filter((t) => !t.archived);
    const completed = active.filter((t) => t.completed).length;
    const pending = active.length - completed;
    const overdue = active.filter(
      (t) => !t.completed && t.due_date && isPast(parseISO(t.due_date)) && !isToday(parseISO(t.due_date)),
    ).length;
    const highPriority = active.filter((t) => !t.completed && (t.priority === 'high' || t.priority === 'urgent')).length;
    const completionRate = active.length ? (completed / active.length) * 100 : 0;
    return { total: active.length, completed, pending, overdue, highPriority, completionRate };
  }, [todos]);

  const todays = useMemo(
    () => todos.filter((t) => !t.archived && !t.completed && t.due_date && isToday(parseISO(t.due_date))),
    [todos],
  );
  const upcoming = useMemo(
    () =>
      todos
        .filter((t) => !t.archived && !t.completed && t.due_date && isThisWeek(parseISO(t.due_date), { weekStartsOn: 1 }) && !isToday(parseISO(t.due_date)))
        .slice(0, 5),
    [todos],
  );

  const quote = useMemo(() => QUOTES[new Date().getDate() % QUOTES.length], []);

  const handleAction = async (fn: () => Promise<unknown>, successMsg: string) => {
    try {
      await fn();
      toast.success(successMsg);
      reload();
    } catch (e) {
      toast.error('Action failed', e instanceof Error ? e.message : 'Unknown error');
    }
  };

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  };

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight">
            {greeting()}, {profile?.first_name || 'there'}.
          </h1>
          <p className="mt-1 text-muted-foreground">Here&apos;s what&apos;s happening in your workspace today.</p>
        </div>
        <Button onClick={() => { setEditing(null); setDialogOpen(true); }} className="gap-2">
          <Plus className="h-4 w-4" /> Quick add task
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Tasks" value={stats.total} icon={<ListTodo className="h-5 w-5" />} accent="primary" />
        <StatCard label="Completed" value={stats.completed} icon={<CheckCircle2 className="h-5 w-5" />} accent="success" />
        <StatCard label="Pending" value={stats.pending} icon={<Clock className="h-5 w-5" />} accent="warning" />
        <StatCard label="Overdue" value={stats.overdue} icon={<AlertTriangle className="h-5 w-5" />} accent="destructive" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: today + upcoming */}
        <div className="space-y-6 lg:col-span-2">
          <Card className="glass p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Today&apos;s tasks</h2>
              <Link to="/app/todos?status=today" className="text-xs text-primary hover:underline">View all</Link>
            </div>
            {loading ? (
              <SkeletonList />
            ) : todays.length === 0 ? (
              <EmptyState
                icon={<Sparkles className="h-7 w-7" />}
                title="Nothing due today"
                description="Enjoy the calm — or plan ahead by adding a task."
                action={<Button size="sm" onClick={() => { setEditing(null); setDialogOpen(true); }} className="gap-2"><Plus className="h-4 w-4" /> Add task</Button>}
              />
            ) : (
              <div className="space-y-3">
                {todays.map((t) => (
                  <TodoCard
                    key={t.id}
                    todo={t}
                    onEdit={(todo) => { setEditing(todo); setDialogOpen(true); }}
                    onToggleComplete={(todo) => handleAction(() => toggleComplete(todo.id, !todo.completed), todo.completed ? 'Marked incomplete' : 'Marked complete')}
                    onToggleFavorite={(todo) => handleAction(() => toggleFavorite(todo.id, !todo.favorite), todo.favorite ? 'Removed favorite' : 'Added favorite')}
                    onDuplicate={(todo) => handleAction(() => duplicateTodo(todo), 'Task duplicated')}
                    onArchive={(todo) => handleAction(() => archiveTodo(todo.id, !todo.archived), todo.archived ? 'Task restored' : 'Task archived')}
                    onDelete={(todo) => handleAction(() => deleteTodo(todo.id), 'Task deleted')}
                  />
                ))}
              </div>
            )}
          </Card>

          <Card className="glass p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold">Upcoming this week</h2>
              <Link to="/app/todos?status=week" className="text-xs text-primary hover:underline">View all</Link>
            </div>
            {upcoming.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No tasks scheduled for this week.</p>
            ) : (
              <div className="space-y-3">
                {upcoming.map((t) => (
                  <TodoCard
                    key={t.id}
                    todo={t}
                    onEdit={(todo) => { setEditing(todo); setDialogOpen(true); }}
                    onToggleComplete={(todo) => handleAction(() => toggleComplete(todo.id, !todo.completed), todo.completed ? 'Marked incomplete' : 'Marked complete')}
                    onToggleFavorite={(todo) => handleAction(() => toggleFavorite(todo.id, !todo.favorite), todo.favorite ? 'Removed favorite' : 'Added favorite')}
                    onDuplicate={(todo) => handleAction(() => duplicateTodo(todo), 'Task duplicated')}
                    onArchive={(todo) => handleAction(() => archiveTodo(todo.id, !todo.archived), todo.archived ? 'Task restored' : 'Task archived')}
                    onDelete={(todo) => handleAction(() => deleteTodo(todo.id), 'Task deleted')}
                  />
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right: progress + categories + quote */}
        <div className="space-y-6">
          <Card className="glass flex flex-col items-center p-5">
            <h2 className="mb-3 w-full text-left font-display text-lg font-semibold">Completion rate</h2>
            <ProgressCircle value={stats.completionRate} label="done" />
            <div className="mt-4 grid w-full grid-cols-2 gap-2 text-center">
              <div className="rounded-lg bg-muted/50 p-2">
                <p className="text-xs text-muted-foreground">High priority</p>
                <p className="font-display text-lg font-bold text-warning">{stats.highPriority}</p>
              </div>
              <div className="rounded-lg bg-muted/50 p-2">
                <p className="text-xs text-muted-foreground">Pending</p>
                <p className="font-display text-lg font-bold">{stats.pending}</p>
              </div>
            </div>
          </Card>

          <Card className="glass p-5">
            <h2 className="mb-3 font-display text-lg font-semibold">Categories</h2>
            {categories.length === 0 ? (
              <p className="text-sm text-muted-foreground">No categories yet.</p>
            ) : (
              <ul className="space-y-2">
                {categories.slice(0, 5).map((c) => {
                  const count = todos.filter((t) => t.category_id === c.id && !t.archived).length;
                  return (
                    <li key={c.id} className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: CATEGORY_HEX[c.color] ?? '#6366f1' }} />
                        {c.name}
                      </span>
                      <span className="text-muted-foreground">{count}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card className="glass relative overflow-hidden p-5">
            <div className="absolute -right-8 -top-8 h-24 w-24 rounded-full bg-gradient-to-br from-primary/30 to-accent/20 blur-2xl" />
            <Flame className="mb-2 h-5 w-5 text-primary" />
            <p className="text-sm italic text-foreground/80">&ldquo;{quote}&rdquo;</p>
            <div className="mt-3 flex items-center gap-1 text-xs text-muted-foreground">
              <TrendingUp className="h-3 w-3" /> Stay consistent
            </div>
          </Card>
        </div>
      </div>

      <TodoDialog open={dialogOpen} onOpenChange={setDialogOpen} todo={editing} onSaved={reload} />
    </div>
  );
}

const CATEGORY_HEX: Record<string, string> = {
  blue: '#3b82f6',
  indigo: '#6366f1',
  violet: '#8b5cf6',
  emerald: '#10b981',
  amber: '#f59e0b',
  rose: '#f43f5e',
  cyan: '#06b6d4',
  slate: '#64748b',
};

function SkeletonList() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 3 }).map((_, i) => (
        <div key={i} className="h-20 rounded-xl shimmer" />
      ))}
    </div>
  );
}

