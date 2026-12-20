"""Run actual PostgreSQL tests in an isolated disposable container; no public ports/host mounts."""
import pathlib,subprocess,time
root=pathlib.Path(__file__).resolve().parents[1]
name='freedoc-private-cloud-isolation'
image='postgres:16-alpine@sha256:e7642ac3e515e24afb33f63eb6a21f3326e4c0ae6110129f5ef206ee48502c93'
base=['docker','--host=unix:///var/run/docker.sock']
def run(args,**kw):return subprocess.run(base+args,check=True,**kw)
run(['run','--rm','--detach','--name',name,'--network','none','--memory','256m','--cpus','1','--tmpfs','/var/lib/postgresql/data:rw','-e','POSTGRES_PASSWORD=disposable-test-only',image],stdout=subprocess.DEVNULL)
try:
 for _ in range(60):
  if subprocess.run(base+['exec',name,'pg_isready','-U','postgres'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL).returncode==0:break
  time.sleep(0.5)
 else:raise RuntimeError('PostgreSQL readiness timeout')
 for folder in ['supabase/migrations','tests']:
  run(['exec',name,'mkdir','-p','/work/'+folder])
 for p in ['supabase/migrations/20261123003016_adigunfreedoceditor_product_accounts.sql','supabase/migrations/DRAFT_20261220_private_cloud.sql','tests/private-cloud-isolation.sql','supabase/private-cloud-preflight.sql']:
  run(['cp',str(root/p),name+':/work/'+p])
 run(['exec',name,'psql','-U','postgres','-v','ON_ERROR_STOP=1','-f','/work/tests/private-cloud-isolation.sql'])
 for target in ['/work/supabase/private-cloud-preflight.sql','/work/supabase/migrations/DRAFT_20261220_private_cloud.sql']:
  collision=subprocess.run(base+['exec',name,'psql','-U','postgres','-v','ON_ERROR_STOP=1','-f',target],capture_output=True,text=True)
  assert collision.returncode!=0 and 'collision' in collision.stderr.lower(), 'Expected explicit object-collision abort'
 kept=run(['exec',name,'psql','-U','postgres','-At','-c','select count(*)=1 from adigunfreedoceditor_private.cloud_profiles'],capture_output=True,text=True)
 assert kept.stdout.strip()=='t','Collision abort must preserve existing profile data'
 print('PASS: repeated migration/preflight collisions abort and existing data remains')

finally:run(['stop',name],stdout=subprocess.DEVNULL)
