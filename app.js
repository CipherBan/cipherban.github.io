const appShell = document.getElementById("app-shell");
const navigation = document.getElementById("navigation");
const headerNavigation = document.getElementById("header-navigation");
const content = document.getElementById("page-content");

/* Desktop grab-to-scroll: only begin on the shared shell or page container itself. */
function enableGrabScroll(scroller, pageContainer) {
    if (!scroller || !pageContainer) return () => {};

    let drag = null;
    let suppressClick = false;
    let momentumFrame = 0;

    // Velocity (pixels/ms) decays exponentially after a quick release.
    const momentumDecay = 190;
    const maxVelocity = 2.8;
    const minVelocity = 0.035;
    const recentMotion = 100;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    function stopMomentum() {
        if (momentumFrame) cancelAnimationFrame(momentumFrame);
        momentumFrame = 0;
    }

    function startMomentum(samples) {
        stopMomentum();
        if (reducedMotion.matches || samples.length < 2) return;
        const first = samples[0];
        const last = samples[samples.length - 1];
        const started = performance.now();
        if (started - last.time > 85) return; // A stationary release does not fling.
        let velocity = Math.max(-maxVelocity, Math.min(maxVelocity,
            (last.top - first.top) / Math.max(16, last.time - first.time)));
        if (Math.abs(velocity) < minVelocity) return;

        let position = scroller.scrollTop;
        let previous = started;
        function step(now) {
            momentumFrame = 0;
            if (reducedMotion.matches || now - started > 950) return;
            const dt = Math.max(0, now - previous);
            previous = now;
            const damping = Math.exp(-dt / momentumDecay);
            position += velocity * momentumDecay * (1 - damping);
            velocity *= damping;
            const limit = Math.max(0, scroller.scrollHeight - scroller.clientHeight);
            scroller.scrollTop = Math.max(0, Math.min(limit, position));
            if (position <= 0 || position >= limit || Math.abs(velocity) < minVelocity) return;
            momentumFrame = requestAnimationFrame(step);
        }
        momentumFrame = requestAnimationFrame(step);
    }

    function canGrab(event) {
        const target = event.target;
        if (event.pointerType !== "mouse" ||
            (target !== scroller && target !== pageContainer) ||
            scroller.scrollHeight <= scroller.clientHeight ||
            event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) {
            return false;
        }

        // Keep the native scrollbar usable.
        const rect = scroller.getBoundingClientRect();
        if (event.clientX < rect.left + scroller.clientLeft ||
            event.clientX >= rect.left + scroller.clientLeft + scroller.clientWidth) return false;

        // Preserve ordinary click-and-drag text selection when starting on text.
        for (const node of target.childNodes) {
            if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) continue;
            const range = document.createRange();
            range.selectNodeContents(node);
            for (const box of range.getClientRects()) {
                if (event.clientX >= box.left && event.clientX <= box.right &&
                    event.clientY >= box.top && event.clientY <= box.bottom) return false;
            }
        }
        return true;
    }

    scroller.addEventListener("pointerdown", event => {
        suppressClick = false;
        if (drag || event.button !== 0 || !event.isPrimary || !canGrab(event)) return;
        drag = {
            id: event.pointerId, startY: event.clientY, startTop: scroller.scrollTop, active: false,
            samples: [{ time: performance.now(), top: scroller.scrollTop }]
        };
        event.preventDefault();
    });

    window.addEventListener("pointermove", event => {
        if (!drag) {
            scroller.classList.toggle("grab-scroll-ready", canGrab(event));
            return;
        }
        if (event.pointerId !== drag.id) return;
        if (!(event.buttons & 1)) {
            finishDrag();
            return;
        }
        const delta = event.clientY - drag.startY;
        if (!drag.active && Math.abs(delta) < 5) return;
        if (!drag.active) {
            drag.active = true;
            scroller.classList.add("grab-scrolling");
            try { scroller.setPointerCapture(event.pointerId); } catch {}
        }
        event.preventDefault();
        scroller.scrollTop = drag.startTop - delta;
        const samples = drag.samples;
        const now = performance.now();
        const last = samples[samples.length - 1];
        if (last.top !== scroller.scrollTop) {
            samples.push({ time: now, top: scroller.scrollTop });
            while (samples.length > 2 && now - samples[0].time > recentMotion) samples.shift();
        }
    }, { passive: false });

    function finishDrag(withMomentum = false) {
        if (!drag) return;
        const { id, active, samples } = drag;
        drag = null;
        scroller.classList.remove("grab-scrolling", "grab-scroll-ready");
        if (scroller.hasPointerCapture(id)) scroller.releasePointerCapture(id);
        if (active) {
            suppressClick = true;
            setTimeout(() => { suppressClick = false; }, 0);
            if (withMomentum) startMomentum(samples);
        }
    }

    window.addEventListener("pointerup", event => {
        if (drag?.id === event.pointerId) finishDrag(true);
    });
    window.addEventListener("pointercancel", event => {
        if (drag?.id === event.pointerId) finishDrag();
    });
    scroller.addEventListener("lostpointercapture", event => {
        if (drag?.id === event.pointerId) finishDrag();
    });
    // New interaction immediately interrupts coasting, including outside the content.
    window.addEventListener("pointerdown", stopMomentum, true);
    window.addEventListener("wheel", stopMomentum, { capture: true, passive: true });
    window.addEventListener("keydown", stopMomentum, true);
    window.addEventListener("blur", () => {
        stopMomentum();
        finishDrag();
    });
    scroller.addEventListener("pointerleave", () => {
        if (!drag) scroller.classList.remove("grab-scroll-ready");
    });
    scroller.addEventListener("click", event => {
        if (!suppressClick || event.detail === 0) return;
        suppressClick = false;
        event.preventDefault();
        event.stopImmediatePropagation();
    }, true);
    return stopMomentum;
}

