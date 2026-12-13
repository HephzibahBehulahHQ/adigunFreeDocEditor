"""Verify delivery of the exact rebuild release; this does not assert full UI parity."""
import argparse
import hashlib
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
    if path.endswith(('.js', '.mjs')) and mime not in ('application/javascript', 'text/javascript'):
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
        missing_markers = [capability for capability in args.expected_capability if capability.encode() not in script_content]
        if missing_markers:
            raise RuntimeError('Expected editor markers absent from delivered scripts: ' + ', '.join(missing_markers))
        pdf_runtime_assets = 0
        if 'pdf-binary-source' in args.expected_capability:
            runtime = json.loads(get('pdfjs/runtime.json'))
            if runtime.get('sourceCommit') != args.expected_commit or not isinstance(runtime.get('assets'), list) or not 1 <= len(runtime['assets']) <= 32:
                raise RuntimeError('PDF runtime manifest does not match the exact release')
            for asset in runtime['assets']:
                path = asset.get('path', '')
                if not re.fullmatch(r'(?:assets|pdfjs)/(?:[A-Za-z0-9_.-]+/)*[A-Za-z0-9_.-]+', path) or '..' in path.split('/'):
                    raise RuntimeError('Invalid PDF runtime asset path')
                content = get(path)
                if len(content) != asset.get('bytes') or hashlib.sha256(content).hexdigest() != asset.get('sha256'):
                    raise RuntimeError(f'PDF runtime asset differs from the release manifest: {path}')
                pdf_runtime_assets += 1
        if args.expected_root_workspace:
            root_html = get('../?source=' + args.expected_commit).decode()
            if 'adigun-suite-root' not in root_html or '<base href="/rebuild/">' not in root_html:
                raise RuntimeError('The main website does not serve the rebuilt workspace')
            root_assets = re.findall(r'(?:src|href)="\./(assets/[^"?]+)', root_html)
            if root_assets != assets:
                raise RuntimeError('The main website serves different rebuild assets')
            classic_html = get('../?classic=1').decode()
            if 'adigun-suite-root' not in classic_html or 'product-overview' in classic_html:
                raise RuntimeError('The retired classic entry does not serve the fresh private workspace')
        print(json.dumps({'sourceCommit': args.expected_commit, 'url': base,
                          'entryAndAssetsVerified': True, 'mainWebsiteVerified': args.expected_root_workspace, 'assetCount': len(assets), 'pdfRuntimeAssetsVerified': pdf_runtime_assets,
                          'capabilityCodeDelivered': args.expected_capability,
                          'scope': 'delivery verification; complete parity remains an active goal'}))
        break
    except (OSError, ValueError, RuntimeError, subprocess.SubprocessError) as error:
        failure = error
        if attempt == 5:
            raise SystemExit(f'Live delivery verification failed: {failure}')
        time.sleep(10)
