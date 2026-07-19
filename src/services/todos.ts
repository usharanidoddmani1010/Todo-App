import { supabase } from '@/lib/supabase';
import type { Category, Todo, Priority, TodoStatus } from '@/types';

export interface TodoFilters {
  search?: string;
  category_id?: string | null;
  priority?: Priority | 'all';
  status?: 'all' | 'pending' | 'completed' | 'today' | 'week' | 'month' | 'overdue' | 'archived' | 'favorite';
}

export async function fetchTodos(filters: TodoFilters = {}): Promise<Todo[]> {
  let query = supabase
    .from('todos')
    .select('*, category:categories(*)')
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false });

  if (filters.category_id) query = query.eq('category_id', filters.category_id);
  if (filters.priority && filters.priority !== 'all') query = query.eq('priority', filters.priority);

  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).toISOString();
  const endOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7).toISOString();
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, now.getDate()).toISOString();

  switch (filters.status) {
    case 'pending':
      query = query.eq('completed', false).eq('archived', false);
      break;
    case 'completed':
      query = query.eq('completed', true).eq('archived', false);
      break;
    case 'archived':
      query = query.eq('archived', true);
      break;
    case 'favorite':
      query = query.eq('favorite', true).eq('archived', false);
      break;
    case 'today':
      query = query.eq('archived', false).gte('due_date', startOfDay).lt('due_date', endOfDay);
      break;
    case 'week':
      query = query.eq('archived', false).gte('due_date', startOfDay).lt('due_date', endOfWeek);
      break;
    case 'month':
      query = query.eq('archived', false).gte('due_date', startOfDay).lt('due_date', endOfMonth);
      break;
    case 'overdue':
      query = query.eq('completed', false).eq('archived', false).lt('due_date', startOfDay);
      break;
    default:
      query = query.eq('archived', false);
  }

  const { data, error } = await query;
  if (error) throw error;

  let result = (data || []) as unknown as Todo[];
  if (filters.search) {
    const q = filters.search.toLowerCase();
    result = result.filter(
      (t) => t.title.toLowerCase().includes(q) || (t.description ?? '').toLowerCase().includes(q),
    );
  }
  return result;
}

export interface TodoInput {
  title: string;
  description?: string | null;
  priority?: Priority;
  status?: TodoStatus;
  due_date?: string | null;
  reminder?: string | null;
  favorite?: boolean;
  category_id?: string | null;
  estimated_minutes?: number | null;
  sort_order?: number;
}

export async function createTodo(input: TodoInput): Promise<Todo> {
  const { data, error } = await supabase
    .from('todos')
    .insert({
      title: input.title,
      description: input.description ?? null,
      priority: input.priority ?? 'medium',
      status: input.status ?? 'pending',
      due_date: input.due_date ?? null,
      reminder: input.reminder ?? null,
      favorite: input.favorite ?? false,
      category_id: input.category_id ?? null,
      estimated_minutes: input.estimated_minutes ?? null,
      sort_order: input.sort_order ?? 0,
    })
    .select('*, category:categories(*)')
    .single();
  if (error) throw error;
  return data as unknown as Todo;
}

export async function updateTodo(id: string, patch: Partial<TodoInput>): Promise<Todo> {
  const { data, error } = await supabase
    .from('todos')
    .update(patch)
    .eq('id', id)
    .select('*, category:categories(*)')
    .single();
  if (error) throw error;
  return data as unknown as Todo;
}

export async function deleteTodo(id: string): Promise<void> {
  const { error } = await supabase.from('todos').delete().eq('id', id);
  if (error) throw error;
}

export async function duplicateTodo(todo: Todo): Promise<Todo> {
  const { id, created_at, updated_at, user_id, category, ...rest } = todo;
  void id; void created_at; void updated_at; void user_id; void category;
  return createTodo({
    ...rest,
    title: `${todo.title} (copy)`,
    sort_order: (todo.sort_order ?? 0) + 1,
  });
}

export async function archiveTodo(id: string, archived: boolean): Promise<Todo> {
  return updateTodo(id, { archived } as Partial<TodoInput>);
}

export async function toggleComplete(id: string, completed: boolean): Promise<Todo> {
  return updateTodo(id, {
    completed,
    status: completed ? 'completed' : 'pending',
  } as Partial<TodoInput>);
}

export async function toggleFavorite(id: string, favorite: boolean): Promise<Todo> {
  return updateTodo(id, { favorite });
}

export async function reorderTodos(orderedIds: string[]): Promise<void> {
  const updates = orderedIds.map((id, idx) => ({ id, sort_order: idx }));
  const { error } = await supabase.from('todos').upsert(updates, { onConflict: 'id' });
  if (error) throw error;
}

export async function fetchCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('name', { ascending: true });
  if (error) throw error;
  return (data || []) as unknown as Category[];
}

export async function createCategory(name: string, color: string): Promise<Category> {
  const { data, error } = await supabase
    .from('categories')
    .insert({ name, color })
    .select('*')
    .single();
  if (error) throw error;
  return data as unknown as Category;
}

export async function updateCategory(id: string, patch: Partial<Pick<Category, 'name' | 'color'>>): Promise<Category> {
  const { data, error } = await supabase
    .from('categories')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw error;
  return data as unknown as Category;
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await supabase.from('categories').delete().eq('id', id);
  if (error) throw error;
}

export async function fetchActivityLogs(limit = 20): Promise<{ id: string; action: string; created_at: string; todo_id: string | null }[]> {
  const { data, error } = await supabase
    .from('activity_logs')
    .select('id, action, created_at, todo_id')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data || []) as unknown as { id: string; action: string; created_at: string; todo_id: string | null }[];
}
