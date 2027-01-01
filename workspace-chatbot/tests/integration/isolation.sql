-- Run in a disposable Supabase environment with an administrative SQL connection.
-- All synthetic users and workspaces are rolled back.
begin;
do $test$
declare a uuid := gen_random_uuid(); b uuid := gen_random_uuid();
  wa uuid := gen_random_uuid(); wb uuid := gen_random_uuid();
  da uuid := gen_random_uuid(); db uuid := gen_random_uuid();
  v extensions.vector := array_prepend(1::real, array_fill(0::real, array[767]))::extensions.vector;
begin
  insert into auth.users(id, email) values (a, a::text || '@example.invalid'), (b, b::text || '@example.invalid');
  insert into public.workspaces(id, owner_id, name) values (wa, a, 'Isolation test A'), (wb, b, 'Isolation test B');
  insert into public.documents(id, workspace_id, filename, content_hash) values
    (da, wa, 'a.txt', 'test-a'), (db, wb, 'b.txt', 'test-b');
  insert into public.chunks(workspace_id, document_id, chunk_index, content, embedding) values
    (wa, da, 0, 'Fictional A', v), (wb, db, 0, 'Fictional B', v);
  if (select count(*) from public.match_chunks(v, wa, 5)) <> 1 then raise exception 'Retrieval isolation failed'; end if;
  if exists(select 1 from public.match_chunks(v, wa, 5) where document_id <> da) then raise exception 'Cross workspace retrieval'; end if;
  if has_function_privilege('authenticated', 'public.match_chunks(extensions.vector,uuid,integer)', 'EXECUTE') then raise exception 'Retrieval permission failed'; end if;
  perform set_config('contextdesk.test_a', a::text, true);
  perform set_config('contextdesk.test_wa', wa::text, true);
  perform set_config('contextdesk.test_wb', wb::text, true);
end $test$;
set local role authenticated;
select set_config('request.jwt.claim.sub', current_setting('contextdesk.test_a'), true);
do $test$
begin
  if not exists(select 1 from public.workspaces where id = current_setting('contextdesk.test_wa')::uuid) then raise exception 'Own workspace invisible'; end if;
  if exists(select 1 from public.workspaces where id = current_setting('contextdesk.test_wb')::uuid) then raise exception 'Cross workspace visible'; end if;
  if exists(select 1 from public.documents where workspace_id = current_setting('contextdesk.test_wb')::uuid) then raise exception 'Cross documents visible'; end if;
end $test$;
reset role;
rollback;
