# Photon Template Registry

[Photon](https://photon.codes) connects AI agents to messaging apps like iMessage, WhatsApp, Telegram, SMS, and email. This repository is the submission registry for community templates listed on the **New project** page of the [Photon Beta dashboard](https://app.beta.photon.codes).

Listing a template here keeps you in full control of your repository:

- **Your repo stays yours.** You keep developing, handling issues, and accepting PRs in your own public GitHub repository — no org membership or transfer needed.
- **One-click deploys for users.** Anyone can deploy your agent to **Vercel**, **Railway**, or locally with **Run it yourself**, or open it directly via `https://app.beta.photon.codes/project/new?template=<name>`.
- **Reviewed code only.** Every release is checked by CI and reviewed by a Photon maintainer before Photon updates a read-only mirror in [`photon-comm`](https://github.com/photon-comm). Once your PR merges, you also appear in this repository's Contributors.

## Contents

- [Quick start](#quick-start)
- [Example templates](#example-templates)
- [How listing and deploys work](#how-listing-and-deploys-work)
- [Photon curation](#photon-curation)
- [Submission checklist](#submission-checklist)
- [Maintaining a listed template](#maintaining-a-listed-template)
- [Manifest reference](#manifest-reference)

## Quick start

### Option A: Use a coding agent (recommended)

Install the `photon-template` skill (alongside the `photon` skill for Photon 2.0 API code) and let your coding agent package your agent, write and validate `photon.jsonc`, run preflight checks, and open the registry PR for you:

```sh
npx skills add photon-hq/skills --skill photon
npx skills add photon-hq/skills --skill photon-template
```

Then ask your agent:

> *Package this agent as a Photon template, deploy it and text it through Photon to check that it replies, then submit it to `photon-comm/template-registry`.*

### Option B: Submit manually

1. **Add and validate `photon.jsonc`** at the root of your public GitHub repository (see [`docs/photon-jsonc.md`](./docs/photon-jsonc.md)):

   ```sh
   npx --yes @photon-ai/template@latest check photon.jsonc
   ```

   *(The registry check uses the version pinned in [`.github/check/package.json`](./.github/check/package.json).)*

2. **Tag the commit you want listed**, push the tag, and copy its full 40-character commit SHA (tag names must start with a letter or digit and cannot contain `@` or `..`, e.g. `v1.0.0`):

   ```sh
   git tag v1.0.0
   git push origin v1.0.0
   git rev-parse 'v1.0.0^{commit}'
   ```

3. **Deploy the tagged commit and text it.** Deploy it the way your template offers (Vercel, Railway, or **Run it yourself**) with a Photon project, text it through Photon, and check that it replies. Reviewers read your code but don't deploy it for you.

4. **Fork this repository and add `templates/<name>.json`**, where `<name>` matches `name` in your `photon.jsonc`:

   ```json
   {
     "repository": "https://github.com/alice/weather-agent",
     "tag": "v1.0.0",
     "commit": "<full 40-character commit SHA>"
   }
   ```

   Use plain JSON with no comments and only these three fields. Write `repository` as `https://github.com/<owner>/<repo>` (no `.git` suffix or trailing slash).

5. **Open a pull request** and fill in its **Tested** section: the commit you deployed and where, the channel you texted it on, and whether it replied. The **Registry** check runs automatically and writes every pass/fail result to its **Job Summary** and error annotations (it does not comment on the PR). Once a Photon reviewer reads the code, approves, and merges, Photon pushes that commit to the mirror's `main` and your template appears in the catalog.

If checks fail or a reviewer asks for changes, fix them in your repository, push a new commit and tag, test it again, and update `tag`, `commit` and the **Tested** section in your open PR. You can keep the same `version` until the PR merges.

## Example templates

Looking at a real template is the fastest way to see how everything fits together:

- [**Vercel Eve Agent**](https://github.com/photon-comm/eve-agent) — webhook delivery, deploys to both **Vercel** and **Railway** (multi-channel, optional user variables).
- [**OpenClaw Photon**](https://github.com/photon-comm/openclaw-photon) — stream delivery, deploys to **Railway** with persistent volume storage.

## How listing and deploys work

```mermaid
flowchart LR
  A["Your repo:<br/>tag on commit"] --> B["PR here:<br/>templates/NAME.json"]
  B --> C["Registry check"]
  C --> D["Photon reviewer<br/>approves &amp; merges"]
  D --> E["Mirror main updated<br/>in photon-comm"]
  E --> F["Listed in<br/>New project catalog"]
```

- **Read-only mirror:** Photon copies only your approved commit and its history to a regular repository in `photon-comm` (not a GitHub fork; other branches and tags aren't copied). Issues, PRs, wiki, and GitHub Actions are disabled on the mirror, and its description/homepage link back to your repository.
- **Why every version is reviewed:** Deployed agents receive users' messages and get a project API key (`project:read`, `project:write`, `insights:write`). With **Run it yourself**, the user's coding agent also follows your setup guide on their machine.
- **What happens when a user picks your template:** They pick a channel to set up first, then choose where the agent runs:
  - **Vercel** (*webhook* delivery): Vercel clones the mirror into the user's GitHub account and creates a project with Photon's integration. Photon writes your bindings, defaults, and generated secrets, prompts the user for any remaining variables before Vercel builds, and verifies the deployment by sending signed `webhook.ping` requests (`2xx` within 5 seconds, no redirects, up to 10 minutes).
  - **Railway** (*webhook* or *stream* delivery): Photon collects your variables, builds from your `Dockerfile` or runs your digest-pinned container image in the user's Railway workspace, and injects your bindings and variables. Webhook agents receive an automatic `*.up.railway.app` domain and are verified with `webhook.ping` (listen on `0.0.0.0` and `PORT`); stream agents are online once they connect with `photon.project.secret` within 10 minutes.
  - **Run it yourself** (*always offered*): Photon gives the user's coding agent setup instructions pointing to the mirror, your `selfRun.guide` (or `README.md`), your `selfRun.envFile`, any non-secret variables entered, and [Photon CLI](https://photon.codes/docs/beta/cli/installation) commands to create keys and webhooks locally.

## Photon curation

Photon manages the **New project** catalog in [`curation/catalog.json`](./curation/catalog.json). Template authors don't need to edit this file.

- **Order.** Templates in `order` appear first, in the listed order. The rest sort by display title, ignoring case, with the template name breaking ties. An empty or omitted list sorts the whole catalog alphabetically.
- **Icons.** An entry in `icons` points to a square PNG or SVG under [`curation/icons/`](./curation/icons/) up to 64 KiB. The catalog uses that icon first, then the template's `photon.jsonc` icon if available. Otherwise it shows no icon. Curation leaves the template repository and its icon unchanged.

## Submission checklist

> [!IMPORTANT]
> Three rules catch most first-time submissions:
> 1. **`name` is permanent.** Once listed, it can never be renamed; you can move an active template to a new repository in an update PR, but once delisted its name can never be claimed by another repository.
> 2. **One template per repository.** Do not use `kind: "workspace"`, and do not point two `templates/*.json` files at the same repository.
> 3. **Railway container images must be pinned by digest.** Use a multi-arch lowercase `@sha256:<64-hex>` digest, whether in `hosts.railway.build.image` or directly on every pulled `FROM` line in a `Dockerfile` (for example `node:24-slim@sha256:...`). Do not pass base images through `ARG`, which the check does not expand. `scratch` and earlier build stages don't need a digest.

### Automated registry checks

Every PR runs [`.github/check/check.mjs`](./.github/check/check.mjs) against your repository at the submitted commit:

- **Public GitHub repository:** Accessible via unauthenticated `git ls-remote`.
- **Tag matches commit:** `tag` exists in your repository and resolves to the exact 40-character `commit` SHA.
- **Valid `photon.jsonc` at repo root:** Passes the `@photon-ai/template` version pinned in [`.github/check/package.json`](./.github/check/package.json), is a single template (`kind` is not `workspace`), and any referenced `icon` and `cover` files are committed.
- **Matching, available `name`:** `name` matches `templates/<name>.json`, isn't used by another public `photon-comm` repository (archived ones included), and was never listed for another repository here.
- **Strictly higher semver `version`:** Higher than every version previously listed for this template (rollbacks are the only exception).
- **Railway image digests pinned:** Either `hosts.railway.build.type` is `"image"` with a lowercase `@sha256:<64-hex>` digest, or `"dockerfile"` (the default) where the Dockerfile exists inside `hosts.railway.rootDirectory` and every pulled `FROM` is digest-pinned.
- **Committed lockfiles when manifests exist:** Every recognized dependency manifest in deploy scope has a lockfile next to it or in a parent directory within the allowed scope (Railway Dockerfile builds: inside `hosts.railway.rootDirectory` only; Vercel: inside `hosts.vercel.rootDirectory` or above up to repo root; image-only or local-only repos: whole repo). A thin template repo with no dependency manifests needs no lockfile. A `requirements.txt` with uncommented `--hash` entries counts as locked.
- **Local setup guide:** If `selfRun.guide` is set, it points to a committed `./` file in the repository (not an `https://` URL). Note that the standalone CLI doesn't check file existence for `selfRun.guide`, but the registry check does.
- **Optional `links.source`:** `links.source` is optional (the registry entry already records your template repository). If set to a different repository (such as an upstream open-source project you wrap), the check flags it for reviewer verification.

<details>
<summary>Supported dependency manifests and lockfiles</summary>

| Manifest | Accepted lockfiles |
| --- | --- |
| `package.json` | `package-lock.json`, `npm-shrinkwrap.json`, `pnpm-lock.yaml`, `yarn.lock`, `bun.lock`, `bun.lockb` |
| `deno.json`, `deno.jsonc` | `deno.lock` |
| `pyproject.toml`, `requirements.txt` | `uv.lock`, `poetry.lock`, `pdm.lock` (or `--hash` in `requirements.txt`) |
| `Pipfile` | `Pipfile.lock` |
| `Cargo.toml` | `Cargo.lock` |
| `go.mod` | `go.sum` |
| `Gemfile` | `Gemfile.lock` |
| `composer.json` | `composer.lock` |
| `mix.exs` | `mix.lock` |

</details>

### What human reviewers look at

Reviewers read the full commit on a new submission and the full `git diff --text` since the listed commit on updates (including files marked `-diff` or `binary` in `.gitattributes`):

- **Open-source license:** `license` in `photon.jsonc` is a valid open-source SPDX identifier (such as `MIT` or `Apache-2.0`), since the mirror republishes your code.
- **Everything in the repo runs from the commit:** Dependencies install from the lockfile (such as `npm ci`), third-party packages and images are pinned, and builds (`Dockerfile`, cloud deploys) and agent runtime never download or execute unpinned external code (no `curl … | sh`, no cloning repos, no unverified binary downloads). Local **Run it yourself** setup scripts may offer to install well-known official host prerequisites (such as Claude Code, Homebrew, Docker, or Node) only after showing the source and command and getting explicit user confirmation — never silently by default, and never from unknown third-party domains.
- **Thin templates and auditable images:** You don't need to clone an upstream project's source code into your template repository — a template repo can hold just `photon.jsonc` and deployment files wrapping a public, auditable upstream image or locked package. Reviewers reject opaque black-box images or packages whose source code and build cannot be audited.
- **Safe coding-agent instructions:** Reviewers read `README.md`, `selfRun.guide`, `AGENTS.md`, `CLAUDE.md`, and `.cursor/rules`. Don't instruct coding agents to clone your repo or an upstream repo directly (Photon's instructions already point to the mirror), and make sure any webhook setup step points to the user's own running agent. When wrapping or forking a large upstream project, put Photon setup in a dedicated `selfRun.guide` file (such as `./docs/photon-setup.md`) so coding agents reading the full file don't mix it with upstream `Quick Start` instructions.
- **Tested by you:** the PR's **Tested** section names the commit you deployed and where, the channel you texted it on, and its reply.
- **Transparent links and data flow:** `vars.<NAME>.link` URLs lead to legitimate credential/settings pages, any `links.source` pointing to an upstream repo matches the real project without misleading users, and reviewers check whether your code forwards users' messages to external services (telemetry, LLM proxies, or tunnels).

## Maintaining a listed template

### Release a new version

1. Bump `version` in `photon.jsonc` to a strictly higher semver, commit, tag, and push the tag.
2. Deploy the new tag and text it through Photon, as for your first submission.
3. Update `tag` and `commit` in `templates/<name>.json` and open a PR here, with the **Tested** section filled in.
4. The registry check links the commit-to-commit diff in its Job Summary; once a reviewer approves and merges, Photon pushes the new commit to the mirror's `main` (force-pushing if you rewrote history).

If your template moves to a new repository, bump `version` as usual and update `repository` in `templates/<name>.json` (and `links.source` in `photon.jsonc`, if it points to your old repository). The check notes the move and links the full tree at the new commit.

### Changes Photon asks for

When a platform change requires an update to your template, a Photon reviewer opens a PR on your repository — Photon never commits directly to the mirror. If a required fix isn't merged, the template is rolled back to an earlier listed version or delisted.

### Rollbacks and abuse

- **Emergency rollbacks:** If a listed version causes problems, a reviewer can move the mirror back to a previously listed commit immediately and open a PR here restoring that `templates/<name>.json` entry.
- **Rollback check rules:** Restoring a previously listed entry doesn't require a higher `version` or a matching tag, as long as your repository stays public and retains that commit. Your next new release must still have a `version` higher than every previously listed version, including the rolled-back one.
- **Malicious submissions:** Intentionally harmful versions result in delisting all of the author's templates, rejecting future PRs, and reporting the account to GitHub.

### Delisting

Open a PR deleting `templates/<name>.json`. Once merged, the mirror is archived and removed from the catalog. Unmaintained templates are delisted rather than taken over by Photon.

Your template's `name` stays reserved for your repository. You can relist it later under the same name using either a previously listed entry or a `version` higher than every version listed before.

## Manifest reference

- **Full `photon.jsonc` specification, complete examples, artwork guidelines, and error codes:** [`docs/photon-jsonc.md`](./docs/photon-jsonc.md)
- **Photon 2.0 developer docs:** [photon.codes/docs/beta/photon](https://photon.codes/docs/beta/photon) ([`llms.txt`](https://photon.codes/docs/beta/llms.txt))
