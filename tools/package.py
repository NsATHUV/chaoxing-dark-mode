"""Build a GitHub download and a store package from tracked extension files."""
import json
import re
import sys
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED, ZipInfo

manifest = json.loads(Path('manifest.json').read_text('utf8'))
version = manifest['version']
parts = version.split('.')
if len(parts) != 3 or not all(re.fullmatch('0|[1-9][0-9]{0,4}', x) and int(x) <= 65535 for x in parts):
    sys.exit('Expected a three-part extension version')
if sys.argv[1:] and sys.argv[1:] != ['v' + version]:
    sys.exit('Tag does not match manifest.json')
for lang in ('zh_CN', 'en'):
    messages = json.loads(Path('_locales', lang, 'messages.json').read_text('utf8'))
    for key in ('name', 'short_name', 'description'):
        value = messages[manifest[key][6:-2]]['message']
        if not value or (key == 'short_name' and len(value) > 12):
            sys.exit('Invalid localized field: ' + key)

files = ['manifest.json', 'background.js', 'LICENSE', 'INSTALL.txt', 'PRIVACY.md',
         'THIRD_PARTY_NOTICES.md', 'README.md', 'content/content.js',
         'vendor/darkreader.js', 'vendor/DARKREADER-LICENSE.txt',
         'popup/popup.html', 'popup/popup.css', 'popup/popup.js', 'popup/sponsor.js']
files += list(manifest['icons'].values())
files += ['_locales/' + lang + '/messages.json' for lang in ('zh_CN', 'en')]
Path('dist').mkdir(exist_ok=True)
for target in ('github', 'edge'):
    name = 'dist/chaoxing-dark-mode-v' + version + '.zip' if target == 'github' else 'dist/edge.zip'
    with ZipFile(name, 'w', ZIP_DEFLATED) as archive:
        for file in files:
            data = Path(file).read_bytes()
            if file == 'popup/sponsor.js' and target == 'edge':
                data = b"const SPONSOR_URL = '';\n"
            entry = ZipInfo(file, date_time=(2020, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            archive.writestr(entry, data, compress_type=ZIP_DEFLATED)
    with ZipFile(name) as archive:
        if archive.testzip() or set(archive.namelist()) != set(files):
            sys.exit('Invalid archive')
    print(name)
