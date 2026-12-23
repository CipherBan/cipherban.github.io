# CipherBan Info

Official information, news and historical development records for CipherBan.

The site presents selected historical materials, original design records, source samples and project documentation. Archive content is supplied by the companion [cipherban/storage](https://github.com/cipherban/storage)

## Repositories

- **Website:** [https://cipherban.github.io/](https://cipherban.github.io/)
- **Archive data and media:** [cipherban/storage](https://github.com/cipherban/storage)

## Live site

[CipherBan Info](https://cipherban.github.io/)

This repository contains the website application. Historical archive materials are maintained separately so the public presentation and preserved source files can be managed independently.


## Archive record architecture

The website owns the shared archive presentation template: `pages/archive-item.html`.
The `CipherBan/storage` repository contains archive JSON records under
`data/archive/json/item-N.json` and preserved media/source files under
`data/archive/media/`. It does not need separate presentation HTML files.

Each archive JSON record has standard metadata (`title`, `description`,
`date` (YYYY-MM-DD) or `year` (when only the year is known), `tags`, `keywords`, `featured`, `thumbnail`) and an optional
`blocks` array for its content. Block types supported by the template are:
`heading`, `paragraph`, `image`, `download`, `link`, `source` (read-only,
never executed), and a restricted `embed` for the current Key Tools integration.

The deploy workflow checks out the storage repository, copies its `data/`
files into the published website, and generates archive navigation and search
indexes directly from record JSON. New archive items only require JSON and
optional media; **no item-specific HTML** or website script changes are needed.
Existing bookmarks to `?page=archive/folder/item-N.html` are rewritten in
the router to the shared archive template.

To publish changes made only in `CipherBan/storage`, run the website's
**Build and deploy CipherBan Info** workflow manually, or introduce a
cross-repository dispatch action later.

## Site identity and publishing domain

The storage repository's `data/site/json/site.json` defines the public `siteUrl`, favicon and social preview image. Build scripts resolve relative assets and generate canonical URLs, article sharing metadata, `sitemap.xml` and `robots.txt` using this configuration. Change `siteUrl` only after the new HTTPS domain is configured and serving the site. The sitemap lists the homepage and standalone news permalinks; archive records remain part of the shared site shell.
