"""Verify delivery of the exact rebuild release; this does not assert full UI parity."""
import argparse
import json
import re
import time
import urllib.error
import urllib.request

parser = argparse.ArgumentParser()
parser.add_argument('--expected-commit', required=True)
args = parser.parse_args()
if not re.fullmatch(r'[a-f0-9]{40}', args.expected_commit):
    raise SystemExit('Expected a full source commit SHA')
base = 'https://adigunfreedoceditor.hephzibahbehulah.com/rebuild/'

def get(path):
    request = urllib.request.Request(base + path, headers={'Cache-Control': 'no-cache'})
    with urllib.request.urlopen(request, timeout=30) as response:
        if path.endswith('.js') and response.headers.get_content_type() not in ('application/javascript', 'text/javascript'):
            raise RuntimeError(f'{path}: wrong script content type')
        if path.endswith('.css') and response.headers.get_content_type() != 'text/css':
            raise RuntimeError(f'{path}: wrong stylesheet content type')
        if response.status != 200:
            raise RuntimeError(f'{path}: HTTP {response.status}')
        return response.read()

failure = None
for attempt in range(6):
    try:
        release = json.loads(get('release.json?source=' + args.expected_commit))
        if release.get('sourceCommit') != args.expected_commit:
            raise RuntimeError('The live release is not the expected source commit')
        html = get('?source=' + args.expected_commit).decode()
        if 'adigun-suite-root' not in html or 'AdigunFreeDocEditor' not in html:
            raise RuntimeError('The fresh application entry point is missing')
        assets = re.findall(r'(?:src|href)="\./(assets/[^"?]+)', html)
        if len(assets) < 2:
            raise RuntimeError('The application is missing its JS/CSS references')
        for path in assets:
            content = get(path)
            if not content:
                raise RuntimeError(f'Empty release asset: {path}')
        print(json.dumps({'sourceCommit': args.expected_commit, 'url': base,
                          'entryAndAssetsVerified': True, 'assetCount': len(assets),
                          'scope': 'delivery verification; complete parity remains an active goal'}))
        break
    except (OSError, ValueError, RuntimeError) as error:
        failure = error
        if attempt == 5:
            raise SystemExit(f'Live delivery verification failed: {failure}')
        time.sleep(10)
