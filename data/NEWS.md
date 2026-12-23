# Publishing CipherBan news and announcements

Add entries to `CipherBan/storage/data/site/json/news.json`. Each entry generates a shareable HTML document at:

`/news/<slug>/`

Example:

```json
{
  "items": [
    {
      "slug": "project-collaboration-invitation",
      "type": "announcement",
      "title": "Invitation to collaborate on a Cipherban project",
      "date": "2026-12-21",
      "summary": "A short introduction that appears in the news list and social link previews.",
      "body": [
        "First paragraph of the announcement.",
        "Second paragraph with further details and participation information."
      ],
      "image": "https://example.com/announcement-image.png"
    }
  ]
}
```

## Fields

- `type` — `news` for project updates or `announcement` for public invitations and notices. Both appear in the same News section.
- `contactEmail` — optional CipherBan email address, displayed as a clickable contact link in the article.

- `slug` — required, unique, lowercase letters/numbers separated by hyphens. Keep it stable because it becomes the permanent URL.
- `title` — required announcement title.
- `date` — optional date in `YYYY-MM-DD` format.
- `summary` — optional short description used in listings and social previews.
- `body` — optional array of plain-text paragraphs. Do not put HTML or scripts here.
- `image` — optional HTTPS image URL for social previews.

The deployment generates HTML with article content and Open Graph metadata. A direct browser visit redirects to the shared site shell, which fetches the generated article document and renders only its content through `pages/news-item.html`. No site layout is duplicated in individual articles. Visitors without JavaScript can read the static fallback. The Copy article link button copies the original shareable URL for LinkedIn.

After editing the storage JSON file, run the website's Build and deploy CipherBan Info workflow and wait for it to complete before sharing the new URL.
