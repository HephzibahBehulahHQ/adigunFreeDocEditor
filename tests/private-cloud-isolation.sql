-- Disposable PostgreSQL fixture only; not a shared-project migration.
create role anon;
create role authenticated;
create schema auth;
create schema extensions;
create extension pgcrypto schema extensions;
create table auth.users(id uuid primary key,email text);
create table auth.sessions(id uuid primary key,user_id uuid references auth.users(id));
create function auth.uid() returns uuid language sql stable as $$ select null::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select '{}'::jsonb $$;
\i /work/supabase/migrations/20261123003016_adigunfreedoceditor_product_accounts.sql
insert into adigunfreedoceditor_private.account_worker_key(proof_hash) values(sha256(convert_to(repeat('p',72),'UTF8')));
\i /work/supabase/private-cloud-preflight.sql
\i /work/supabase/migrations/DRAFT_20261220_private_cloud.sql
insert into auth.users values ('11111111-1111-4111-a111-111111111111','a@example.test'),('22222222-2222-4222-a222-222222222222','b@example.test');
insert into auth.sessions values ('33333333-3333-4333-a333-333333333333','11111111-1111-4111-a111-111111111111'),('44444444-4444-4444-a444-444444444444','22222222-2222-4222-a222-222222222222');
insert into adigunfreedoceditor_private.product_accounts(user_id,login_email,password_hash) select id,email,'test-only-no-real-password' from auth.users;
insert into adigunfreedoceditor_private.verified_sessions(session_id,user_id,expires_at) select id,user_id,statement_timestamp()+interval '1 hour' from auth.sessions;
set role anon;
do $$
declare a uuid='11111111-1111-4111-a111-111111111111'; b uuid='22222222-2222-4222-a222-222222222222'; sa uuid='33333333-3333-4333-a333-333333333333'; sb uuid='44444444-4444-4444-a444-444444444444'; proof text=repeat('p',72); p uuid; r jsonb; value jsonb='{"title":"A native notes","format":"adigun-native-preview","version":1,"document":{"kind":"docs","id":"native","name":"Notes","location":"Local","modified":"Today","size":"1KB","html":"<p>Evidence</p>","starred":false,"cells":{},"slides":[{"title":"","subtitle":"","notes":"","theme":"Corporate Blue"}],"page":1}}';
begin
 r=public.adigunfreedoceditor_private_cloud('wrong-proof',a,sa,'list');assert r->>'status'='unauthorized','proof denied';
 r=public.adigunfreedoceditor_private_cloud(proof,a,sb,'list');assert r->>'status'='unauthorized','subject/session mismatch denied';
 begin perform 1 from adigunfreedoceditor_private.cloud_projects;raise exception 'direct table access unexpectedly granted';exception when insufficient_privilege then null;end;
 for r in select malformed from (values (value-'document'),(jsonb_set(value,'{document}','null'::jsonb)),(jsonb_set(value,'{document}','{}'::jsonb)),(jsonb_set(value,'{version}','"1"'::jsonb)),(jsonb_set(value,'{document,kind}','null'::jsonb))) cases(malformed) loop
  begin perform public.adigunfreedoceditor_private_cloud(proof,a,sa,'create',null,null,r);raise exception 'malformed native accepted';exception when others then if sqlerrm<>'invalid project' then raise;end if;end;
 end loop;
 r=public.adigunfreedoceditor_private_cloud(proof,a,sa,'create',null,null,value);assert r->>'status'='ok','A creates';p=(r->'project'->>'id')::uuid;
 r=public.adigunfreedoceditor_private_cloud(proof,a,sa,'read',p);assert r->'project'->'payload'=value,'native JSON preserved';
 r=public.adigunfreedoceditor_private_cloud(proof,b,sb,'list');assert r->'projects'='[]'::jsonb,'B list empty';
 r=public.adigunfreedoceditor_private_cloud(proof,b,sb,'read',p);assert r->>'status'='not-found','B direct read denied';
 r=public.adigunfreedoceditor_private_cloud(proof,b,sb,'update',p,1,value);assert r->>'status'='not-found','B direct overwrite denied';
 r=public.adigunfreedoceditor_private_cloud(proof,b,sb,'delete',p,1);assert r->>'status'='not-found','B direct delete denied';
 r=public.adigunfreedoceditor_private_cloud(proof,a,sa,'update',p,1,value||'{"title":"Revision two"}'::jsonb);assert r->'project'->>'revision'='2','A update increments';
 r=public.adigunfreedoceditor_private_cloud(proof,a,sa,'update',p,1,value);assert r->>'status'='conflict','stale update refused';
 r=public.adigunfreedoceditor_private_cloud(proof,a,sa,'delete',p,1);assert r->>'status'='conflict','stale delete refused';
 r=public.adigunfreedoceditor_private_cloud(proof,a,sa,'profile-save',null,null,'{"displayName":"A","avatar":""}');assert r->'profile'->>'displayName'='A','profile save';
 r=public.adigunfreedoceditor_private_cloud(proof,b,sb,'profile-read');assert r->'profile'='{}'::jsonb,'profile isolated';
 r=public.adigunfreedoceditor_private_cloud(proof,a,sa,'delete',p,2);assert r->>'status'='ok','A delete';
 r=public.adigunfreedoceditor_private_cloud(proof,a,sa,'read',p);assert r->>'status'='not-found','deleted gone';
end $$;
reset role;
delete from adigunfreedoceditor_private.verified_sessions where user_id='11111111-1111-4111-a111-111111111111';
set role anon;
do $$begin assert public.adigunfreedoceditor_private_cloud(repeat('p',72),'11111111-1111-4111-a111-111111111111','33333333-3333-4333-a333-333333333333','list')->>'status'='unauthorized','revoked session refused';end $$;
reset role;
select 'PASS: actual SQL grants, A/B CRUD/profile isolation, direct IDs, native payload, revisions and revocation' as result;
