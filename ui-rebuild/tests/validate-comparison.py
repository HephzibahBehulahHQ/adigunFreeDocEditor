"""Read generated comparison reports with Python's independent HTML parser."""
from pathlib import Path
from html.parser import HTMLParser
import json
import subprocess

root = Path(__file__).resolve().parents[1]
work = root / 'work' / 'comparison-validation'
work.mkdir(parents=True, exist_ok=True)
module = (root / 'src' / 'tool-compare.ts').as_uri()
script = '''import {writeFileSync} from 'node:fs';
import {compareTexts,comparisonHtmlReport,comparisonTextReport} from MODULE;
const a='Hello 世界\\n<svg onload=alert(1)>old</svg>\\n',b='Hello 世界\\n<img src=x onerror=alert(1)>new β\\n';
const result=compareTexts(a,b,{mode:'line',normalizeLineEndings:false}),names={original:'<Original & one>',revised:'Revised "two"'};
for(const view of ['side','unified'])writeFileSync(process.argv[1]+'/'+view+'.html',comparisonHtmlReport(result,names,view));
writeFileSync(process.argv[1]+'/report.txt',comparisonTextReport(result,names));
console.log(JSON.stringify({a,b,added:result.added,removed:result.removed}));'''.replace('MODULE', json.dumps(module))
result = subprocess.run(['node', '--experimental-strip-types', '--input-type=module', '-e', script, str(work)], check=True, capture_output=True, text=True)
expected = json.loads(result.stdout)
assert expected['added'] == expected['removed'] == 1

class ReportReader(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts, self.pre, self.text = [], None, []
    def handle_starttag(self, tag, attrs):
        assert tag not in ('script', 'img', 'iframe', 'object', 'embed')
        assert not any(key.startswith('on') or key in ('src', 'href') for key, _ in attrs)
        if tag == 'pre':
            self.pre = []
    def handle_data(self, data):
        self.text.append(data)
        if self.pre is not None:
            self.pre.append(data)
    def handle_endtag(self, tag):
        if tag == 'pre':
            self.parts.append(''.join(self.pre))
            self.pre = None

side = ReportReader()
side.feed((work / 'side.html').read_text())
assert side.parts == [expected['a'], expected['b']]
assert '<Original & one>' in ''.join(side.text)
unified = ReportReader()
unified.feed((work / 'unified.html').read_text())
assert unified.parts == ['Hello 世界\n', '<svg onload=alert(1)>old</svg>\n', '<img src=x onerror=alert(1)>new β\n']
text = (work / 'report.txt').read_text()
assert '[Added]' in text and '[Deleted]' in text and 'new β' in text
print('PASS: independent Python HTML/text report reader preserves Unicode, source reconstruction and change groups without active tags/resources or event handlers.')
