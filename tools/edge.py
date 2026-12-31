"""Submit an existing extension. Never retry an ambiguous POST."""
import json
import os
import re
import time
from pathlib import Path
from urllib.request import Request, build_opener, HTTPRedirectHandler
from urllib.error import HTTPError

BASE = 'https://api.addons.microsoftedge.microsoft.com/v1/products/0097753e-73a5-4e1d-9fca-26ef61647023/submissions'


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def submit(path, body, content_type):
    headers = {'Authorization': 'ApiKey ' + os.environ['EDGE_API_KEY'],
               'X-ClientID': os.environ['EDGE_CLIENT_ID']}
    url = BASE + path
    request = Request(url, body, {**headers, 'Content-Type': content_type})
    client = build_opener(NoRedirect())
    with client.open(request, timeout=90) as response:
        operation = response.headers['Location'].rstrip('/').split('/')[-1]
        if response.status != 202 or not re.fullmatch('[a-zA-Z0-9_-]+', operation):
            raise RuntimeError('Unexpected operation response. Check Partner Center.')
    for _ in range(60):
        time.sleep(10)
        try:
            with client.open(Request(url + '/operations/' + operation, headers=headers), timeout=30) as r:
                state = json.load(r)['status']
        except HTTPError as exc:
            if exc.code == 429 or exc.code >= 500:
                continue
            raise
        if state == 'Succeeded':
            return
        if state != 'InProgress':
            raise RuntimeError('Operation failed. Check Partner Center before retrying.')
    raise TimeoutError('Operation pending. Check Partner Center before retrying.')


if __name__ == '__main__':
    submit('/draft/package', Path('dist/edge.zip').read_bytes(), 'application/zip')
    print('Upload succeeded')
    notes = Path('tools/certification.txt').read_text('utf8')
    submit('', json.dumps({'notes': notes}).encode(), 'application/json')
    print('Submitted for review')
