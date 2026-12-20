-- REVIEW ONLY. Do not apply to the shared Supabase project without owner/integrator review.
-- Prerequisite: existing adigunfreedoceditor product account migration and worker proof.
-- Production namespace only; a preview deployment needs an isolated equivalent reviewed separately.
begin;
do $$begin
 if to_regnamespace('adigunfreedoceditor_private') is null or to_regclass('adigunfreedoceditor_private.product_accounts') is null or to_regclass('adigunfreedoceditor_private.verified_sessions') is null or to_regprocedure('adigunfreedoceditor_private.worker_is_authorized(text)') is null then raise exception 'Missing existing product account prerequisites; do not reapply baseline migration';end if;
 if to_regclass('adigunfreedoceditor_private.cloud_projects') is not null or to_regclass('adigunfreedoceditor_private.cloud_profiles') is not null or to_regclass('adigunfreedoceditor_private.cloud_projects_owner') is not null or exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname='adigunfreedoceditor_private_cloud') then raise exception 'Private cloud object collision; stop without overwriting existing data';end if;
end $$;
create table adigunfreedoceditor_private.cloud_projects (
 id uuid primary key default pg_catalog.gen_random_uuid(),
 owner_id uuid not null references adigunfreedoceditor_private.product_accounts(user_id) on delete cascade,
 title text not null check(length(title) between 1 and 200),
 document jsonb not null check(pg_catalog.octet_length(document::text)<=2097152),
 revision integer not null default 1 check(revision>0),
 updated_at timestamptz not null default statement_timestamp()
);
create index cloud_projects_owner on adigunfreedoceditor_private.cloud_projects(owner_id,updated_at desc);
create table adigunfreedoceditor_private.cloud_profiles (
 owner_id uuid primary key references adigunfreedoceditor_private.product_accounts(user_id) on delete cascade,
 profile jsonb not null check(pg_catalog.octet_length(profile::text)<=150000),
 updated_at timestamptz not null default statement_timestamp()
);
alter table adigunfreedoceditor_private.cloud_projects enable row level security;
alter table adigunfreedoceditor_private.cloud_profiles enable row level security;
revoke all on adigunfreedoceditor_private.cloud_projects,adigunfreedoceditor_private.cloud_profiles from public,anon,authenticated;

