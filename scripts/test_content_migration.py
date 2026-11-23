import copy
import json
import unittest
from extract_content import ROOT, document_pages, pages_from_text, to_document
from import_content import Api, apply_plan, plan_import


class FakeApi:
    def __init__(self):
        self.posts = {}
        self.writes = 0

    def rows(self, table, column, value):
        return [p for p in self.posts.values() if p.get(column) == value]

    def insert(self, table, row):
        assert table == 'posts'
        self.posts[row['id']] = copy.deepcopy(row)
        self.writes += 1


class MigrationTests(unittest.TestCase):
    def setUp(self):
        self.manifest = json.loads((ROOT / 'content-migration/manifest.json').read_text())

    def test_exact_pages_and_blank_pages(self):
        pages = ['  Shot: …\n\n text  \n', '', 'अक्षर\n']
        self.assertEqual(pages_from_text('\f'.join(pages) + '\f'), pages)
        self.assertEqual(document_pages(to_document(pages)), pages)

    def test_all_real_sources_roundtrip(self):
        plans = plan_import(self.manifest)
        self.assertEqual(len(plans), 6)
        self.assertEqual(sum(len(document_pages(p['post']['body'])) for p in plans), 28)
        for p in plans:
            self.assertEqual(p['post']['status'], 'draft')
            self.assertIsNone(p['post']['published_at'])
            self.assertIsNone(p['post']['cover_media_id'])

    def test_rerun_preserves_later_edits_and_publication(self):
        api = FakeApi()
        plan = plan_import(self.manifest)[0]
        apply_plan(api, plan)
        api.posts[plan['post']['id']].update(title='Author edited', status='published')
        self.assertIn('skipped', apply_plan(api, plan)['outcome'])
        self.assertEqual(api.writes, 1)
        self.assertEqual(api.posts[plan['post']['id']]['title'], 'Author edited')
        self.assertEqual(api.posts[plan['post']['id']]['status'], 'published')

    def test_changed_source_hash_refused(self):
        self.manifest['entries'][0]['source_sha256'] = 'changed'
        with self.assertRaises(ValueError):
            plan_import(self.manifest)

    def test_publish_policy_refused(self):
        self.manifest['entries'][0]['import_status'] = 'published'
        with self.assertRaises(ValueError):
            plan_import(self.manifest)

    def test_slug_collision_refused(self):
        api = FakeApi()
        plan = plan_import(self.manifest)[0]
        api.posts['other'] = {'id': 'other', 'slug': plan['post']['slug']}
        with self.assertRaises(ValueError):
            apply_plan(api, plan)
        self.assertEqual(api.writes, 0)

    def test_identity_stable(self):
        self.assertEqual(plan_import(self.manifest), plan_import(self.manifest))

    def test_media_upload_and_rerun_reuse_original_bytes(self):
        class MediaApi(FakeApi):
            def __init__(self):
                super().__init__()
                self.media = {}
                self.objects = {}
                self.uploads = 0

            def rows(self, table, column, value):
                if table == 'media':
                    return [m for m in self.media.values() if m.get(column) == value]
                return super().rows(table, column, value)

            def insert(self, table, row):
                if table == 'media':
                    self.media[row['id']] = row
                else:
                    super().insert(table, row)

            def request(self, method, path, payload=None, **kwargs):
                if method == 'GET':
                    return self.objects[path]
                if path in self.objects:
                    raise RuntimeError('Supabase POST failed: HTTP 409')
                self.objects[path] = payload
                self.uploads += 1

        from import_content import BUCKET, safe_path
        api = MediaApi()
        plan = plan_import(self.manifest)[0]
        asset = plan['assets'][0]
        # Simulate crash after Storage upload but before media row insertion.
        path = f'/storage/v1/object/{BUCKET}/{asset["storage_path"]}'
        api.objects[path] = safe_path(asset['_source']).read_bytes()
        apply_plan(api, plan, upload_media=True)
        apply_plan(api, plan, upload_media=True)
        self.assertEqual(len(api.media), 1)
        self.assertEqual(api.uploads, 0)
        self.assertEqual(api.objects[path], safe_path(asset['_source']).read_bytes())
        self.assertIsNone(api.posts[plan['post']['id']]['cover_media_id'])
        # A colliding object with different content must not be adopted.
        api.media.clear()
        api.objects[path] = b'wrong'
        with self.assertRaises(ValueError):
            apply_plan(api, plan, upload_media=True)

    def test_no_secret_sent_over_remote_http(self):
        with self.assertRaises(ValueError):
            Api('http://example.com', 'not-a-secret')


if __name__ == '__main__':
    unittest.main()
