#!/usr/bin/env python3
"""CLI-only Supabase REST importer. Dry run by default; insert-only, never publishes."""
import argparse
import json
import os
from pathlib import Path
import struct
import sys
import urllib.error
import urllib.parse
import urllib.request
import uuid
from extract_content import ROOT, digest, document_pages

NAMESPACE = uuid.UUID('fc409856-b02a-5ce5-9ce6-34913ba93b1e')
BUCKET = 'writing-media'


def identity(kind, key):
    return str(uuid.uuid5(NAMESPACE, f'{kind}:{key}'))


def safe_path(relative):
    path = (ROOT / relative).resolve()
    if not path.is_relative_to(ROOT):
        raise ValueError('Path outside repository')
    return path


def plan_import(manifest):
    plans = []
    for entry in manifest['entries']:
        source = safe_path(entry['source']).read_bytes()
        if digest(source) != entry['source_sha256']:
            raise ValueError(f'Source changed: {entry["id"]}; re-audit before import')
        base = safe_path(entry['extraction'])
        raw = (base / 'layout.txt').read_bytes()
        body_bytes = (base / 'body.json').read_bytes()
        if digest(raw) != entry['layout_sha256'] or digest(body_bytes) != entry['body_sha256']:
            raise ValueError('Extraction hashes changed; re-extract before import')
        body = json.loads(body_bytes)
        pages = document_pages(body)
        if len(pages) != entry['page_count'] or '\f'.join(pages) + '\f' != raw.decode():
            raise ValueError('Lossless page round-trip failed')
        if entry['category_suggestion'] not in ('work', 'blog') or not 1 <= len(entry['title']) <= 300:
            raise ValueError('Invalid category/title')
        if entry['review_status'] != 'manual-review' or entry['import_status'] != 'draft':
            raise ValueError('Migration policy must remain draft/manual-review')
        post = {'id': identity('post', entry['source']), 'category': entry['category_suggestion'],
                'status': 'draft', 'slug': entry['id'], 'title': entry['title'], 'body': body,
                'cover_media_id': None, 'published_at': None, 'featured': False}
        assets = []
        for asset in entry['assets']:
            data = safe_path(asset['path']).read_bytes()
            sha = digest(data)
            if sha != asset['sha256'] or not data.startswith(b'\x89PNG\r\n\x1a\n'):
                raise ValueError('Asset changed or invalid PNG')
            if not 0 < len(data) <= 10485760:
                raise ValueError('Asset exceeds schema size limit')
            width, height = struct.unpack('>II', data[16:24])
            if not width or not height:
                raise ValueError('Invalid PNG dimensions')
            assets.append({'id': identity('media', sha), 'storage_path': f'imports/{sha}.png',
                           'filename': Path(asset['path']).name, 'mime_type': 'image/png',
                           'size': len(data), 'alt': asset['alt'] or '', 'caption': asset['caption'] or '',
                           '_source': asset['path'], '_sha256': sha})
        plans.append({'source': entry['source'], 'review_status': 'manual-review', 'post': post, 'assets': assets})
    if len({p['post']['id'] for p in plans}) != len(plans):
        raise ValueError('Duplicate source identities')
    return plans


