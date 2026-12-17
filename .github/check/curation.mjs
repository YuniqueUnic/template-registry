import Ajv2020 from "ajv/dist/2020.js";
import { SaxesParser } from "saxes";
import { readBlob, treeEntries } from "./github.mjs";
import schema from "../../curation/catalog.schema.json" with { type: "json" };

// Only compile the schema checked out with the workflow, never a PR's schema.
const ajv = new Ajv2020({ ownProperties: true });
const validCatalog = ajv.compile(schema);
const utf8 = new TextDecoder("utf-8", { fatal: true });
const MAX_ICON_BYTES = 64 * 1024;
const PNG_HEADER = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");

const checkPng = (data) => {
  if (data.length < 33 || !data.subarray(0, 16).equals(PNG_HEADER)) {
    throw new Error("Expected a PNG signature and IHDR chunk.");
  }
  const width = data.readUInt32BE(16);
  if (!width || width !== data.readUInt32BE(20)) {
    throw new Error("The PNG must be square.");
  }
};

const checkSvg = (data) => {
  const parser = new SaxesParser({ xmlns: true });
  let root = true;
  parser.on("doctype", () => {
    throw new Error("SVG icons cannot declare a doctype.");
  });
  parser.on("opentag", ({ local, attributes }) => {
    if (root) {
      root = false;
      const box = attributes.viewBox?.value.trim().split(/[\s,]+/).map(Number);
      if (
        local !== "svg" || box?.length !== 4 || !box.every(Number.isFinite) ||
        box[2] <= 0 || box[2] !== box[3]
      ) {
        throw new Error("Expected an SVG with a square viewBox.");
      }
    }
    if (/^(script|foreignObject)$/i.test(local)) {
      throw new Error("SVG icons cannot contain script or foreignObject elements.");
    }
    for (const attr of Object.values(attributes)) {
      if (/^on/i.test(attr.local)) {
        throw new Error("SVG icons cannot use event handlers.");
      }
      if (attr.local.toLowerCase() === "href" && !/^(#|data:)/i.test(attr.value.trim())) {
        throw new Error("SVG references must start with # or data:.");
      }
    }
  });
  parser.write(utf8.decode(data)).close();
};

export const checkCuration = async ({ repository, head, changes }) => {
  const entries = await treeEntries(repository, head);
  if (!entries) throw new Error("GitHub couldn't list the full pull request tree.");
  const files = new Map(entries.map((entry) => [entry.path, entry]));
  const file = (path) => {
    const entry = files.get(path);
    if (entry?.type !== "blob" || entry.mode === "120000") {
      throw new Error(`Expected a regular file at ${path}.`);
    }
    return entry;
  };
  file("curation/catalog.schema.json");
  const json = await readBlob(repository, file("curation/catalog.json"));
  const catalog = JSON.parse(utf8.decode(json));
  if (!validCatalog(catalog)) {
    throw new Error(ajv.errorsText(validCatalog.errors, { dataVar: "catalog" }));
  }
  const { order = [], icons = {} } = catalog;
  for (const name of new Set([...order, ...Object.keys(icons)])) {
    file(`templates/${name}.json`);
  }

  // Check newly supplied icons even if the catalog doesn't reference them yet.
  const paths = new Set(Object.values(icons).map((icon) => `curation/${icon}`));
  for (const { filename, status } of changes) {
    if (status !== "removed" && filename.startsWith("curation/icons/")) {
      paths.add(filename);
    }
  }
  for (const path of paths) {
    const entry = file(path);
    if (entry.size > MAX_ICON_BYTES) {
      throw new Error(`${path} exceeds 64 KiB.`);
    }
    const data = await readBlob(repository, entry);
    try {
      if (path.endsWith(".png")) checkPng(data);
      else if (path.endsWith(".svg")) checkSvg(data);
      else throw new Error("Expected a .png or .svg icon.");
    } catch (error) {
      throw new Error(`${path}: ${error.message}`);
    }
  }
};
