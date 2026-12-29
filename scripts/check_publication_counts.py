#!/usr/bin/env python3
"""Check a built site's summary and annual chart against its rendered subpages."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
import re
import sys


class Records(HTMLParser):
    def __init__(self):
        super().__init__()
        self.counts = Counter()
        self.chart = Counter()
        self.in_card = False
        self.urls = []
        self.text = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'data-publication' in attrs or 'data-counted-dissertation' in attrs:
            self.counts[(attrs['data-category'], attrs['data-year'])] += 1
        if tag == 'rect' and 'data-count' in attrs:
            self.chart[(attrs['data-category'], attrs['data-year'])] += int(attrs['data-count'])
        if tag == 'article' and 'data-publication' in attrs:
            self.in_card = True
        if self.in_card and tag == 'a':
            self.urls.append(attrs['href'])
            self.in_card = False

    def handle_data(self, data):
        self.text.append(data)


def check(root):
    summary = (root / 'publications/index.html').read_text()
    graph = Records()
    graph.feed(summary)
    summary_text = "".join(graph.text)
    actual = Counter()
    assert 'id="corrections"' not in summary, "Corrections section on main page"
    assert 'id="accepted-papers"' not in summary, "Accepted section on main page"
    assert not graph.counts, "Publication cards on main page"
    assert len(graph.urls) == len(set(graph.urls)), "Duplicate cards on main page"
    totals = Counter()
    for page in ['articles', 'preprints', 'book-chapters', 'conference-papers', 'additional', 'dissertations']:
        parsed = Records()
        page_html = (root / f'publications/{page}/index.html').read_text()
        parsed.feed(page_html)
        assert 'id="corrections"' not in page_html, f'Corrections section on {page}'
        if page == 'articles':
            if any(category == 'accepted' for category, year in parsed.counts):
                assert 'id="accepted-papers"' in page_html, 'Accepted section missing from journal page'
        else:
            assert 'id="accepted-papers"' not in page_html, f'Accepted section on {page}'
            assert 'id="corrections"' not in page_html, f'Corrections section on {page}'
            assert not any(category == 'accepted' for category, year in parsed.counts), f'Accepted cards on {page}'
        assert len(parsed.urls) == len(set(parsed.urls)), f'Duplicate cards on {page}'
        actual.update(parsed.counts)
    for (category, year), count in actual.items():
        totals[category] += count
    labels = {'manuscripts': 'journal publications', 'preprints': 'preprints',
              'books': 'book chapters', 'conferences': 'conference papers/abstracts',
              'additional': 'additional publications'}
    for category, label in labels.items():
        match = re.search(r'(\d+) ' + re.escape(label), summary_text)
        assert match and int(match[1]) == totals[category], f'Summary mismatch: {category}'
    match = re.search(r'(\d+) dissertations', summary_text)
    assert match and int(match[1]) == totals['dissertations'] + totals['own_dissertation'], 'Dissertation summary mismatch'
    match = re.search(r'giving (?:a total of )?(\d+) published or accepted journal papers', summary_text)
    if totals['accepted']:
        assert match and int(match[1]) == totals['manuscripts'] + totals['accepted'], 'Accepted total mismatch'
    chart_categories = set(labels) | {'dissertations', 'own_dissertation'}
    expected = Counter({k: v for k, v in actual.items() if k[0] in chart_categories})
    assert graph.chart == expected, f'Annual chart mismatch: {graph.chart - expected}; {expected - graph.chart}'
    print('Publication summary, chart and subpage counts agree:', dict(sorted(totals.items())))


if __name__ == '__main__':
    check(Path(sys.argv[1] if len(sys.argv) > 1 else '_site'))
