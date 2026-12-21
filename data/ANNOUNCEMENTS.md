# Publishing Cipherban announcements

Add entries to `data/announcements.json`. Each entry generates a standalone, shareable page at:

`/announcements/<slug>/`

Example:

```json
{
  "items": [
    {
      "slug": "project-collaboration-invitation",
      "title": "Invitation to collaborate on a Cipherban project",
      "date": "2026-12-21",
      "summary": "A short introduction that appears in the announcement list and social link previews.",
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

- `slug` — required, unique, lowercase letters/numbers separated by hyphens. Keep it stable because it becomes the permanent URL.
- `title` — required announcement title.
- `date` — optional date in `YYYY-MM-DD` format.
- `summary` — optional short description used in listings and social previews.
- `body` — optional array of plain-text paragraphs. Do not put HTML or scripts here.
- `image` — optional HTTPS image URL for social previews.

The GitHub Actions deployment generates static HTML pages with Open Graph metadata. Share the generated announcement URL on LinkedIn; the original content remains on the Cipherban website.

After editing the JSON file, wait for the Pages deployment to complete before sharing the new URL.
