"""Verify delivery of the exact rebuild release; this does not assert full UI parity."""
import argparse
import json
import re
import time
import subprocess

parser = argparse.ArgumentParser()
parser.add_argument('--expected-commit', required=True)
parser.add_argument('--expected-capability', action='append', default=[])
parser.add_argument('--expected-root-workspace', action='store_true')
args = parser.parse_args()
if not re.fullmatch(r'[a-f0-9]{40}', args.expected_commit):
    raise SystemExit('Expected a full source commit SHA')
base = 'https://adigunfreedoceditor.hephzibahbehulah.com/rebuild/'

def get(path):
    # Use the same HTTPS client as the existing production workflow's route checks.
    # Keep HTTP status, content type and source-commit validation; do not weaken the gate.
    result = subprocess.run([
        'curl', '--fail', '--silent', '--show-error', '--location',
        '--max-redirs', '3', '--max-time', '30', '--proto', '=https',
        '--header', 'Cache-Control: no-cache',
        '--write-out', '\n%{content_type}\n%{http_code}', base + path,
    ], check=True, capture_output=True)
    content, content_type, status = result.stdout.rsplit(b'\n', 2)
    mime = content_type.decode().split(';')[0].strip()
    if status != b'200':
        raise RuntimeError(f'{path}: HTTP {status.decode()}')
    if path.endswith('.js') and mime not in ('application/javascript', 'text/javascript'):
        raise RuntimeError(f'{path}: wrong script content type')
    if path.endswith('.css') and mime != 'text/css':
        raise RuntimeError(f'{path}: wrong stylesheet content type')
    return content

failure = None
for attempt in range(6):
    try:
        release = json.loads(get('release.json?source=' + args.expected_commit))
        if release.get('sourceCommit') != args.expected_commit:
            raise RuntimeError('The live release is not the expected source commit')
        if any(capability not in release.get('capabilities', []) for capability in args.expected_capability):
            raise RuntimeError('The live release is missing an expected editor capability')
        html = get('?source=' + args.expected_commit).decode()
        if 'adigun-suite-root' not in html or 'AdigunFreeDocEditor' not in html:
            raise RuntimeError('The fresh application entry point is missing')
        assets = re.findall(r'(?:src|href)="\./(assets/[^"?]+)', html)
        if len(assets) < 2:
            raise RuntimeError('The application is missing its JS/CSS references')
        script_content = b''
        for path in assets:
            content = get(path)
            if path.endswith('.js'):
                script_content += content
            if not content:
                raise RuntimeError(f'Empty release asset: {path}')
        if any(capability.encode() not in script_content for capability in args.expected_capability):
            raise RuntimeError('The expected editor marker is absent from the delivered scripts')
        if args.expected_root_workspace:
            root_html = get('../?source=' + args.expected_commit).decode()
            if 'adigun-suite-root' not in root_html or '<base href="/rebuild/">' not in root_html:
                raise RuntimeError('The main website does not serve the rebuilt workspace')
            root_assets = re.findall(r'(?:src|href)="\./(assets/[^"?]+)', root_html)
            if root_assets != assets:
                raise RuntimeError('The main website serves different rebuild assets')
            classic_html = get('../?classic=1').decode()
            if 'product-overview' not in classic_html or 'adigun-suite-root' in classic_html:
                raise RuntimeError('The previous website entry is not preserved')
        print(json.dumps({'sourceCommit': args.expected_commit, 'url': base,
                          'entryAndAssetsVerified': True, 'mainWebsiteVerified': args.expected_root_workspace, 'assetCount': len(assets),
                          'capabilityCodeDelivered': args.expected_capability,
                          'scope': 'delivery verification; complete parity remains an active goal'}))
        break
    except (OSError, ValueError, RuntimeError, subprocess.SubprocessError) as error:
        failure = error
        if attempt == 5:
            raise SystemExit(f'Live delivery verification failed: {failure}')
        time.sleep(10)
