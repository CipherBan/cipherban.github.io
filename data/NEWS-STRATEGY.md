# CipherBan News — editorial strategy

## Purpose

The News section is the official, concise record of meaningful CipherBan project developments. It is not a personal blog, a general archive of every small task, or a place to publish promotional filler.

The website is the canonical source. Social channels such as LinkedIn should point readers back to the relevant News article.

## What belongs in News

Publish an item when it communicates a real update that a visitor, collaborator, researcher or community member would reasonably want to know.

Recommended editorial categories:

1. **Project updates** — meaningful changes to CipherBan's direction, platform, features, status or roadmap.
2. **Development** — significant technical milestones, releases, prototypes and documented progress.
3. **Design** — important identity, interface or visual-system decisions.
4. **Events** — confirmed appearances, launches, demonstrations, talks or community activities.
5. **Opportunities** — genuine invitations to collaborate, contribute, test or participate.
6. **Notices** — important availability, policy, maintenance or service information.

Do not create an article merely to announce routine archive maintenance, tiny wording changes, speculative plans or an unconfirmed event.

## Publishing standard

Each post should answer:

- What happened or is being announced?
- Why does it matter?
- Who is affected or invited?
- What is confirmed, and what is still planned?
- What should a reader do next, if anything?

Use factual language. Distinguish completed work from proposals and future intentions. Never imply that a feature, partnership, event, security property or launch is live unless it has been verified.

## Recommended article structure

- A specific, descriptive title.
- Publication date.
- A one- or two-sentence summary for the News list and social previews.
- Two to five short paragraphs explaining the update.
- One relevant image when it adds context; use an authentic project image rather than decorative stock imagery.
- One clear link or call to action when a reader needs to take a next step.

Keep routine updates short. Longer technical milestones may link to supporting documentation in the archive.

## Tone and identity

- Write in CipherBan's institutional voice, not as a personal diary.
- Use "CipherBan" or "the project" as the subject where appropriate.
- Keep titles clear, restrained and informative.
- Avoid exaggerated claims, vague teasers, excessive emojis and marketing clichés.
- Keep founder biography and personal updates on the About page or personal channels unless they directly affect the project.

## Cadence

Publish when there is meaningful, verified news; do not force a weekly schedule. A quiet News page is better than a stream of low-value posts.

A short quarterly progress summary can be useful if there are several meaningful developments to consolidate.

## LinkedIn distribution

1. Publish the complete article on the CipherBan website first.
2. Check the public article URL and social preview.
3. Write a shorter LinkedIn introduction explaining why the update matters.
4. Link to the original CipherBan article.
5. Use a relevant project image, not the founder portrait by default.
6. Correct or update the website article if facts change; keep social posts pointing to the canonical page.

## Data format

News and announcements live in `CipherBan/storage/data/site/json/news.json` under `items`. The existing field `slug` is a unique, lowercase, hyphen-separated permanent identifier; `title`, `date`, `summary`, `body` and optional HTTPS `image` are supported.

Set `type` to `news` for project developments or `announcement` for invitations and notices. Both appear in the same News section. An optional `contactEmail` can provide a clickable project email address.

A `category` field may be used with one of: `Project update`, `Development`, `Design`, `Event`, `Opportunity`, or `Notice`. Keep the category factual and consistent.

## Editorial checklist

Before publishing, confirm:

- [ ] The update is meaningful and relevant to CipherBan.
- [ ] All factual claims and dates have been checked.
- [ ] Completed work is clearly distinguished from planned work.
- [ ] The title and summary make sense without extra context.
- [ ] The article has a stable slug and a working URL.
- [ ] The image is relevant, authorized and suitable for public sharing.
- [ ] The LinkedIn preview and link have been checked.
