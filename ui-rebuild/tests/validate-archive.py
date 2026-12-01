"""Independent ZIP reader/writer checks for the fresh Archive Manager."""
from pathlib import Path
import base64
import json
import subprocess
import zipfile

root = Path(__file__).resolve().parents[1]
work = root / 'work' / 'archive-validation'
work.mkdir(parents=True, exist_ok=True)
fixture = work / 'python-authored.zip'
output = work / 'tool-generated.zip'
expected = {'project/Grüße.txt': 'Hello 世界\n'.encode(), 'binary.dat': bytes([0, 255, 1, 128]), 'empty.txt': b''}
with zipfile.ZipFile(fixture, 'w', compression=zipfile.ZIP_DEFLATED) as archive:
    for name, data in expected.items():
        archive.writestr(name, data)
module = (root / 'src' / 'tool-archive.ts').as_uri()
script = '''import {readFileSync,writeFileSync} from 'node:fs';
import {createArchive,readArchive} from MODULE;
const files=readArchive(new Uint8Array(readFileSync(process.argv[1])));
writeFileSync(process.argv[2],createArchive(files,'maximum'));
console.log(JSON.stringify(files.map(file=>({name:file.name,bytes:Buffer.from(file.bytes).toString('base64')}))));'''.replace('MODULE', json.dumps(module))
result = subprocess.run(['node', '--experimental-strip-types', '--input-type=module', '-e', script, str(fixture), str(output)], check=True, capture_output=True, text=True)
received = {item['name']: base64.b64decode(item['bytes']) for item in json.loads(result.stdout)}
assert received == expected
with zipfile.ZipFile(output) as archive:
    assert archive.testzip() is None
    assert archive.namelist() == list(expected)
    assert {name: archive.read(name) for name in archive.namelist()} == expected
print('PASS: independent Python ZIP writer → tool extraction → ZIP creation → independent Python reader/CRC/content round trip, including nested Unicode paths, binary bytes and empty files.')