create function public.adigunfreedoceditor_private_cloud(worker_proof text,subject_id uuid,verified_session_id uuid,operation text,project_id uuid default null,expected_revision integer default null,value jsonb default '{}'::jsonb)
returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare found_project adigunfreedoceditor_private.cloud_projects; result jsonb;
begin
 -- Only the product Worker may supply the subject, after checking its sealed cookie.
 -- A provider session must still be verified: password-reset revocation removes it.
 if adigunfreedoceditor_private.worker_is_authorized(worker_proof) is not true
 or not exists(select 1 from adigunfreedoceditor_private.verified_sessions s where s.user_id=subject_id and s.session_id=verified_session_id and s.expires_at>statement_timestamp())
 then return jsonb_build_object('status','unauthorized'); end if;
 if operation='list' then
  select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'title',p.title,'revision',p.revision,'updatedAt',p.updated_at) order by p.updated_at desc),'[]'::jsonb) into result from adigunfreedoceditor_private.cloud_projects p where p.owner_id=subject_id;
  return jsonb_build_object('status','ok','projects',result);
 elsif operation='profile-read' then
  select profile into result from adigunfreedoceditor_private.cloud_profiles where owner_id=subject_id;
  return jsonb_build_object('status','ok','profile',coalesce(result,'{}'::jsonb));
 elsif operation='profile-save' then
  if jsonb_typeof(value->'displayName') is distinct from 'string' or length(value->>'displayName') not between 1 and 100 or jsonb_typeof(value->'avatar') is distinct from 'string' or length(value->>'avatar')>140000 or (value->>'avatar'<>'' and value->>'avatar'!~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$') then raise exception 'invalid profile'; end if;
  result=jsonb_build_object('displayName',value->>'displayName','avatar',value->>'avatar');
  insert into adigunfreedoceditor_private.cloud_profiles(owner_id,profile) values(subject_id,result) on conflict(owner_id) do update set profile=excluded.profile,updated_at=statement_timestamp();
  return jsonb_build_object('status','ok','profile',result);
 elsif operation='read' then
  select * into found_project from adigunfreedoceditor_private.cloud_projects where id=project_id and owner_id=subject_id;
  if not found then return jsonb_build_object('status','not-found'); end if;
 elsif operation in ('create','update') then
  if jsonb_typeof(value) is distinct from 'object'
   or value->>'format' is distinct from 'adigun-native-preview'
   or jsonb_typeof(value->'version') is distinct from 'number' or value->'version' is distinct from '1'::jsonb
   or jsonb_typeof(value->'title') is distinct from 'string' or length(btrim(coalesce(value->>'title',''))) not between 1 and 200
   or jsonb_typeof(value->'document') is distinct from 'object'
   or value->'document'->>'kind' is null or value->'document'->>'kind' not in ('docs','sheets','slides','pdf')
   or exists(select 1 from unnest(array['id','name','location','modified','size','html']) key where jsonb_typeof(value->'document'->key) is distinct from 'string')
   or jsonb_typeof(value->'document'->'starred') is distinct from 'boolean'
   or jsonb_typeof(value->'document'->'cells') is distinct from 'object'
   or jsonb_typeof(value->'document'->'slides') is distinct from 'array'
   or jsonb_typeof(value->'document'->'page') is distinct from 'number'
   or octet_length(value::text)>2097152 then raise exception 'invalid project'; end if;
  if (value->'document'->>'page')::numeric < 1 or (value->'document'->>'page')::numeric <> trunc((value->'document'->>'page')::numeric)
   or jsonb_array_length(value->'document'->'slides') not between 1 and 200
   or (select count(*) from jsonb_object_keys(value->'document'->'cells')) > 2600
   or length(value->'document'->>'html')>1500000
   then raise exception 'invalid project'; end if;
  value=jsonb_set(value,'{title}',to_jsonb(btrim(value->>'title')));
  -- Serialise per-member quota checks; callers cannot select a different owner.
  perform 1 from adigunfreedoceditor_private.product_accounts where user_id=subject_id for update;
  if operation='create' then
   if (select count(*) from adigunfreedoceditor_private.cloud_projects where owner_id=subject_id)>=500 then return jsonb_build_object('status','quota'); end if;
   insert into adigunfreedoceditor_private.cloud_projects(owner_id,title,document) values(subject_id,value->>'title',value) returning * into found_project;
  else
   update adigunfreedoceditor_private.cloud_projects set title=value->>'title',document=value,revision=revision+1,updated_at=statement_timestamp() where id=project_id and owner_id=subject_id and revision=expected_revision returning * into found_project;
   if not found then
    if exists(select 1 from adigunfreedoceditor_private.cloud_projects where id=project_id and owner_id=subject_id) then return jsonb_build_object('status','conflict'); else return jsonb_build_object('status','not-found'); end if;
   end if;
  end if;
 elsif operation='delete' then
  delete from adigunfreedoceditor_private.cloud_projects where id=project_id and owner_id=subject_id and revision=expected_revision returning * into found_project;
  if not found then
   if exists(select 1 from adigunfreedoceditor_private.cloud_projects where id=project_id and owner_id=subject_id) then return jsonb_build_object('status','conflict'); else return jsonb_build_object('status','not-found'); end if;
  end if;
  return jsonb_build_object('status','ok');
 else raise exception 'invalid operation'; end if;
 return jsonb_build_object('status','ok','project',jsonb_build_object('id',found_project.id,'title',found_project.title,'revision',found_project.revision,'updatedAt',found_project.updated_at,'payload',found_project.document));
end;
$$;
revoke all on function public.adigunfreedoceditor_private_cloud(text,uuid,uuid,text,uuid,integer,jsonb) from public,anon,authenticated;
grant execute on function public.adigunfreedoceditor_private_cloud(text,uuid,uuid,text,uuid,integer,jsonb) to anon;
commit;
