import io
import unittest

from app import app, calculate_accuracy


class PracticeTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def upload(self, content):
        return self.client.post(
            '/api/import-json', data={'file': (io.BytesIO(content), 'set.json')}
        )

    def test_home(self):
        response = self.client.get('/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data.count(b'data-set='), 6)
        self.assertIn(b'/static/js/practice.js', response.data)

    def test_import_preserves_original_text(self):
        text = '\ufeff[{"question":"Where?","answer":"At the café."}]'
        result = self.upload(text.encode('utf-8'))
        self.assertEqual(result.status_code, 200)
        self.assertEqual(result.json['data'][0]['answer'], 'At the café.')

    def test_invalid_sets_are_rejected(self):
        for content in (b'\xff', b'not json', b'{}', b'[]', b'[{"question":"Where?","answer":" "}]'):
            with self.subTest(content=content):
                result = self.upload(content)
                self.assertEqual(result.status_code, 400)
                self.assertFalse(result.json['success'])

    def test_scoring_matches_browser(self):
        self.assertEqual(calculate_accuracy(' lets  meet at the cafe\u0301', 'Let’s meet at the café!'), 100)
        self.assertEqual(calculate_accuracy('A MEDIUM please', 'A medium, please.'), 100)
        self.assertEqual(calculate_accuracy('!!!', 'No.'), 0)
        self.assertEqual(calculate_accuracy('train', 'trail'), 80)
        self.assertEqual(calculate_accuracy('kitten', 'sitting'), 57.1)
