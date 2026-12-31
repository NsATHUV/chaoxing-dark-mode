import os
import unittest
from unittest.mock import patch
import edge


@patch.dict(os.environ, EDGE_CLIENT_ID='mock', EDGE_API_KEY='mock')
@patch('edge.time.sleep')
@patch('edge.build_opener')
class TestSubmission(unittest.TestCase):
    def test_operations(self, opener, sleep):
        client = opener.return_value
        response = client.open.return_value.__enter__.return_value
        response.status = 202
        response.headers = {'Location': 'operation-id'}
        response.read.side_effect = [b'{"status":"InProgress"}', b'{"status":"Succeeded"}', b'{"status":"Failed"}']
        edge.submit('/draft/package', b'zip', 'application/zip')
        self.assertEqual(client.open.call_args.args[0].full_url, edge.BASE + '/draft/package/operations/operation-id')
        with self.assertRaises(RuntimeError):
            edge.submit('', b'{}', 'application/json')
        self.assertEqual(client.open.call_count, 5)


unittest.main()
