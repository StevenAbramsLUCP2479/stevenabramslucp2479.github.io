# Steven Abrams — Academic Pages

This repository hosts my personal academic website, built with the
[Academic Pages](https://github.com/academicpages/academicpages.github.io)
template and deployed with GitHub Pages.

## Website

https://stevenabramslucp2479.github.io

## Local development

1. Install Ruby and Bundler (see the Academic Pages README).
2. Run `bundle install`.
3. Run `bundle exec jekyll serve -l -H localhost` and open http://localhost:4000.

## Deployment

### Preview publication statistics locally

From the repository folder, run:

```sh
bundle exec jekyll serve --host 127.0.0.1 --port 4000 --strict_front_matter
```

Open http://127.0.0.1:4000/publications/ to review the statistics and annual chart.
Hover over a coloured bar segment to see its year, category and count; keyboard
users can focus the labelled segment links. The chart stacks journal publications, preprint records,
dissertations, book chapters, conference papers and additional publications by year. Selecting a journal
segment opens the filtered journal list; **Clear filters** restores the full list.
Corrections are listed at the bottom of the journal-publications subpage.
Stop the server with Ctrl+C. This only serves a local preview; it does not push
or publish anything. If dependencies are missing, first run `bundle install`.

The figures are computed from the publication collection on each Jekyll build.
Journal records with `is_correction: true` remain accessible at their existing
URLs but are excluded from the journal list, chart, totals and homepage highlights.
They are listed separately at the bottom of the journal-publications subpage. Mark future correction
notices with this same boolean field; the ORCID importer preserves it.
Years follow each record's `date` field, including year-only dates. Do not change
publication years solely to make them match an online-first or issue-year convention
without checking the bibliographic source. The displayed listing date is the build date, not a fresh ORCID check.
Preprint records are counted in their original year even when a journal version
is also listed; the stack describes records rather than unique research studies.
Professional and outreach articles use `category: additional`. Technical reports
use `category: reports` and appear below them on the Additional Publications page;
reports and collective resource links are not included in the chart or article totals.
Accepted papers use `category: accepted` and `acceptance_year`, without a publication
date. They appear in a separate section of the journal page and are excluded from
published-article statistics and homepage highlights. A preprint can link to one
through `accepted_version`; use `published_version` only when publication is confirmed.
On publication, update the accepted record's category, date, DOI and citation,
retain its permalink, and change the corresponding preprint link to `published_version`.
Gozzi's preprint remains counted in its original 2025 posting year, despite its
2026 revision and acceptance. Tadesse's needs-assessment paper uses its version-of-record
date (28 January 2026) and citation year (2026), retaining 26 December 2025 as
`online_first_date`.
Dissertation chart data is maintained in `_data/publication_dissertations.yml`;
category labels, colors and destinations are in `_data/publication_chart_categories.yml`.

After reviewing, inspect the changes, commit the intended files and push to main:

```sh
git status --short
git diff
# Stage only the files you have reviewed (including new files).
git add <reviewed-file-paths>
git commit -m "Add publication statistics and separate correction notices"
git push origin main
```

Run these publishing commands from `main`; check with `git branch --show-current`.
Replace `<reviewed-file-paths>` with the actual paths, not the literal placeholder.
If the push is rejected because GitHub has newer commits, reconcile those changes
and review again before pushing; do not force-push.

GitHub Pages builds the site automatically from the `main` branch (root folder).
The build is also checked on every push by the `.github/workflows/jekyll-build.yml`
workflow.

## Structure

- `_pages/` — top-level pages (Home, About, Projects, Publications, CV)
- `_publications/` — one Markdown file per publication, generated from the
  [ORCID profile](https://orcid.org/0000-0001-7353-9304)
- `_posts/`, `_talks/`, `_teaching/`, `_portfolio/` — optional collections (currently empty)
- `files/` — PDFs and other downloadable assets
- `images/` — images, including the profile photo
- `_config.yml` — site-wide configuration

## Publication maintenance

The **Update publications from ORCID** workflow checks public works on
[my ORCID profile](https://orcid.org/0000-0001-7353-9304) every Monday at
05:17 UTC (06:17 in Belgian winter time / 07:17 in summer). It validates the
updated site and opens or refreshes one pull request on
`automation/orcid-publications`. Review and merge that PR to publish the changes.
It does not merge or publish automatically. No PR is opened when nothing changes.

### Enable and run

1. Merge the maintenance implementation into `main`; scheduled workflows run
   from the default branch.
2. In **Settings → Actions → General → Workflow permissions**, enable
   **Allow GitHub Actions to create and approve pull requests**. The workflow
   requests the required contents and pull-request write permissions itself.
3. Under **Actions → Update publications from ORCID → Run workflow**, run the
   first check immediately. No ORCID secret is needed for the public endpoint
   used here. If the endpoint later rejects public requests, the workflow fails
   visibly without changing publication files.
4. Review later update PRs. If GitHub requests approval for their CI workflows,
   approve the workflow run. The maintenance workflow also builds the proposed
   site before opening the PR.

The Actions run summary contains the import report. A report and patch are also
saved as a 30-day artifact, including when PR creation fails because of repository
permissions. Failed runs appear in Actions; enable GitHub Actions notifications
in your GitHub notification settings if you want failure emails. GitHub may
disable scheduled workflows after 60 days without activity in a public repository;
re-enable the workflow from Actions if this happens. Scheduled runs may be delayed.

### What is maintained

- New journal articles, preprints, book chapters and conference papers are imported
  into `_publications/`. Their category pages read these records automatically;
  new journal articles are also eligible for the homepage research highlights.
- Matching uses the ORCID work ID, self DOI, then normalized title. Preprints and
  published articles remain separate. An unambiguous identical-title journal
  article gets linked from its preprint. Different-title versions need a manual link.
- Existing curated records keep their text, categories, topics, links and URLs.
  For newly imported records, later ORCID metadata changes update only fields that
  still match the previous import. Edited fields, custom content and URLs survive.
  Removing/hiding a work on ORCID never deletes a website record.
- Dates with only a year use January 1 for Jekyll sorting and record
  `date_precision: year`; this does not assert an exact publication day. The lists
  show the year. Missing years and unsupported types are reported for manual review.
  Thesis supervision and jury roles remain manually curated.
- Google Scholar is linked for readers but is not scraped. A work listed only on
  Scholar must be added to public ORCID works, or manually added to `_publications/`.
  This keeps the website current with ORCID, not with Scholar independently.

To correct a legacy citation, edit its `_publications/*.md` file. To omit an ORCID
work from future imports, put its numeric put-code (as a string) in
`scripts/publication_sync_config.json` under `ignored_put_codes`; separately remove
the local record if desired. Closing an update PR alone does not ignore the work.
Avoid manual edits on the automation branch: make corrections on `main` or in the
ORCID profile, since the next run regenerates that branch from `main`.

For a local check (Python 3.12):

```sh
python -m pip install -r scripts/requirements.txt
python -m unittest discover -s tests -v
python scripts/sync_publications.py
git diff -- _publications
bundle exec jekyll build --strict_front_matter
```

`--fixture path/to/works.json` accepts an offline array of ORCID v3 work details
for reproducible checks. Network requests finish and all records are validated
before any publication files are written; failed/incomplete API responses abort.