class Api:
    def __init__(self, url, key):
        parsed = urllib.parse.urlparse(url)
        if parsed.scheme != 'https' and not (parsed.scheme == 'http' and parsed.hostname in ('localhost', '127.0.0.1')):
            raise ValueError('HTTPS required except local Supabase')
        if parsed.username or parsed.password or parsed.query or parsed.fragment or parsed.path not in ('', '/'):
            raise ValueError('Expected Supabase project origin')
        self.url, self.key = url.rstrip('/'), key

    def request(self, method, path, payload=None, binary=False, headers=None, raw_response=False):
        data = payload if binary else (json.dumps(payload, ensure_ascii=False).encode() if payload is not None else None)
        auth = {'apikey': self.key, 'Authorization': f'Bearer {self.key}', 'Content-Type': 'application/json'}
        auth.update(headers or {})
        # Never follow redirects carrying privileged credentials.
        class NoRedirect(urllib.request.HTTPRedirectHandler):
            def redirect_request(self, req, fp, code, msg, hdrs, newurl):
                return None
        req = urllib.request.Request(self.url + path, data=data, headers=auth, method=method)
        try:
            with urllib.request.build_opener(NoRedirect).open(req, timeout=60) as response:
                raw = response.read()
                return raw if raw_response else (json.loads(raw) if raw else None)
        except urllib.error.HTTPError as error:
            # Do not print request headers, credentials or arbitrary response bodies.
            raise RuntimeError(f'Supabase {method} failed: HTTP {error.code}') from None
        except urllib.error.URLError:
            raise RuntimeError('Supabase network request failed') from None

    def rows(self, table, column, value):
        query = urllib.parse.urlencode({column: f'eq.{value}', 'select': '*'})
        return self.request('GET', f'/rest/v1/{table}?{query}')

    def insert(self, table, row):
        # DB unique constraints protect concurrent reruns; conflicts never update a row.
        self.request('POST', f'/rest/v1/{table}', row, headers={'Prefer': 'return=minimal'})


def apply_plan(api, plan, upload_media=False):
    post = plan['post']
    existing = api.rows('posts', 'id', post['id'])
    if existing:
        outcome = 'skipped-existing; not modified'
    else:
        if api.rows('posts', 'slug', post['slug']):
            raise ValueError(f'Slug collision: {post["slug"]}; review manually')
        api.insert('posts', post)
        outcome = 'inserted-draft/manual-review'
    media_outcomes = []
    if upload_media:
        for asset in plan['assets']:
            existing = api.rows('media', 'storage_path', asset['storage_path'])
            if existing:
                media_outcomes.append({'id': existing[0]['id'], 'outcome': 'skipped-existing'})
                continue
            object_path = f'/storage/v1/object/{BUCKET}/{asset["storage_path"]}'
            # Read existing object to recover an interrupted upload without replacing it.
            try:
                api.request('POST', object_path, safe_path(asset['_source']).read_bytes(), binary=True,
                            headers={'Content-Type': 'image/png', 'x-upsert': 'false'})
            except RuntimeError as error:
                if str(error) not in ('Supabase POST failed: HTTP 400', 'Supabase POST failed: HTTP 409'):
                    raise
                stored = api.request('GET', object_path, raw_response=True)
                if digest(stored) != asset['_sha256']:
                    raise ValueError('Existing storage object differs; nothing overwritten')
            api.insert('media', {k:v for k,v in asset.items() if not k.startswith('_')})
            media_outcomes.append({'id': asset['id'], 'outcome': 'uploaded-original; unassigned'})
    return {'source': plan['source'], 'post_id': post['id'], 'outcome': outcome,
            'review_status': 'manual-review', 'media': media_outcomes}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--apply', action='store_true')
    parser.add_argument('--upload-media', action='store_true', help='Upload full original PNGs privately, without selecting covers')
    args = parser.parse_args()
    manifest = json.loads((ROOT / 'content-migration/manifest.json').read_text())
    plans = plan_import(manifest)
    if not args.apply:
        print(json.dumps({'mode': 'dry-run', 'posts': [{k:v for k,v in p['post'].items() if k != 'body'} for p in plans],
                          'media_candidates': sum(len(p['assets']) for p in plans), 'upload_media': args.upload_media}, indent=2))
        return
    url, key = os.environ.get('SUPABASE_URL'), os.environ.get('SUPABASE_SERVICE_ROLE_KEY')
    if not url or not key:
        raise ValueError('Set server-only SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY; never NEXT_PUBLIC service secrets')
    api = Api(url, key)
    log = ROOT / 'content-migration/import-log.jsonl'
    for plan in plans:
        receipt = apply_plan(api, plan, args.upload_media)
        with log.open('a') as stream:
            stream.write(json.dumps(receipt) + '\n')
        print(f'{plan["post"]["slug"]}: {receipt["outcome"]}')


if __name__ == '__main__':
    try:
        main()
    except (ValueError, RuntimeError, AssertionError) as error:
        print(f'Import stopped: {error}', file=sys.stderr)
        sys.exit(1)
