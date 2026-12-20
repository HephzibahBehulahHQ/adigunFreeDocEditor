-- READ-ONLY, scoped preflight. Returns no proof/key, user email, token or document content.
-- Run with the authorised migration role on the intended product database.
begin transaction read only;
do $$
declare missing text;
begin
 if to_regnamespace('adigunfreedoceditor_private') is null then raise exception 'Missing existing product account schema; stop, do not replay baseline account migration';end if;
 foreach missing in array array['product_accounts','verified_sessions','account_worker_key'] loop
  if to_regclass('adigunfreedoceditor_private.'||missing) is null then raise exception 'Missing existing prerequisite table %',missing;end if;
 end loop;
 if to_regprocedure('adigunfreedoceditor_private.worker_is_authorized(text)') is null then raise exception 'Missing existing Worker authorization function';end if;
 if (select count(*) from adigunfreedoceditor_private.account_worker_key)<>1 then raise exception 'Existing Worker proof is not provisioned exactly once; stop without reading its value';end if;
 if to_regclass('adigunfreedoceditor_private.cloud_projects') is not null or to_regclass('adigunfreedoceditor_private.cloud_profiles') is not null or to_regclass('adigunfreedoceditor_private.cloud_projects_owner') is not null then raise exception 'Private cloud name collision; do not overwrite or drop existing objects';end if;
 if exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='adigunfreedoceditor_private_cloud') then raise exception 'Private cloud RPC name collision';end if;
 if not exists(select 1 from pg_roles where rolname='anon') or not exists(select 1 from pg_roles where rolname='authenticated') then raise exception 'Missing expected provider roles';end if;
end $$;
select 'PASS: existing product prerequisites present and new private-cloud names absent' as preflight;
rollback;
