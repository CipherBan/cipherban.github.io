(function () {
    "use strict";

    const shell = document.getElementById("app-shell");
    const panel = document.getElementById("wiki-panel");
    const content = document.getElementById("wiki-content");
    const toggle = document.getElementById("wiki-toggle");
    const backdrop = document.getElementById("wiki-backdrop");

    if (!shell || !panel || !content || !toggle) return;

    const mobileQuery = window.matchMedia("(max-width: 1200px)");

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);
    }

    function safeUrl(value) {
        if (typeof value !== "string" || !value.trim()) return "";
        try {
            const url = new URL(value, window.location.href);
            return ["http:", "https:"].includes(url.protocol)
                ? url.href
                : "";
        } catch {
            return "";
        }
    }

    async function getJson(path) {
        try {
            const response = await fetch(path, { cache: "no-cache" });
            return response.ok ? await response.json() : {};
        } catch (error) {
            console.warn("Wiki data unavailable:", path, error);
            return {};
        }
    }

    function updateControls() {
        const mobile = mobileQuery.matches;
        const open = mobile
            ? shell.classList.contains("wiki-open")
            : !shell.classList.contains("wiki-collapsed");

        toggle.setAttribute("aria-expanded", String(open));
        panel.setAttribute("aria-hidden", String(!open));
    }

    function openPanel() {
        if (mobileQuery.matches) {
            shell.classList.add("wiki-open");
        } else {
            shell.classList.remove("wiki-collapsed");
        }

        updateControls();
    }

    function closePanel() {
        if (mobileQuery.matches) {
            shell.classList.remove("wiki-open");
        } else {
            shell.classList.add("wiki-collapsed");
        }

        updateControls();
    }

    function togglePanel() {
        const isOpen = mobileQuery.matches
            ? shell.classList.contains("wiki-open")
            : !shell.classList.contains("wiki-collapsed");

        if (isOpen) closePanel();
        else openPanel();
    }

    toggle.addEventListener("click", togglePanel);
    backdrop?.addEventListener("click", closePanel);

    mobileQuery.addEventListener("change", () => {
        shell.classList.remove("wiki-open", "wiki-collapsed");
        updateControls();
    });

    function externalLink(label, url) {
        const safe = safeUrl(url);
        if (!safe) return "";

        return `
            <a class="wiki-link wiki-external"
               href="${escapeHTML(safe)}"
               target="_blank"
               rel="noopener noreferrer">
                ${escapeHTML(label)} ↗
            </a>
        `;
    }

    function render(aboutData, contactData, searchData, wikiData) {
        const about = aboutData.about || {};
        const archive = about.archive || {};
        const owner = about.owner || {};
        const contact = contactData.contact || {};

        const archiveItems = Array.isArray(searchData.items)
            ? searchData.items
            : [];

        const contactOwner = contact.owner || {};
        const ownerName = owner.name || contactOwner.name || "";
        const ownerRole = owner.role || contactOwner.role || "";
        const ownerPhoto = safeUrl(owner.photo || contactOwner.photo || "");
        const archiveImage = safeUrl(archive.image || "");
        const projectName = wikiData.projectName || "CipherBan";
        const status = wikiData.status || "";
        const linkList = links => Array.isArray(links)
            ? links.filter(link => link && typeof link.label === "string")
                .map(link => externalLink(link.label, link.url)).join("")
            : "";
        const projectLinks = linkList(wikiData.projectLinks);
        const repositories = linkList(wikiData.repositories);

        const total = Number.isFinite(searchData.total)
            ? searchData.total
            : Array.isArray(searchData.items) ? archiveItems.length : null;

        content.innerHTML = `
            <section class="wiki-block">
                <div class="wiki-identity">
                    ${archiveImage
                        ? `<img src="${escapeHTML(archiveImage)}"
                                alt="${escapeHTML(projectName)}">`
                        : ""}
                    <div>
                        <strong>${escapeHTML(projectName)}</strong>
                        <p>Official project information</p>
                    </div>
                </div>
                ${archive.subtitle
                    ? `<p>${escapeHTML(archive.subtitle)}</p>`
                    : ""}
            </section>

            <section class="wiki-block">
                <h3>Project overview</h3>
                ${archive.established ? `
                    <div class="wiki-stat">
                        <span>Established</span>
                        <strong>${escapeHTML(archive.established)}</strong>
                    </div>
                ` : ""}
                ${status ? `
                    <div class="wiki-stat">
                        <span>Status</span>
                        <strong>${escapeHTML(status)}</strong>
                    </div>
                ` : ""}
                ${total !== null ? `<div class="wiki-stat">
                    <span>Archive records</span>
                    <strong>${total.toLocaleString()}</strong>
                </div>` : ""}
            </section>

            ${ownerName ? `
                <section class="wiki-block">
                    <h3>Founder</h3>
                    <div class="wiki-identity">
                        ${ownerPhoto
                            ? `<img src="${escapeHTML(ownerPhoto)}"
                                    alt="${escapeHTML(ownerName)}">`
                            : ""}
                        <div>
                            <strong>${escapeHTML(ownerName)}</strong>
                            <p>${escapeHTML(ownerRole)}</p>
                        </div>
                    </div>
                    ${owner.location
                        ? `<p>${escapeHTML(owner.location)}</p>`
                        : ""}
                </section>
            ` : ""}

            ${projectLinks ? `
                <section class="wiki-block">
                    <h3>Project links</h3>
                    ${projectLinks}
                </section>
            ` : ""}

            ${repositories ? `
                <section class="wiki-block">
                    <h3>Repositories</h3>
                    ${repositories}
                </section>
            ` : ""}
        `;
    }

    async function initialize() {
        const [about, contacts, search, wiki] = await Promise.all([
            getJson("data/site/json/about.json"),
            getJson("data/site/json/contacts.json"),
            getJson("data/archive-search.json"),
            getJson("data/site/json/wiki.json")
        ]);

        if (!panel.isConnected) return;

        render(about, contacts, search, wiki);
    }

    updateControls();
    initialize();
})();
