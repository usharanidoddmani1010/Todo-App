/*
# TaskFlow — initial schema

## Overview
Creates the full multi-tenant schema for the TaskFlow todo application:
profiles, categories, todos, and activity_logs. Every table is owner-scoped
to the authenticated user via Row Level Security.

## 1. New Tables

### profiles
- `id` uuid PRIMARY KEY, references `auth.users(id)` ON DELETE CASCADE.
  One row per user, created automatically by trigger on sign-up.
- `email` text NOT NULL.
- `first_name` text.
- `last_name` text.
- `avatar_url` text.
- `created_at` timestamptz DEFAULT now().
- `updated_at` timestamptz DEFAULT now().

### categories
- `id` uuid PRIMARY KEY DEFAULT gen_random_uuid().
- `user_id` uuid NOT NULL DEFAULT auth.uid(), references `auth.users(id)` ON DELETE CASCADE.
- `name` text NOT NULL.
- `color` text DEFAULT 'blue'.
- `created_at` timestamptz DEFAULT now().
- `updated_at` timestamptz DEFAULT now().

### todos
- `id` uuid PRIMARY KEY DEFAULT gen_random_uuid().
- `user_id` uuid NOT NULL DEFAULT auth.uid(), references `auth.users(id)` ON DELETE CASCADE.
- `title` text NOT NULL.
- `description` text.
- `priority` text NOT NULL DEFAULT 'medium' (low | medium | high | urgent).
- `status` text NOT NULL DEFAULT 'pending' (pending | in_progress | completed | archived).
- `due_date` timestamptz.
- `reminder` timestamptz.
- `completed` boolean NOT NULL DEFAULT false.
- `favorite` boolean NOT NULL DEFAULT false.
- `archived` boolean NOT NULL DEFAULT false.
- `category_id` uuid REFERENCES categories(id) ON DELETE SET NULL.
- `estimated_minutes` integer.
- `sort_order` integer NOT NULL DEFAULT 0.
- `created_at` timestamptz DEFAULT now().
- `updated_at` timestamptz DEFAULT now().

### activity_logs
- `id` uuid PRIMARY KEY DEFAULT gen_random_uuid().
- `user_id` uuid NOT NULL DEFAULT auth.uid(), references `auth.users(id)` ON DELETE CASCADE.
- `action` text NOT NULL.
- `todo_id` uuid REFERENCES todos(id) ON DELETE SET NULL.
- `created_at` timestamptz DEFAULT now().

## 2. Indexes
- `todos` on (user_id), (user_id, completed), (user_id, archived), (user_id, due_date), (user_id, sort_order), (category_id).
- `categories` on (user_id).
- `activity_logs` on (user_id, created_at desc), (todo_id).

## 3. Triggers / Functions
- `handle_updated_at()` — bumps `updated_at` on row update for profiles, categories, todos.
- `handle_new_user()` — inserts a `profiles` row whenever a new auth.users row is created.
- `log_todo_activity()` — after INSERT/UPDATE/DELETE on todos, writes an `activity_logs` row.

## 4. Security (RLS)
RLS enabled on all four tables. Policies are owner-scoped (auth.uid() = user_id)
for categories, todos, activity_logs. profiles is keyed by `id` (the user's own
auth uid) so policies compare `auth.uid() = id`. Four policies per table
(SELECT / INSERT / UPDATE / DELETE), scoped `TO authenticated`.

## 5. Storage
Creates a public `avatars` storage bucket for user profile pictures.
*/

-- =========================================================
-- profiles
-- =========================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  first_name text,
  last_name text,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_profile" ON public.profiles;
CREATE POLICY "select_own_profile" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "insert_own_profile" ON public.profiles;
CREATE POLICY "insert_own_profile" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "update_own_profile" ON public.profiles;
CREATE POLICY "update_own_profile" ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "delete_own_profile" ON public.profiles;
CREATE POLICY "delete_own_profile" ON public.profiles
  FOR DELETE TO authenticated USING (auth.uid() = id);

