#!/usr/bin/env python3
"""Lossless Poppler layout archive plus conservative Tiptap drafts. No network."""
import hashlib
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'content-migration'


def digest(data):
    return hashlib.sha256(data).hexdigest()


def pages_from_text(text):
    # Poppler terminates EVERY page with FF, including genuinely blank pages.
    assert text.endswith('\f'), 'Unexpected Poppler page delimiter'
    return text[:-1].split('\f')


def to_document(pages):
    # Standard codeBlock preserves spaces/newlines and avoids inventing cue semantics.
    # One node per physical page, including blank pages; sidecar holds page identities.
    return {'type': 'doc', 'content': [
        {'type': 'codeBlock', 'attrs': {'language': None},
         **({'content': [{'type': 'text', 'text': page}]} if page else {})}
        for page in pages]}


def document_pages(doc):
    assert doc['type'] == 'doc'
    result = []
    for node in doc['content']:
        assert node['type'] == 'codeBlock'
        result.append(''.join(n['text'] for n in node.get('content', [])))
    return result


def main():
    manifest_path = OUT / 'manifest.json'
    manifest = json.loads(manifest_path.read_text())
    actual = {str(p.relative_to(ROOT)) for p in (ROOT / 'work').rglob('*.pdf')}
    assert actual == {e['source'] for e in manifest['entries']}, 'Unmanifested/missing PDF'
    version = subprocess.run(['pdftotext', '-v'], capture_output=True, text=True, check=True)
    manifest['extractor_version'] = (version.stderr or version.stdout).splitlines()[0]
    for entry in manifest['entries']:
        src = ROOT / entry['source']
        raw = subprocess.check_output(['pdftotext', '-layout', '-enc', 'UTF-8', str(src), '-'])
        text = raw.decode('utf-8')
        pages = pages_from_text(text)
        info = subprocess.check_output(['pdfinfo', str(src)], text=True)
        count = int(re.search(r'^Pages:\s+(\d+)', info, re.M)[1])
        assert len(pages) == count
        assert any(p.strip() for p in pages), 'No extractable text; OCR/manual review required'
        target = OUT / 'extracted' / entry['id']
        target.mkdir(parents=True, exist_ok=True)
        (target / 'layout.txt').write_bytes(raw)
        # Bounding boxes preserve column positions independently of line-space approximation.
        subprocess.run(['pdftotext', '-bbox-layout', '-enc', 'UTF-8', str(src), str(target / 'layout.xhtml')], check=True)
        (target / 'pdfinfo.txt').write_text(info)
        doc = to_document(pages)
        assert '\f'.join(document_pages(doc)) + '\f' == text
        (target / 'body.json').write_text(json.dumps(doc, ensure_ascii=False, indent=2) + '\n')
        entry.update(source_sha256=digest(src.read_bytes()), layout_sha256=digest(raw),
                     body_sha256=digest((target / 'body.json').read_bytes()),
                     page_count=count, blank_pages=[i+1 for i,p in enumerate(pages) if not p.strip()],
                     extraction=f'content-migration/extracted/{entry["id"]}',
                     outcome='extracted; draft/manual-review; not imported')
        entry['pages'] = [{'page': i+1, 'sha256': digest(p.encode()), 'characters': len(p)} for i,p in enumerate(pages)]
        for asset in entry['assets']:
            asset['sha256'] = digest((ROOT / asset['path']).read_bytes())
        print(f'{entry["id"]}: {count} pages; blank {entry["blank_pages"]}; exact text round-trip')
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    main()
