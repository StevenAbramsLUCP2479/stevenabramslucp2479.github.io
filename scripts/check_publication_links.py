#!/usr/bin/env python3
"""Validate built publication links and export external URLs for manual/network review."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote
import json
import sys

HOST = 'stevenabramslucp2479.github.io'

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.ids = set()
        self.sections = []
        self.cards = []
        self.divs = []
        self.notice_for = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'data-publication-notice-for' in attrs:
            self.notice_for = attrs['data-publication-notice-for']
        if 'id' in attrs:
            self.ids.add(attrs['id'])
        if tag == 'div':
            self.divs.append('archive' in attrs.get('class', '').split())
        if tag == 'section':
            self.sections.append('page__content' in attrs.get('class', '').split())
        if tag == 'article':
            self.cards.append('publication-card' in attrs.get('class', '').split())
        if tag == 'a' and attrs.get('href'):
            self.links.append((attrs['href'], any(self.sections) or any(self.cards) or any(self.divs)))

    def handle_endtag(self, tag):
        if tag == 'div' and self.divs:
            self.divs.pop()
        if tag == 'section' and self.sections:
            self.sections.pop()
        if tag == 'article' and self.cards:
            self.cards.pop()


def check(root):
    cache = {}
    def parsed(path):
        if path not in cache:
            parser = Links()
            parser.feed(path.read_text())
            cache[path] = parser
        return cache[path]
    external = {}
    failures = []
    total = 0
    pages = sorted(list((root / 'publication').rglob('index.html')) + list((root / 'publications').rglob('index.html')))
    for page in pages:
        base = 'https://' + HOST + '/' + str(page.relative_to(root)).removesuffix('index.html')
        for href, relevant in parsed(page).links:
            url = urlsplit(urljoin(base, href))
            if url.scheme not in ('http', 'https'):
                continue
            if url.hostname != HOST:
                if relevant:
                    external.setdefault(url.geturl(), set()).add(str(page.relative_to(root)))
                continue
            total += 1
            destination = root / unquote(url.path).lstrip('/')
            if url.path.endswith('/'):
                destination /= 'index.html'
            if not destination.is_file():
                failures.append(f'{page}: missing {href}')
            elif url.fragment and destination.suffix == '.html' and unquote(url.fragment) not in parsed(destination).ids:
                failures.append(f'{page}: missing anchor {href}')
    notice_count = 0
    parent_pages = set()
    for page in pages:
        relation = parsed(page).notice_for
        if relation:
            notice_count += 1
            parent = root / relation.lstrip('/') / 'index.html'
            assert parent.is_file(), f'Missing original publication for {page}'
            parent_pages.add(parent)
            notice_path = '/' + str(page.relative_to(root)).removesuffix('index.html')
            parent_links = [urlsplit(urljoin('https://' + HOST, href)).path for href, _ in parsed(parent).links]
            assert notice_path in parent_links, f'Notice not linked from original: {page}'
            assert 'corrections' in parsed(parent).ids, f'Missing notices section on {parent}'
    for page in pages:
        if 'corrections' in parsed(page).ids:
            assert page in parent_pages, f'Notice section on an unrelated publication or index: {page}'
    print(f'Checked {notice_count} publication notices: linked only from their original publication pages.')
    assert not failures, '\n'.join(failures)
    output = Path('local/publication-link-audit')
    output.mkdir(parents=True, exist_ok=True)
    (output / 'external-urls.json').write_text(json.dumps({url: sorted(sources) for url, sources in sorted(external.items())}, indent=2))
    print(f'Checked {len(pages)} publication/index pages and {total} internal links: no broken destinations or anchors. Exported {len(external)} unique external URLs.')

if __name__ == '__main__':
    check(Path(sys.argv[1] if len(sys.argv) > 1 else '_site'))
