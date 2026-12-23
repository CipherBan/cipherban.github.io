import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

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

function safeImage(value) {
    if (typeof value !== "string") return "";
    try {
        const url = new URL(value);
        return url.protocol === "https:" ? url.href : "";
    } catch {
        return "";
    }
}

async function main() {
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
        const image = safeImage(item.image);
        const type = item.type === "announcement" ? "Announcement" : "News";
        const email = typeof item.contactEmail === "string" && /^[a-zA-Z0-9._+-]+@cipherban\.com$/i.test(item.contactEmail) ? item.contactEmail : "";
        const contactMarkup = email ? '<p class="contact"><a href="mailto:' + escapeHTML(email) + '">' + escapeHTML(email) + '</a></p>' : "";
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
    <link rel="icon" href="../../data/site/media/favicon.svg">
    <title>${pageTitle} | CipherBan</title>
    <meta name="description" content="${pageSummary}">
    <meta property="og:type" content="article">
    <meta property="og:site_name" content="CipherBan">
    <meta property="og:title" content="${pageTitle}">
    <meta property="og:description" content="${pageSummary}">
    ${imageMeta}
    <meta name="twitter:title" content="${pageTitle}">
    <meta name="twitter:description" content="${pageSummary}">
    <style>
        * { box-sizing: border-box; }
        body { margin: 0; padding: 48px 20px; color: #202124; background: #f5f6f7; font: 16px/1.75 system-ui, sans-serif; }
        main { max-width: 760px; margin: 0 auto; padding: clamp(22px, 5vw, 48px); background: #fff; border: 1px solid #e1e4e8; border-radius: 12px; }
        .eyebrow { color: #666; font-size: 12px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; }
        time { color: #666; font-size: 13px; }
        h1 { margin: 12px 0; font-size: clamp(30px, 5vw, 44px); line-height: 1.15; overflow-wrap: anywhere; }
        .summary { color: #555; font-size: 18px; }
        .body { margin-top: 30px; }
        .contact a, .back { color: inherit; text-underline-offset: 3px; overflow-wrap: anywhere; }
        .back { display: inline-block; margin-top: 34px; }
        @media (prefers-color-scheme: dark) {
            body { color: #e7e9ed; background: #171a1f; }
            main { background: #20252c; border-color: #424954; }
            .eyebrow, time, .summary { color: #c0c5cd; }
        }
    </style>
</head>
<body>
    <main>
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

    console.log(`Generated ${generated} static news article(s).`);
}

main().catch(error => {
    console.error("Failed to generate news articles:", error);
    process.exit(1);
});
