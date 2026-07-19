/*
# Revoke PUBLIC execute on handle_new_user

Functions are executable by PUBLIC by default. The previous migration
revoked from anon and authenticated explicitly, but those roles inherit
the PUBLIC grant, so the RPC remained callable. Revoke from PUBLIC and
re-grant only to postgres.
*/

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO postgres;
