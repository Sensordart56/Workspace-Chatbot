-- Restrict the server-side retrieval function to the service role.
alter function public.match_chunks(extensions.vector, uuid, integer) set search_path = public, extensions, pg_temp;
revoke all on function public.match_chunks(extensions.vector, uuid, integer) from public, anon, authenticated;
grant execute on function public.match_chunks(extensions.vector, uuid, integer) to service_role;
