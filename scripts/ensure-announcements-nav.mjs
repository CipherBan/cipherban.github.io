import { readFile, writeFile } from "node:fs/promises";

const path = "data/pages.json";
const page = {
    title: "Announcements",
    type: "page",
    file: "pages/announcements.html"
};

async function main() {
    const data = JSON.parse(await readFile(path, "utf8"));
    if (!Array.isArray(data.navigation)) {
        throw new Error("data/pages.json must contain a navigation array.");
    }

    data.navigation = data.navigation.filter(item =>
        item?.file !== page.file && item?.title !== page.title
    );
    data.navigation.unshift(page);

    await writeFile(path, JSON.stringify(data, null, 2) + "\n");
    console.log("Official Announcements page added to navigation.");
}

main().catch(error => {
    console.error("Unable to configure announcements navigation:", error);
    process.exit(1);
});
