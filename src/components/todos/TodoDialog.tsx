import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2, Star } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { format } from 'date-fns';
import { Calendar as CalendarIcon } from 'lucide-react';
import { todoSchema, type TodoFormValues } from '@/lib/validations';
import { useCategories } from '@/hooks/use-categories';
import { createTodo, updateTodo, type TodoInput } from '@/services/todos';
import { useAppToast } from '@/hooks/use-app-toast';
import type { Priority, Todo } from '@/types';

interface Props {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  todo?: Todo | null;
  defaultValues?: Partial<TodoFormValues>;
  onSaved?: (todo: Todo) => void;
}

const PRIORITIES: Priority[] = ['low', 'medium', 'high', 'urgent'];

export function TodoDialog({ open, onOpenChange, todo, defaultValues, onSaved }: Props) {
  const isEdit = !!todo;
  const toast = useAppToast();
  const { categories } = useCategories();
  const [submitting, setSubmitting] = useState(false);
  const [dueDate, setDueDate] = useState<Date | undefined>(
    todo?.due_date ? new Date(todo.due_date) : defaultValues?.due_date ? new Date(defaultValues.due_date) : undefined,
  );

  const form = useForm<TodoFormValues>({
    resolver: zodResolver(todoSchema),
    defaultValues: {
      title: todo?.title ?? defaultValues?.title ?? '',
      description: todo?.description ?? '',
      priority: todo?.priority ?? defaultValues?.priority ?? 'medium',
      category_id: todo?.category_id ?? defaultValues?.category_id ?? null,
      due_date: todo?.due_date ?? defaultValues?.due_date ?? null,
      reminder: todo?.reminder ?? null,
      favorite: todo?.favorite ?? defaultValues?.favorite ?? false,
      estimated_minutes: todo?.estimated_minutes ?? null,
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        title: todo?.title ?? defaultValues?.title ?? '',
        description: todo?.description ?? '',
        priority: todo?.priority ?? defaultValues?.priority ?? 'medium',
        category_id: todo?.category_id ?? defaultValues?.category_id ?? null,
        due_date: todo?.due_date ?? defaultValues?.due_date ?? null,
        reminder: todo?.reminder ?? null,
        favorite: todo?.favorite ?? defaultValues?.favorite ?? false,
        estimated_minutes: todo?.estimated_minutes ?? null,
      });
      setDueDate(
        todo?.due_date ? new Date(todo.due_date) : defaultValues?.due_date ? new Date(defaultValues.due_date) : undefined,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, todo]);

  const onSubmit = async (values: TodoFormValues) => {
    setSubmitting(true);
    try {
      const payload: TodoInput = {
        title: values.title,
        description: values.description || null,
        priority: values.priority,
        category_id: values.category_id ?? null,
        due_date: dueDate ? dueDate.toISOString() : null,
        reminder: values.reminder ? new Date(values.reminder).toISOString() : null,
        favorite: values.favorite ?? false,
        estimated_minutes: values.estimated_minutes ?? null,
      };
      const result = isEdit ? await updateTodo(todo!.id, payload) : await createTodo(payload);
      toast.success(isEdit ? 'Task updated' : 'Task created', result.title);
      onSaved?.(result);
      onOpenChange(false);
    } catch (e) {
      toast.error('Could not save task', e instanceof Error ? e.message : 'Unknown error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Edit task' : 'Create task'}</DialogTitle>
          <DialogDescription>
            {isEdit ? 'Update the details of your task.' : 'Add a new task to your workspace.'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="title">Title</Label>
            <Input id="title" placeholder="What needs to be done?" autoFocus {...form.register('title')} />
            {form.formState.errors.title && (
              <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Add details, notes, or context…"
              rows={3}
              {...form.register('description')}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Priority</Label>
              <Select value={form.watch('priority')} onValueChange={(v) => form.setValue('priority', v as Priority)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PRIORITIES.map((p) => (
                    <SelectItem key={p} value={p} className="capitalize">{p}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label>Category</Label>
              <Select
                value={form.watch('category_id') ?? 'none'}
                onValueChange={(v) => form.setValue('category_id', v === 'none' ? null : v)}
              >
                <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No category</SelectItem>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Due date</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="w-full justify-start text-left font-normal">
                    <CalendarIcon className="h-4 w-4" />
                    {dueDate ? format(dueDate, 'PPP') : <span className="text-muted-foreground">Pick a date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={dueDate}
                    onSelect={(d) => {
                      setDueDate(d ?? undefined);
                      form.setValue('due_date', d ? d.toISOString() : null);
                    }}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="estimated_minutes">Estimated time (min)</Label>
              <Input
                id="estimated_minutes"
                type="number"
                min={0}
                placeholder="30"
                {...form.register('estimated_minutes', { setValueAs: (v) => (v === '' || v == null ? null : Number(v)) })}
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id="favorite"
              checked={form.watch('favorite')}
              onCheckedChange={(v) => form.setValue('favorite', v === true)}
            />
            <Label htmlFor="favorite" className="flex items-center gap-1.5 text-sm font-normal">
              <Star className="h-3.5 w-3.5" /> Mark as favorite
            </Label>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              {isEdit ? 'Save changes' : 'Create task'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}


