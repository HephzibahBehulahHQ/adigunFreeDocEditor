"""Independent authenticated-envelope reader. Secrets arrive only over stdin, never disk."""
import base64,json,re,sys
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
entry=json.load(sys.stdin)
scope,key=entry['scope'],entry['key']
assert re.fullmatch('[0-9a-f]{64}',scope) and re.fullmatch('[0-9a-f]{64}',key)
envelope=json.loads(entry['envelope'])
assert set(envelope)=={'version','scope','iv','ciphertext'} and envelope['version']==1 and envelope['scope']==scope
raw=AESGCM(bytes.fromhex(key)).decrypt(base64.b64decode(envelope['iv'],validate=True),base64.b64decode(envelope['ciphertext'],validate=True),('adigun-private-workspace-v1:'+scope).encode())
payload=json.loads(raw)
assert payload['version']==1
assert sorted(file['name'] for file in payload['files'])==sorted(entry['names'])
assert len(payload['files'])==len(entry['names'])
print('PASS independent AES-GCM reader: authenticated expected private file set')
