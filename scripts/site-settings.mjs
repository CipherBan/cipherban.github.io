import { readFile } from "node:fs/promises";

const defaultSiteUrl = "https://cipherban.github.io/";

export async function readSiteSettings() {
    let settings = {};
    try {
        settings = JSON.parse(await readFile("data/site/json/site.json", "utf8"));
    } catch (error) {
        if (error.code !== "ENOENT") throw error;
        console.warn("site.json not found. Using default settings.");
    }
    const url = new URL(settings.siteUrl || defaultSiteUrl);
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash) {
        throw new Error("siteUrl must be an HTTPS base URL with no query or fragment.");
    }
    if (!url.pathname.endsWith("/")) url.pathname += "/";
    return { ...settings, siteUrl: url.href };
}

export function absoluteSiteAsset(value, siteUrl) {
    if (typeof value !== "string" || !value.trim()) return "";
    try {
        const url = new URL(value.trim(), siteUrl);
        return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
    } catch {
        return "";
    }
}