-- =========================================================
-- categories
-- =========================================================
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  color text NOT NULL DEFAULT 'blue',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_categories_user_id ON public.categories(user_id);

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_categories" ON public.categories;
CREATE POLICY "select_own_categories" ON public.categories
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_categories" ON public.categories;
CREATE POLICY "insert_own_categories" ON public.categories
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_categories" ON public.categories;
CREATE POLICY "update_own_categories" ON public.categories
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_categories" ON public.categories;
CREATE POLICY "delete_own_categories" ON public.categories
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- =========================================================
-- todos
-- =========================================================
CREATE TABLE IF NOT EXISTS public.todos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  priority text NOT NULL DEFAULT 'medium' CHECK (priority IN ('low','medium','high','urgent')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','in_progress','completed','archived')),
  due_date timestamptz,
  reminder timestamptz,
  completed boolean NOT NULL DEFAULT false,
  favorite boolean NOT NULL DEFAULT false,
  archived boolean NOT NULL DEFAULT false,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  estimated_minutes integer,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_todos_user_id ON public.todos(user_id);
CREATE INDEX IF NOT EXISTS idx_todos_user_completed ON public.todos(user_id, completed);
CREATE INDEX IF NOT EXISTS idx_todos_user_archived ON public.todos(user_id, archived);
CREATE INDEX IF NOT EXISTS idx_todos_user_due_date ON public.todos(user_id, due_date);
CREATE INDEX IF NOT EXISTS idx_todos_user_sort ON public.todos(user_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_todos_category_id ON public.todos(category_id);

ALTER TABLE public.todos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_todos" ON public.todos;
CREATE POLICY "select_own_todos" ON public.todos
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_todos" ON public.todos;
CREATE POLICY "insert_own_todos" ON public.todos
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_todos" ON public.todos;
CREATE POLICY "update_own_todos" ON public.todos
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_todos" ON public.todos;
CREATE POLICY "delete_own_todos" ON public.todos
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- =========================================================
-- activity_logs
-- =========================================================
CREATE TABLE IF NOT EXISTS public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  action text NOT NULL,
  todo_id uuid REFERENCES public.todos(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_activity_user_created ON public.activity_logs(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_todo_id ON public.activity_logs(todo_id);

ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "select_own_activity_logs" ON public.activity_logs;
CREATE POLICY "select_own_activity_logs" ON public.activity_logs
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_activity_logs" ON public.activity_logs;
CREATE POLICY "insert_own_activity_logs" ON public.activity_logs
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_activity_logs" ON public.activity_logs;
CREATE POLICY "update_own_activity_logs" ON public.activity_logs
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_activity_logs" ON public.activity_logs;
CREATE POLICY "delete_own_activity_logs" ON public.activity_logs
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- =========================================================
-- updated_at trigger function
-- =========================================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_updated_at ON public.profiles;
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS categories_updated_at ON public.categories;
CREATE TRIGGER categories_updated_at BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS todos_updated_at ON public.todos;
CREATE TRIGGER todos_updated_at BEFORE UPDATE ON public.todos
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- =========================================================
-- auto-create profile on sign-up
-- =========================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, first_name, last_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'first_name', ''),
    COALESCE(NEW.raw_user_meta_data->>'last_name', ''),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =========================================================
-- activity log trigger
-- =========================================================
CREATE OR REPLACE FUNCTION public.log_todo_activity()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  act text;
  t_id uuid;
BEGIN
  IF TG_OP = 'INSERT' THEN
    act := 'created';
    t_id := NEW.id;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.completed = false AND NEW.completed = true THEN
      act := 'completed';
    ELSIF OLD.completed = true AND NEW.completed = false THEN
      act := 'uncompleted';
    ELSIF OLD.favorite = false AND NEW.favorite = true THEN
      act := 'favorited';
    ELSIF OLD.favorite = true AND NEW.favorite = false THEN
      act := 'unfavorited';
    ELSIF OLD.archived = false AND NEW.archived = true THEN
      act := 'archived';
    ELSIF OLD.archived = true AND NEW.archived = false THEN
      act := 'restored';
    ELSE
      act := 'updated';
    END IF;
    t_id := NEW.id;
  ELSIF TG_OP = 'DELETE' THEN
    act := 'deleted';
    t_id := OLD.id;
  END IF;

  INSERT INTO public.activity_logs (user_id, action, todo_id)
  VALUES (COALESCE(NEW.user_id, OLD.user_id), act, t_id);

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS todos_activity_insert ON public.todos;
CREATE TRIGGER todos_activity_insert AFTER INSERT ON public.todos
  FOR EACH ROW EXECUTE FUNCTION public.log_todo_activity();

DROP TRIGGER IF EXISTS todos_activity_update ON public.todos;
CREATE TRIGGER todos_activity_update AFTER UPDATE ON public.todos
  FOR EACH ROW EXECUTE FUNCTION public.log_todo_activity();

DROP TRIGGER IF EXISTS todos_activity_delete ON public.todos;
CREATE TRIGGER todos_activity_delete AFTER DELETE ON public.todos
  FOR EACH ROW EXECUTE FUNCTION public.log_todo_activity();

-- =========================================================
-- Storage bucket for avatars
-- =========================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Allow authenticated users to manage their own avatar objects
DROP POLICY IF EXISTS "avatar_select" ON storage.objects;
CREATE POLICY "avatar_select" ON storage.objects
  FOR SELECT TO public USING (bucket_id = 'avatars');

DROP POLICY IF EXISTS "avatar_insert_own" ON storage.objects;
CREATE POLICY "avatar_insert_own" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND owner = auth.uid());

DROP POLICY IF EXISTS "avatar_update_own" ON storage.objects;
CREATE POLICY "avatar_update_own" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'avatars' AND owner = auth.uid())
  WITH CHECK (bucket_id = 'avatars' AND owner = auth.uid());

DROP POLICY IF EXISTS "avatar_delete_own" ON storage.objects;
CREATE POLICY "avatar_delete_own" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND owner = auth.uid());