const stopGrabMomentum = enableGrabScroll(content.closest(".content"), content);


const mediaModal = document.getElementById("archive-media-modal");
const mediaImage = document.getElementById("archive-media-image");
const mediaCaption = document.getElementById("archive-media-caption");
const mediaDownload = document.getElementById("archive-media-download");
const mediaClose = document.getElementById("archive-media-close");

function canonicalArchivePath(rawPath) {
    let decoded;
    try {
        decoded = rawPath.split("/").map(part => decodeURIComponent(part)).join("/");
    } catch {
        return null;
    }

    decoded = decoded.replace(/\\\\/g, "/").trim().replace(/^\/+/, "");
    decoded = decoded.replace(/^my\s+archive\//i, "");
    const lower = decoded.toLowerCase();
    const dataIndex = lower.indexOf("data/archive/");
    const archiveIndex = lower.indexOf("archive/");
    if (dataIndex >= 0) decoded = decoded.slice(dataIndex);
    else if (archiveIndex >= 0) decoded = decoded.slice(archiveIndex);
    else return null;

    const segments = decoded.split("/");
    if (segments.some(part => !part || part === "." || part === "..")) return null;
    const filename = segments[segments.length - 1];
    const normalized = value => value.toLowerCase().replace(/[^a-z0-9]/g, "");
    const known = new Map([
        [normalized("6-11-2024-retro-style-sketch.jpg"), "6-11-2024-retro-style-sketch.jpg"],
        [normalized("11_11_2024_logo.png"), "11_11_2024_logo.png"],
        [normalized("7_10_2024_author-php.php"), "7_10_2024_author-php.php"],
        [normalized("10-20-2024-aprox-domain_placeholder_PDF.pdf"), "10-20-2024-aprox-domain_placeholder_PDF.pdf"],
        [normalized("12-15-2024-nginx-index.html"), "12-15-2024-nginx-index.html"]
    ]);
    if (known.has(normalized(filename))) segments[segments.length - 1] = known.get(normalized(filename));
    return segments.join("/");
}

function archiveAssetUrl(path) {
    return new URL(path.split("/").map(encodeURIComponent).join("/"), document.baseURI).href;
}

function openArchiveImage(path, altText = "") {
    const canonical = canonicalArchivePath(path);
    if (!canonical || !/\.(png|jpe?g|gif|webp|avif|bmp|svg|ico)$/i.test(canonical)) return false;
    const url = archiveAssetUrl(canonical);
    mediaImage.onload = () => mediaModal.classList.add("is-open");
    mediaImage.onerror = () => {
        mediaImage.removeAttribute("src");
        mediaCaption.textContent = "The image could not be loaded. Please check that the archive file is available.";
        mediaModal.classList.add("is-open");
    };
    mediaImage.alt = altText || canonical.split("/").pop();
    mediaCaption.textContent = canonical.split("/").pop();
    mediaDownload.href = url;
    mediaImage.src = url;
    mediaModal.setAttribute("aria-hidden", "false");
    document.body.classList.add("archive-media-open");
    mediaClose.focus();
    return true;
}

function closeArchiveImage() {
    mediaModal.classList.remove("is-open");
    mediaModal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("archive-media-open");
    mediaImage.removeAttribute("src");
}

function downloadArchiveAsset(path) {
    const canonical = canonicalArchivePath(path);
    if (!canonical) return false;
    const anchor = document.createElement("a");
    anchor.href = archiveAssetUrl(canonical);
    anchor.download = canonical.split("/").pop();
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    return true;
}

mediaClose.addEventListener("click", closeArchiveImage);
mediaModal.addEventListener("click", event => {
    if (event.target === mediaModal) closeArchiveImage();
});
document.addEventListener("keydown", event => {
    if (event.key === "Escape" && mediaModal.classList.contains("is-open")) closeArchiveImage();
});

content.addEventListener("click", event => {
    const link = event.target.closest("a[href]");
    if (!link || link.hasAttribute("download") || link.target === "_blank") return;

    let target;
    try {
        target = new URL(link.href, window.location.href);
    } catch {
        return;
    }
    if (target.origin !== window.location.origin) return;

    const path = target.pathname;
    const newsRoot = new URL("news/", document.baseURI).pathname;
    const newsSlug = path.startsWith(newsRoot) && /^([a-z0-9]+(?:-[a-z0-9]+)*)(?:\/index\.html|\/)?$/.exec(path.slice(newsRoot.length));
    if (newsSlug && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey && event.button === 0) {
        event.preventDefault();
        navigate("pages/news-item.html?slug=" + encodeURIComponent(newsSlug[1]));
        return;
    }
    const isArchiveAsset =
        path.includes("/data/archive/") ||
        path.includes("/archive/") && !/\.html?$/i.test(path);
    if (!isArchiveAsset) return;

    const ext = (path.match(/\.([^.]+)$/) || [, ""])[1].toLowerCase();
    const rawPath = path.replace(/^\//, "");
    if (["png", "jpg", "jpeg", "gif", "webp", "avif", "bmp", "svg", "ico"].includes(ext)) {
        event.preventDefault();
        const alt = link.querySelector("img")?.alt || link.textContent.trim();
        openArchiveImage(rawPath, alt);
        return;
    }
    if (ext === "pdf") {
        event.preventDefault();
        downloadArchiveAsset(rawPath);
        return;
    }
    event.preventDefault();
    const relativePath = canonicalArchivePath(rawPath) || rawPath;
    const viewerRoute =
        "pages/file-viewer.html?file=" +
        encodeURIComponent(relativePath) +
        (target.search || "");
    navigate(viewerRoute);
});

const siteNameElement = document.getElementById("site-name");
const footerSiteNameElement = document.getElementById("footer-site-name");

const sidebarToggle = document.getElementById("sidebar-toggle");
const sidebarBackdrop = document.getElementById("sidebar-backdrop");
const moreToggle = document.getElementById("more-toggle");
const moreMenu = document.getElementById("more-menu");
const homeLink = document.getElementById("home-link");

const breadcrumbHome = document.getElementById("breadcrumb-home");
const breadcrumbCurrent = document.getElementById("breadcrumb-current");
const historyBack = document.getElementById("history-back");
const historyForward = document.getElementById("history-forward");

const themeToggle = document.getElementById("theme-toggle");

let siteSettings = {
    siteName: "CipherBan Project Archive",
    title: "CipherBan Project Archive",
    description: "Historical documentation and development records of CipherBan.",
    language: "en",
    logo: ""
};

let pageItems = [];
let archiveItems = [];
let pageTitleMap = new Map();

let navigationIndex = 0;
let highestNavigationIndex = 0;
let activeRequest = null;
let navigationToken = 0;

const icons = {
    folder: `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <path d="M1.75 2.5h4.586l1.5 1.5h6.414c.966 0 1.75.784 1.75 1.75v6.5A1.75 1.75 0 0 1 14.25 14h-12.5A1.75 1.75 0 0 1 0 12.25v-8A1.75 1.75 0 0 1 1.75 2.5Z"/>
    </svg>`,

    file: `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
        <path d="M3.75 1A1.75 1.75 0 0 0 2 2.75v10.5C2 14.216 2.784 15 3.75 15h8.5A1.75 1.75 0 0 0 14 13.25V5.81a1.75 1.75 0 0 0-.513-1.237L9.427 1.513A1.75 1.75 0 0 0 8.19 1H3.75Zm5 1.5v3a1 1 0 0 0 1 1h3v6.75a.25.25 0 0 1-.25.25h-8.5a.25.25 0 0 1-.25-.25V2.75a.25.25 0 0 1 .25-.25h4.75Z"/>
    </svg>`,

    search: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <circle cx="6.8" cy="6.8" r="4.5"/>
        <path d="m10.2 10.2 3.3 3.3"/>
    </svg>`,

    about: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <circle cx="8" cy="8" r="6.2"/>
        <path d="M8 7v4M8 4.5h.01"/>
    </svg>`,

    contacts: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
        <circle cx="8" cy="5" r="2.5"/>
        <path d="M2.8 14c.4-2.5 2.3-4 5.2-4s4.8 1.5 5.2 4"/>
    </svg>`
};

document.getElementById("copyright-year").textContent =
    new Date().getFullYear();

/* --------------------------------------------------
   General helpers
-------------------------------------------------- */

function getPageIcon(title) {
    const name = String(title || "").toLowerCase();

    if (name === "search") return icons.search;
    if (name === "about") return icons.about;
    if (name === "contact" || name === "contacts") {
        return icons.contacts;
    }

    return icons.file;
}

function isMobile() {
    return window.matchMedia("(max-width: 700px)").matches;
}

function formatDisplayName(value) {
    return String(value || "")
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, letter => letter.toUpperCase());
}

function escapeHTML(value) {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function applySiteSettings(settings) {
    siteSettings = {
        ...siteSettings,
        ...settings
    };

    const siteName = siteSettings.siteName || "CipherBan Project Archive";

    siteNameElement.textContent = siteName;
    siteNameElement.hidden = false;

    footerSiteNameElement.textContent = siteName;

    document.title = siteSettings.title || siteName;

    if (siteSettings.language) {
        document.documentElement.lang = siteSettings.language;
    }

    homeLink.setAttribute(
        "aria-label",
        `Go to ${siteName} home`
    );

    const existingLogo = homeLink.querySelector(".site-logo-image");

    if (existingLogo) {
        existingLogo.remove();
    }

    const logoPath = siteSettings.logo || "";

    if (logoPath) {
        const image = document.createElement("img");

        image.className = "site-logo-image";
        image.alt = siteName;

        image.addEventListener("error", () => {
            image.remove();
            siteNameElement.hidden = false;
        }, { once: true });

        homeLink.insertBefore(image, siteNameElement);
        siteNameElement.hidden = true;

        image.src = logoPath;
    }
}

async function loadSiteSettings() {
    try {
        const response = await fetch("data/site/json/site.json", {
            cache: "no-cache"
        });

        if (!response.ok) {
            return;
        }

        const settings = await response.json();

        if (settings && typeof settings === "object") {
            applySiteSettings(settings);
        }

    } catch (error) {
        console.warn("Unable to load site settings:", error);
    }
}

function getPageTitle(file) {
    if (!file) return "";
    if (file.startsWith("pages/news-item.html?")) return "News";

    if (pageTitleMap.has(file)) {
        return formatDisplayName(pageTitleMap.get(file));
    }

    const filename = file.split("/").pop() || "";

    return formatDisplayName(
        decodeURIComponent(filename).replace(/\.html?$/i, "")
    );
}

function normalizeArchiveRoute(file) {
    if (typeof file !== "string") return file;
    // Preserve bookmarks from the old per-item HTML layout.
    const match = /^archive\/([a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*)\.html?(?:\?.*)?$/i.exec(file);
    if (!match) return file;
    return "pages/archive-item.html?item=" + encodeURIComponent(match[1]);
}

function getCurrentFile() {
    return normalizeArchiveRoute(new URL(window.location.href).searchParams.get("page"));
}

function makePageUrl(file) {
    const url = new URL(window.location.href);

    if (file) {
        url.searchParams.set("page", file);
    } else {
        url.searchParams.delete("page");
    }

    return url.pathname + url.search + url.hash;
}

function updateHistoryButtons() {
    historyBack.disabled = navigationIndex <= 0;
    historyForward.disabled =
        navigationIndex >= highestNavigationIndex;
}

function updateBreadcrumb(file) {
    breadcrumbCurrent.textContent = getPageTitle(file);
}

function updateActiveNavigation(file) {
    document.querySelectorAll(".nav-link.active, .header-link.active")
        .forEach(element => element.classList.remove("active"));

    if (!file) return;
    if (file.startsWith("pages/news-item.html?")) file = "pages/news.html";

    document.querySelectorAll("[data-page]").forEach(element => {
        if (element.dataset.page === file) {
            element.classList.add("active");

            // Expand parent folders containing the active item.
            let parent = element.parentElement;

            while (parent) {
                if (parent.classList.contains("tree-children")) {
                    parent.classList.add("open");

                    const folderButton = parent.previousElementSibling;
                    if (folderButton) {
                        folderButton.setAttribute("aria-expanded", "true");
                    }
                }

                parent = parent.parentElement;
            }
        }
    });
}

/* --------------------------------------------------
   Sidebar controls
-------------------------------------------------- */

function toggleSidebar() {
    if (isMobile()) {
        const isOpen = appShell.classList.toggle("sidebar-open");
        sidebarToggle.setAttribute("aria-expanded", String(isOpen));
    } else {
        const isCollapsed =
            appShell.classList.toggle("sidebar-collapsed");

        sidebarToggle.setAttribute(
            "aria-expanded",
            String(!isCollapsed)
        );
    }
}

function closeMobileSidebar() {
    appShell.classList.remove("sidebar-open");
    sidebarToggle.setAttribute("aria-expanded", "false");
}

sidebarToggle.addEventListener("click", toggleSidebar);
sidebarBackdrop.addEventListener("click", closeMobileSidebar);

/* --------------------------------------------------
   More menu
-------------------------------------------------- */

function closeMoreMenu() {
    moreMenu.classList.remove("open");
    moreToggle.setAttribute("aria-expanded", "false");
}

moreToggle.addEventListener("click", event => {
    event.stopPropagation();

    const isOpen = moreMenu.classList.toggle("open");
    moreToggle.setAttribute("aria-expanded", String(isOpen));
});

document.addEventListener("click", event => {
    if (
        !moreMenu.contains(event.target) &&
        !moreToggle.contains(event.target)
    ) {
        closeMoreMenu();
    }
});

document.getElementById("more-home").addEventListener("click", () => {
    navigate(null);
    closeMoreMenu();
});

/* --------------------------------------------------
   Browser history and navigation
-------------------------------------------------- */

function navigate(file, options = {}) {
    file = normalizeArchiveRoute(file);
    const replace = options.replace === true;

    const url = makePageUrl(file);

    if (replace) {
        history.replaceState(
            { archiveIndex: navigationIndex, file },
            "",
            url
        );
    } else {
        navigationIndex++;
        highestNavigationIndex = navigationIndex;

        history.pushState(
            { archiveIndex: navigationIndex, file },
            "",
            url
        );
    }

    updateHistoryButtons();
    displayRoute(file);
}

function goBack() {
    if (navigationIndex > 0) {
        history.back();
    }
}

function goForward() {
    if (navigationIndex < highestNavigationIndex) {
        history.forward();
    }
}

historyBack.addEventListener("click", goBack);
historyForward.addEventListener("click", goForward);

window.addEventListener("popstate", event => {
    if (event.state && Number.isInteger(event.state.archiveIndex)) {
        navigationIndex = event.state.archiveIndex;
    }

    updateHistoryButtons();

    // The URL is the source of truth when navigating Back or Forward.
    displayRoute(getCurrentFile());
});

window.addEventListener("hashchange", () => {
    // Hash links inside archive pages remain native browser links.
});

/* --------------------------------------------------
   Home page
-------------------------------------------------- */
function showHome() {
    loadPage("pages/home.html");
}

homeLink.addEventListener("click", () => navigate(null));
breadcrumbHome.addEventListener("click", () => navigate(null));

/* --------------------------------------------------
   Page navigation
-------------------------------------------------- */

function openPage(item) {
    navigate(item.file);
}

function createPageButton(item, className) {
    const button = document.createElement("button");

    button.className = className;
    button.type = "button";
    button.dataset.page = item.file;

    const label = document.createElement("span");
    label.className = "nav-label";
    label.textContent = formatDisplayName(item.title);
    button.title = label.textContent;
    button.innerHTML = getPageIcon(item.title);
    button.append(label);

    button.addEventListener("click", () => openPage(item));

    return button;
}

/* --------------------------------------------------
   Header navigation
-------------------------------------------------- */

function renderHeaderNavigation(items) {
    headerNavigation.innerHTML = "";

    items.forEach(item => {
        headerNavigation.appendChild(
            createPageButton(item, "header-link")
        );
    });
}

/* --------------------------------------------------
   Sidebar tree
-------------------------------------------------- */

function renderTree(items, parent) {
    items.forEach(item => {
        const container = document.createElement("div");
        container.className = "nav-item";

        if (item.type === "folder") {
            const link = document.createElement("button");

            link.type = "button";
            link.className = "nav-link folder-link";
            if (item.archiveRoot) link.dataset.archiveRoot = "true";
            link.innerHTML = icons.folder;
            const label = document.createElement("span");
            label.className = "nav-label";
            label.textContent = formatDisplayName(item.title);
            link.title = label.textContent;
            link.append(label);

            link.setAttribute("aria-expanded", "false");

            const children = document.createElement("div");
            children.className = "tree-children";

            link.addEventListener("click", () => {
                children.classList.toggle("open");

                link.setAttribute(
                    "aria-expanded",
                    String(children.classList.contains("open"))
                );
            });

            container.appendChild(link);
            container.appendChild(children);

            renderTree(item.children || [], children);

        } else if (item.type === "page") {
            pageTitleMap.set(item.file, item.title);

            container.appendChild(
                createPageButton(item, "nav-link")
            );

        } else if (item.type === "file") {
            const link = document.createElement("button");
            link.type = "button";
            link.className = "nav-link";

            const icon = document.createElement("span");
            icon.innerHTML = icons.file;
            icon.className = "nav-file-icon";

            const label = document.createElement("span");
            label.className = "nav-label";
            label.textContent = item.title;
            link.title = item.title;

            link.append(icon, label);
            link.addEventListener("click", () => {
                const extension = (item.file.match(/\.([^.]+)$/) || [, ""])[1].toLowerCase();
                if (["png", "jpg", "jpeg", "gif", "webp", "avif", "bmp", "svg", "ico"].includes(extension)) {
                    openArchiveImage(item.file, item.title);
                } else if (extension === "pdf") {
                    downloadArchiveAsset(item.file);
                } else {
                    navigate("pages/file-viewer.html?file=" + encodeURIComponent(item.file));
                }
            });

            container.appendChild(link);
        }

        parent.appendChild(container);
    });
}

function renderSidebar(items) {
    navigation.innerHTML = "";

    renderTree(items, navigation);
}

/* --------------------------------------------------
   Load page content
-------------------------------------------------- */

async function loadPage(file) {
    stopGrabMomentum();
    const thisRequest = ++navigationToken;

    if (activeRequest) {
        activeRequest.abort();
    }

    const controller = new AbortController();
    activeRequest = controller;

    try {
        content.innerHTML = "<p></p>";

        const response = await fetch(file, {
            signal: controller.signal,
            cache: "no-cache"
        });

        if (!response.ok) {
            throw new Error(`Page not found (${response.status})`);
        }

        const html = await response.text();

        if (thisRequest !== navigationToken) return;

        content.innerHTML = html;

        // Activate scripts included in the loaded HTML.
        const scripts = Array.from(content.querySelectorAll("script"));

        for (const oldScript of scripts) {
            if (thisRequest !== navigationToken) return;

            const newScript = document.createElement("script");

            for (const attribute of oldScript.attributes) {
                newScript.setAttribute(attribute.name, attribute.value);
            }

            if (oldScript.hasAttribute("src")) {
                newScript.src = new URL(
                    oldScript.getAttribute("src"),
                    response.url
                ).href;

                newScript.async = false;

                await new Promise((resolve, reject) => {
                    newScript.onload = resolve;
                    newScript.onerror = reject;
                    oldScript.replaceWith(newScript);
                });

            } else {
                newScript.textContent = oldScript.textContent;
                oldScript.replaceWith(newScript);
            }
        }

        if (thisRequest !== navigationToken) return;

        content.scrollTop = 0;

    } catch (error) {
        if (error.name === "AbortError") return;

        if (thisRequest !== navigationToken) return;

        console.error("Page loading error:", error);

        content.innerHTML = `
            <h2>Unable to load page</h2>
            <p>Please check the page address or try again.</p>
        `;
    }
}

/* --------------------------------------------------
   Central route display
-------------------------------------------------- */

function displayRoute(file) {
    document.title = siteSettings.title || siteSettings.siteName;
    updateActiveNavigation(file);
    updateBreadcrumb(file);

    closeMobileSidebar();
    closeMoreMenu();

    if (!file) {
        // Cancel a page request if the user returns Home.
        navigationToken++;

        if (activeRequest) {
            activeRequest.abort();
            activeRequest = null;
        }

        showHome();
        return;
    }

    loadPage(file);
}

/*
 * Public navigation API.
 * Search results and other page scripts can use this.
 */
window.ArchiveApp = {
    navigate(file, options = {}) {
        navigate(file, options);
    },

    home() {
        navigate(null);
    },

    browseArchive() {
        const folder = navigation.querySelector("[data-archive-root]");
        if (!folder) {
            navigate("pages/search.html");
            return;
        }
        if (isMobile()) appShell.classList.add("sidebar-open");
        else appShell.classList.remove("sidebar-collapsed");
        sidebarToggle.setAttribute("aria-expanded", "true");
        if (folder.getAttribute("aria-expanded") !== "true") folder.click();
        folder.focus();
    },

    getCurrentPage() {
        return getCurrentFile();
    }
};

/*
 * Keep compatibility with the existing Search page.
 */
window.loadArchivePage = function(file) {
    navigate(file);
};

/* --------------------------------------------------
   Initialize navigation data and restore current page
-------------------------------------------------- */

async function initialize() {
    try {
        const siteSettingsPromise = loadSiteSettings();

        const [pagesResponse, archiveResponse] = await Promise.all([
            fetch("data/pages.json", { cache: "no-cache" }),
            fetch("data/archive-index.json", { cache: "no-cache" })
        ]);

        await siteSettingsPromise;

        if (!pagesResponse.ok || !archiveResponse.ok) {
            throw new Error("Unable to load navigation data");
        }

        const pagesData = await pagesResponse.json();
        const archiveData = await archiveResponse.json();

        archiveItems = archiveData.navigation || [];

        pageItems = pagesData.navigation.filter(
            item => item.type === "page"
        );

        // Build title lookup for breadcrumb labels.
        pageTitleMap.clear();

        function collectTitles(items) {
            items.forEach(item => {
                if (item.type === "page" && item.file) {
                    pageTitleMap.set(item.file, item.title);
                }

                if (item.type === "folder") {
                    collectTitles(item.children || []);
                }
            });
        }

        collectTitles(pageItems);
        collectTitles(archiveData.navigation || []);

        renderHeaderNavigation(pageItems);

        const sidebarItems = [
            ...pageItems,
            {
                title: "Archive",
                type: "folder",
                archiveRoot: true,
                children: archiveData.navigation || []
            }
        ];

        renderSidebar(sidebarItems);

        // Establish the first history entry without adding a new one.
        const initialFile = getCurrentFile();

        navigationIndex = 0;
        highestNavigationIndex = 0;

        history.replaceState(
            { archiveIndex: 0, file: initialFile },
            "",
            makePageUrl(initialFile)
        );

        updateHistoryButtons();

        // Restore the requested page, or show Home.
        displayRoute(initialFile);

    } catch (error) {
        console.error("Initialization error:", error);

        navigation.innerHTML = "Unable to load navigation.";
        headerNavigation.innerHTML = "";

        content.innerHTML = `
            <h2>Archive could not be initialized</h2>
            <p>Please refresh the page and try again.</p>
        `;
    }
}

/* --------------------------------------------------
   Theme management
-------------------------------------------------- */

function getPreferredTheme() {
    const savedTheme = localStorage.getItem("archive-theme");

    if (savedTheme) {
        return savedTheme;
    }

    return window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light";
}

function applyTheme(theme, save = false) {
    document.documentElement.dataset.theme = theme;

    themeToggle.textContent =
        theme === "dark" ? "Light mode" : "Dark mode";

    if (save) {
        localStorage.setItem("archive-theme", theme);
    }
}

applyTheme(getPreferredTheme());

themeToggle.addEventListener("click", () => {
    const currentTheme = document.documentElement.dataset.theme;
    const newTheme = currentTheme === "dark" ? "light" : "dark";

    applyTheme(newTheme, true);
});

/* --------------------------------------------------
   Start application
-------------------------------------------------- */

initialize();

