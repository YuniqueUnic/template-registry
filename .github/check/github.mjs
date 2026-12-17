import { randomUUID } from "node:crypto";
import { appendFileSync } from "node:fs";

export const github = async (path, accept = "application/vnd.github+json") => {
  const token = process.env.GITHUB_TOKEN;
  const response = await fetch(`https://api.github.com${path}`, {
    headers: {
      Accept: accept,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      "User-Agent": "photon-template-registry",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    signal: AbortSignal.timeout(30_000),
  });
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`GitHub answered ${response.status} for ${path}`);
  }
  return accept.endsWith(".raw") ? response.text() : response.json();
};

export const contents = (repository, path, ref) =>
  github(
    `/repos/${repository}/contents/${path.split("/").map(encodeURIComponent).join("/")}?ref=${encodeURIComponent(ref)}`,
    "application/vnd.github.raw"
  );

/** Every file and directory at a commit, or null when GitHub can't list them all. */
export const treeEntries = async (repository, commit) => {
  const tree = await github(
    `/repos/${repository}/git/trees/${commit}?recursive=1`
  );
  return !tree || tree.truncated ? null : tree.tree;
};

export const treeAt = async (repository, commit) => {
  const entries = await treeEntries(repository, commit);
  if (!entries) {
    return null;
  }
  const files = new Set();
  const directories = new Set();
  for (const item of entries) {
    if (item.type === "blob") {
      files.add(item.path);
    } else if (item.type === "tree") {
      directories.add(item.path);
    }
  }
  return { directories, files };
};

export const readBlob = async (repository, { path, sha, size }) => {
  const blob = await github(`/repos/${repository}/git/blobs/${sha}`);
  if (blob?.encoding !== "base64") throw new Error(`Couldn't read ${path}.`);
  const data = Buffer.from(blob.content, "base64");
  if (data.length !== size) throw new Error(`Incomplete contents for ${path}.`);
  return data;
};

export const pullRequestFiles = async (repository, number) => {
  const files = [];
  for (let page = 1; ; page += 1) {
    const batch = await github(
      `/repos/${repository}/pulls/${number}/files?per_page=100&page=${page}`
    );
    files.push(...batch);
    if (batch.length < 100) {
      return files;
    }
  }
};

/** GitHub's workflow commands escape these in a message and a property. */
const escapeData = (value) =>
  value.replace(/%/g, "%25").replace(/\r/g, "%0D").replace(/\n/g, "%0A");
const escapeProperty = (value) =>
  escapeData(value).replace(/:/g, "%3A").replace(/,/g, "%2C");

export const writeSummary = ({ outside, reports }) => {
  const lines = ["# Registry check", ""];
  if (outside.length > 0) {
    lines.push(
      `This pull request also changes files outside templates/: ${outside.map((path) => `\`${path}\``).join(", ")}.`,
      ""
    );
  }
  if (reports.length === 0) {
    lines.push("No file under templates/ changes.");
  }
  let failed = false;
  for (const { path, results, review } of reports) {
    lines.push(`## ${path}`, "");
    for (const { ok, text } of results) {
      lines.push(`- ${ok === true ? "✅" : ok === false ? "❌" : "ℹ️"} ${text}`);
      if (ok === false) {
        failed = true;
        console.log(
          `::error file=${escapeProperty(path)},title=Registry check::${escapeData(text)}`
        );
      }
    }
    if (review) {
      lines.push("", `Review the code: ${review}`);
    }
    lines.push("");
  }
  const summary = lines.join("\n");
  // The summary quotes the author's files, so GitHub mustn't read a line of it
  // as a workflow command.
  const stop = randomUUID();
  console.log(`::stop-commands::${stop}\n${summary}\n::${stop}::`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${summary}\n`);
  }
  if (failed) {
    process.exitCode = 1;
  }
};
