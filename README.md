# CipherBan Info

Public archive documenting the history, design and development of CipherBan.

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
`data/archive/folder/item-N.json` and preserved media/source files under
`data/archive/folder/media/`. It does not need separate presentation HTML files.

Each archive JSON record has standard metadata (`title`, `description`,
`date`, `tags`, `keywords`, `featured`, `thumbnail`) and an optional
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
