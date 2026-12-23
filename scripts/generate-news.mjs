import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { readSiteSettings, absoluteSiteAsset } from "./site-settings.mjs";

const dataPath = path.resolve("data/site/json/news.json");
const outputRoot = path.resolve("news");

const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
})[char]);

function safeSlug(value) {
    return typeof value === "string" &&
        /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value);
}

async function main() {
    const settings = await readSiteSettings();
    const favicon = absoluteSiteAsset(settings.favicon, settings.siteUrl);
    const defaultImage = absoluteSiteAsset(settings.socialImage, settings.siteUrl);
    const urls = [{ url: settings.siteUrl }];
    let data;
    try {
        data = JSON.parse(await readFile(dataPath, "utf8"));
    } catch (error) {
        if (error.code === "ENOENT") {
            throw new Error("Missing data/site/json/news.json. Check the storage repository.");
        }
        throw error;
    }

    const items = Array.isArray(data.items) ? data.items : [];
    const seen = new Set();
    let generated = 0;

    for (const item of items) {
        if (!item || !safeSlug(item.slug) || seen.has(item.slug)) {
            console.warn("Skipping news item with invalid or duplicate slug.");
            continue;
        }
        if (typeof item.title !== "string" || !item.title.trim()) {
            console.warn(`Skipping news item ${item.slug}: title is required.`);
            continue;
        }

        seen.add(item.slug);
        const title = item.title.trim();
        const summary = typeof item.summary === "string" ? item.summary.trim() : "";
        const date = typeof item.date === "string" &&
            /^\d{4}-\d{2}-\d{2}$/.test(item.date) &&
            !Number.isNaN(Date.parse(item.date)) ? item.date : "";
        const paragraphs = Array.isArray(item.body)
            ? item.body.filter(value => typeof value === "string" && value.trim())
            : [];
        const image = absoluteSiteAsset(item.image, settings.siteUrl) || defaultImage;
        const type = item.type === "announcement" ? "Announcement" : "News";
        const email = typeof item.contactEmail === "string" && /^[a-zA-Z0-9._+-]+@cipherban\.com$/i.test(item.contactEmail) ? item.contactEmail : "";
        const contactMarkup = email ? '<p class="contact"><a href="mailto:' + escapeHTML(email) + '">' + escapeHTML(email) + '</a></p>' : "";
        const permalink = new URL("news/" + item.slug + "/", settings.siteUrl).href;
        urls.push({ url: permalink });
        const pageTitle = escapeHTML(title);
        const pageSummary = escapeHTML(summary || title);
        const body = paragraphs.map(value => `<p>${escapeHTML(value)}</p>`).join("\n");
        const dateMarkup = date
            ? `<time datetime="${escapeHTML(date)}">${escapeHTML(date)}</time>`
            : "";
        const imageMeta = image
            ? `<meta property="og:image" content="${escapeHTML(image)}">\n    <meta name="twitter:card" content="summary_large_image">\n    <meta name="twitter:image" content="${escapeHTML(image)}">`
            : `<meta name="twitter:card" content="summary">`;

        const html = `<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    ${favicon ? `<link rel="icon" href="${escapeHTML(favicon)}">` : ""}
    <title>${pageTitle} | CipherBan</title>
    <meta name="description" content="${pageSummary}">
    <link rel="canonical" href="${escapeHTML(permalink)}">
    <meta property="og:url" content="${escapeHTML(permalink)}">
    <meta property="og:type" content="article">
    <meta property="og:site_name" content="CipherBan">
    <meta property="og:title" content="${pageTitle}">
    <meta property="og:description" content="${pageSummary}">
    ${imageMeta}
    <meta name="twitter:title" content="${pageTitle}">
    <meta name="twitter:description" content="${pageSummary}">
    <link rel="stylesheet" href="../../news-article.css?v=20261223-1">
    <script>
        // Social crawlers and non-JavaScript visitors retain the static article.
        // A browser loads the single shared site shell and article template.
        const target = new URL("../../", window.location.href);
        target.searchParams.set("page", "pages/news-item.html?slug=${item.slug}");
        window.location.replace(target.href);
    </script>
</head>
<body class="news-standalone">
    <main class="news-article" id="news-article">
        <p class="eyebrow">CIPHERBAN · ${type}</p>
        ${dateMarkup}
        <h1>${pageTitle}</h1>
        ${summary ? `<p class="summary">${pageSummary}</p>` : ""}
        <div class="body">${body}${contactMarkup}</div>
        <a class="back" href="../../?page=pages/news.html">All news</a>
    </main>
</body>
</html>
`;

        const directory = path.join(outputRoot, item.slug);
        await mkdir(directory, { recursive: true });
        await writeFile(path.join(directory, "index.html"), html);
        generated++;
    }

    const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n' +
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        urls.map(({ url }) => '  <url><loc>' + escapeHTML(url) + '</loc></url>').join("\n") +
        '\n</urlset>\n';
    await writeFile("sitemap.xml", sitemap);
    await writeFile("robots.txt", "User-agent: *\nAllow: /\nSitemap: " + new URL("sitemap.xml", settings.siteUrl).href + "\n");
    console.log(`Generated ${generated} static news article(s), sitemap.xml and robots.txt.`);
}

main().catch(error => {
    console.error("Failed to generate news articles:", error);
    process.exit(1);
});
