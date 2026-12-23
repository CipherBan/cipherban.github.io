import { readdir, mkdir, writeFile, readFile } from "node:fs/promises";
import path from "node:path";

// Archive records and media are stored in CipherBan/storage/data/archive.
// No presentation HTML is required in the storage repository.
const metadataRoot = path.resolve("storage-data/archive/json");
const indexOutput = path.resolve("data/archive-index.json");
const searchOutput = path.resolve("data/archive-search.json");
const ignoredFiles = new Set([".DS_Store", "Thumbs.db", "desktop.ini", ".gitkeep", "README.md", "items.json"]);
const searchItems = [];
function encodePath(prefix, relative) {
    return prefix + "/" + relative.split("/").map(encodeURIComponent).join("/");
}
function text(value) { return typeof value === "string" ? value.trim() : ""; }
function stringArray(value) {
    return Array.isArray(value) ? value.filter(item => typeof item === "string") : [];
}
async function scan(directory, relative = "") {
    const entries = await readdir(directory, { withFileTypes: true });
    entries.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }));
    const items = [];
    for (const entry of entries) {
        if (entry.name.startsWith(".") || ignoredFiles.has(entry.name)) continue;
        const itemPath = relative ? relative + "/" + entry.name : entry.name;
        if (entry.isDirectory()) {
            const children = await scan(path.join(directory, entry.name), itemPath);
            if (children.length) items.push({ title: entry.name, type: "folder", children });
            continue;
        }
        if (!entry.isFile()) continue;
        if (entry.name.toLowerCase().endsWith(".json")) {
            const metadataPath = path.join(directory, entry.name);
            let metadata;
            try {
                metadata = JSON.parse(await readFile(metadataPath, "utf8"));
            } catch (error) {
                throw new Error("Invalid archive JSON at " + metadataPath + ": " + error.message);
            }
            const identifier = itemPath.slice(0, -5);
            const filename = entry.name.slice(0, -5);
            const title = text(metadata.title) || filename;
            const route = "pages/archive-item.html?item=" + encodeURIComponent(identifier);
            const date = text(metadata.date);
            const validDate = /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date));
            const recordedYear = String(metadata.year ?? "");
            const year = validDate ? date.slice(0, 4) : /^\d{4}$/.test(recordedYear) ? recordedYear : "";
            const folder = path.posix.dirname(identifier);
            searchItems.push({
                title, date: validDate ? date : "", year, description: text(metadata.description),
                tags: stringArray(metadata.tags), keywords: stringArray(metadata.keywords),
                searchText: text(metadata.searchText), featured: metadata.featured === true,
                thumbnail: text(metadata.thumbnail),
                cardThumbnail: text(metadata.cardThumbnail), thumbnailStyle: text(metadata.thumbnailStyle),
                folder: folder === "." ? "" : folder, filename, file: route
            });
            items.push({ title, type: "page", file: route });
            continue;
        }
        // Original archived source files are data, not presentation HTML.
        items.push({ title: entry.name, type: "file", file: encodePath("data/archive", itemPath) });
    }
    return items;
}
async function main() {
    const navigation = await scan(metadataRoot);
    await mkdir("data", { recursive: true });
    await writeFile(indexOutput, JSON.stringify({ generatedAt: new Date().toISOString(), navigation }, null, 2) + "\n");
    searchItems.sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true, sensitivity: "base" }));
    await writeFile(searchOutput, JSON.stringify({ generatedAt: new Date().toISOString(), total: searchItems.length, items: searchItems }, null, 2) + "\n");
    console.log("Archive navigation and search indexes generated from JSON: " + searchItems.length + " records.");
}
main().catch(error => { console.error(error); process.exit(1); });
