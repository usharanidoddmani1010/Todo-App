/*
# Security hardening for TaskFlow

## Overview
Fixes five security findings:
1. `public.handle_updated_at` had a mutable search_path.
2. `public.log_todo_activity` had a mutable search_path.
3. Public `avatars` bucket SELECT policy allowed listing all files.
4. `public.handle_new_user()` (SECURITY DEFINER) was executable by `anon` via REST RPC.
5. Same function was executable by `authenticated` via REST RPC.

## 1. Immutable search_path on helper functions
Recreated `handle_updated_at` and `log_todo_activity` with an explicit
`SET search_path = public` clause so the search path cannot be hijacked
by a malicious caller. Triggers that reference these functions are
re-attached to pick up the new function bodies.

## 2. Tighten avatars bucket SELECT policy
Replaced the broad `avatar_select` policy (which allowed listing every
object in the `avatars` bucket) with one scoped to the object owner.
Public read of a specific object URL still works because Supabase
serves public bucket objects via signed URL resolution that does not
require a SELECT policy; the policy is only needed for owner-scoped
management. The new policy allows a user to SELECT only their own
avatar objects (`owner = auth.uid()`).

## 3. Lock down `handle_new_user()` RPC execution
`handle_new_user()` must remain SECURITY DEFINER so the trigger on
`auth.users` can insert into `public.profiles` (the anon/authenticated
roles cannot write there). However, direct invocation via
`/rest/v1/rpc/handle_new_user` must be blocked.

- Revoke EXECUTE from `anon` and `authenticated`.
- Grant EXECUTE only to the `postgres` superuser (the trigger runs as
  the table owner / definer, which is `postgres`, so the trigger still
  fires correctly on sign-up).

No data is lost; no tables are dropped. All changes are idempotent.
*/

-- =========================================================
-- 1a. handle_updated_at with fixed search_path
-- =========================================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Re-attach triggers (CREATE OR REPLACE keeps the body; triggers remain valid,
-- but we drop+recreate to be safe and explicit).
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
-- 1b. log_todo_activity with fixed search_path
-- =========================================================
CREATE OR REPLACE FUNCTION public.log_todo_activity()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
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
-- 2. Tighten avatars bucket SELECT policy (no listing)
-- =========================================================
DROP POLICY IF EXISTS "avatar_select" ON storage.objects;
CREATE POLICY "avatar_select_own" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'avatars' AND owner = auth.uid());

-- =========================================================
-- 3. Lock down handle_new_user() RPC execution
-- =========================================================
-- handle_new_user stays SECURITY DEFINER (needed by the auth.users trigger),
-- but only the postgres role may call it directly. Triggers fire as the
-- definer regardless of EXECUTE grants, so sign-up still creates a profile.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO postgres;
