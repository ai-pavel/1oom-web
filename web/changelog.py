#!/usr/bin/env python3
"""Put the released versions from CHANGELOG.md into the site page.

usage: changelog.py CHANGELOG.md PAGE.html > OUT.html

Replaces the <!-- changelog --> line in PAGE.html with one <details> per
released version, the newest open; the [Unreleased] section is left out.
Understands the subset of Markdown that CHANGELOG.md uses: "## [version] - date" and
"### Kind" headings, "- " list items with indented continuation lines,
paragraphs, `code` and [text](url) links.
"""

import html
import re
import sys

REPO = 'https://github.com/ai-pavel/1oom-web'
MARKER = '<!-- changelog -->'


def inline(text):
    out, pos = [], 0
    for m in re.finditer(r'`([^`]+)`|\[([^\]]+)\]\(([^)]+)\)', text):
        out.append(html.escape(text[pos:m.start()], quote=False))
        if m.group(1) is not None:
            out.append('<code>%s</code>' % html.escape(m.group(1), quote=False))
        else:
            url = m.group(3)
            if not re.match(r'[a-z]+:', url):
                url = '%s/blob/master/%s' % (REPO, url)
            out.append('<a href="%s">%s</a>' % (html.escape(url), html.escape(m.group(2), quote=False)))
        pos = m.end()
    out.append(html.escape(text[pos:], quote=False))
    return ''.join(out)


def parse(md):
    """[(version, date, [blocks])], a block being ('h', text), ('p', text) or ('ul', [items])."""
    releases, cur, block = [], None, None
    for line in md.splitlines():
        m = re.match(r'## \[([^\]]+)\](?: - (\S+))?\s*$', line)
        if m:
            cur = (m.group(1), m.group(2), [])
            releases.append(cur)
            block = None
            continue
        if cur is None or re.match(r'\[[^\]]+\]: ', line):
            continue
        blocks = cur[2]
        if line.startswith('### '):
            blocks.append(('h', line[4:].strip()))
            block = None
        elif line.startswith('- '):
            if not (block and block[0] == 'ul'):
                block = ('ul', [])
                blocks.append(block)
            block[1].append(line[2:].strip())
        elif line.startswith('  ') and block and line.strip():
            if block[0] == 'ul':
                block[1][-1] += ' ' + line.strip()
            else:
                blocks[-1] = block = ('p', block[1] + ' ' + line.strip())
        elif line.strip():
            if block and block[0] == 'p':
                blocks[-1] = block = ('p', block[1] + ' ' + line.strip())
            else:
                block = ('p', line.strip())
                blocks.append(block)
        else:
            block = None
    return [r for r in releases if r[0].lower() != 'unreleased']


def render(releases):
    """One <details> per version, newest first; only the newest starts open."""
    out = []
    for n, (version, date, blocks) in enumerate(releases):
        title = '%s: version %s' % (html.escape(date), html.escape(version)) if date else 'Version %s' % html.escape(version)
        out.append('<details class="version"%s><summary><h3>%s</h3></summary>' % (' open' if n == 0 else '', title))
        out.append('<p class="version-link"><a href="%s/tree/%s">Source at %s</a></p>'
                   % (REPO, html.escape(version), html.escape(version)))
        for kind, body in blocks:
            if kind == 'h':
                out.append('<h4>%s</h4>' % inline(body))
            elif kind == 'p':
                out.append('<p>%s</p>' % inline(body))
            else:
                out.append('<ul>%s</ul>' % ''.join('<li>%s</li>' % inline(i) for i in body))
        out.append('</details>')
    return '\n'.join(out)


def main():
    md = open(sys.argv[1], encoding='utf-8').read()
    page = open(sys.argv[2], encoding='utf-8').read()
    if page.count(MARKER) != 1:
        sys.exit('%s: expected one %s line' % (sys.argv[2], MARKER))
    releases = parse(md)
    if not releases:
        sys.exit('%s: no released versions' % sys.argv[1])
    sys.stdout.write(page.replace(MARKER, render(releases)))


if __name__ == '__main__':
    main()
