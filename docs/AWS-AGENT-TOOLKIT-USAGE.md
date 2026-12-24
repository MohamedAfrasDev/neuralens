# AWS Agent Toolkit usage

A record of what was actually done. Agent: Claude Code. Raw output is in [`evidence/`](evidence/).

NeuraLens was built before any AWS work. Nothing in the existing application was made with the Amplify skill.
The skill was used only for the hosting, backend and optional-account work below.

## 2026-12-23: before installation

| Check | Result |
|---|---|
| `aws-amplify` skill installed | **No.** `list-installed-skills` returned an empty list. |
| Skill in the toolkit catalogue | `aws-amplify`, version `v3`. |
| AWS CLI | 2.38.1. `aws amplifygen3` answered `invalid choice`. |
| Credentials, Node.js | Valid IAM user; Node 22.23.5. |
| Existing tests and build | 90 tests passed; `next build` succeeded. |

Evidence: `2026-12-23-preflight.txt`, `-baseline-test.txt`, `-baseline-build.txt`.

While planning, the skill's files were read from the catalogue with `aws agent-toolkit get-skill-file`, before
it was installed.

## 2026-12-23: installation (approved by the owner)

```
winget upgrade --id Amazon.AWSCLI -e                       # 2.38.1 -> 2.44.7
aws agent-toolkit add-skill --skill-name aws-amplify --agent claude-code --region us-east-1
aws agent-toolkit list-installed-skills --region us-east-1
```

Installed to `~/.claude/skills/aws-amplify`. It did not appear in the running session's skill list at first;
it did later in the same session, and was then loaded through Claude Code's Skill tool.
Evidence: `2026-12-23-install.txt`.

## How the skill shaped the work

| Skill file | What came from it |
|---|---|
| `SKILL.md` | Gen 3, not Gen 2 (`amplify.jsonc`, `aws amplifygen3`); wait for approval before production |
| `getting-started.md` | Next.js adapter, Node and Next version requirements |
| `backend-start.md`, `backend-local-*.md` | Local stack first, then `deploy` to preview |
| `backend-migrations-create.md`, `backend-auth-grants-rls.md` | Table, grant and owner-only policy pattern |
| `backend-page-with-login.md`, `backend-sdk-*.md` | Inlining the backend URL and publishable key; browser client |
| `backend-auth-signup-email.md`, `-config.md`, `-users.md` | Verification, password length, email limit, test users |
| `backend-deploy.md`, `deployment-deploy.md`, `core-app.md` | Deployment behaviour and upload rules |

## Commands run through the skill

```
aws amplifygen3 local init --type fullstack --app neuralens --skip-install
aws amplifygen3 local migration create --description "learning progress and saved comparisons"
aws amplifygen3 local run
aws amplifygen3 local backend user create | delete
aws amplifygen3 local db lint --level warning
aws amplifygen3 local stop
aws amplifygen3 deploy --region ap-south-1 --logs
aws amplifygen3 migration list --env preview --region ap-south-1
aws amplifygen3 db lint --env preview --region ap-south-1
aws amplifygen3 backend info -e preview --region ap-south-1
aws amplifygen3 env get --env production --region ap-south-1
aws amplifygen3 deploy -e production --region ap-south-1 --logs   # after the owner's approval
aws amplifygen3 migration list | db lint | backend info   # production
aws amplifygen3 backend user create | delete | list --env preview --region ap-south-1
aws amplifygen3 db query "select count(*) ..." --env preview --region ap-south-1
npm install @aws-amplifygen3/backend-client-js
```

The CLI sends anonymous usage data by default. It was turned off with `AWS_AMPLIFY_TELEMETRY=0` for every command
after the first `app list`; no persistent setting was changed.

One departure: `local init` would have added four SDK packages. `--skip-install` was used and only the browser
client installed.

## Features implemented using the skill

Amplify Gen 3 hosting configuration, the database migration, optional accounts, saved comparisons and progress
sync. See [AWS-AMPLIFY-INTEGRATION.md](AWS-AMPLIFY-INTEGRATION.md). The skill gave guidance; the code was written
by Claude Code.

## 2026-12-23: Lifestyle Lab

The Lifestyle Lab's code was written without the skill. The skill was loaded for the deployment only.

- Read first: the official guide (https://docs.aws.amazon.com/amplify/latest/userguide/deploy-with-ai-agents.html),
  `SKILL.md`, `deployment-deploy.md` and the migration and troubleshooting files. The guide asks for Node.js 24 or
  later; this computer has 22.23.5, and the commands worked.
- Run: `app get`, `deploy` (preview, three times), `migration list` and read-only `db query` on both environments.
- The first deploy was refused. The troubleshooting file identified the changed checksum; the cause and fix are in
  [AWS-AMPLIFY-INTEGRATION.md](AWS-AMPLIFY-INTEGRATION.md).
- Production was deployed twice, each time after the owner's approval: `aws amplifygen3 deploy -e production --region ap-south-1`.

Evidence files mask 12-digit numbers as account IDs, and the Windows user name. This also masks the first digits of the migration's timestamp
in the deployment log.

## 2026-12-24: hosting review during the refinement pass (no deployment)

The refinement code (nutrient pathways, fallback fixes, learning paths, drawings) was written without the skill.
The skill was loaded through Claude Code's Skill tool for a review only; nothing was deployed or provisioned.

- Read: `SKILL.md`, `core-app.md`, `core-routes.md`, the upload rules in `deployment-deploy.md`.
- From it: response headers have to come from Next.js `headers()` because `amplify.jsonc` has no setting for
  them; a deploy uploads uncommitted files too, except ignored paths.
- Changed: four headers in `next.config.ts` (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`,
  `Permissions-Policy`), and `.claude/` added to `.amplifyignore`. Not yet deployed.
- Read-only check of production with `curl -sI`: HTTPS with HSTS and `nosniff` already present; files under
  `/assets/` are served `max-age=0, s-maxage=3600` with an ETag. Their names are not content-hashed, so no
  longer browser caching was added.
- Not done: no Content-Security-Policy (it needs its own test pass, including the backend's address).

**For the organizers:** the rules ask for proof that the skill was installed and used, without saying what form
it should take, and the core app was built before it was installed. Worth confirming that this record is enough.

## 2026-12-24: release check

The `aws-amplify` skill was loaded again with the Skill tool and `references/domains.md` and `core-app.md` were read.
Commands were read-only; nothing was deployed and no domain was added. Output:
[evidence/2026-12-24-release-check.txt](evidence/2026-12-24-release-check.txt).

| Finding | Consequence |
|---|---|
| Production serves deployment `7t7kci7pid`, made 2026-12-24 10:34 | Later merged changes and the release refinements are not deployed |
| The app has only its two default `amplify.app` domains | `neuralens.afras.dev` is not attached to Amplify |
| That address answers with `Server: Vercel` | It cannot be submitted as the Amplify deployment |

To move the address (needs the owner's approval, changes live DNS): run
`aws amplifygen3 domain add neuralens.afras.dev -e production --dns-type manual`, put the records it prints at the DNS
provider in place of the current ones, then run
`aws amplifygen3 domain verify neuralens.afras.dev --watch --timeout 10m`.

After the owner approved it, `aws amplifygen3 deploy --region ap-south-1 --logs` deployed the working tree to preview
(`8mref8opn5`, no new migrations). All 24 browser tests passed against that address. Output:
[evidence/2026-12-24-deploy-preview-release.txt](evidence/2026-12-24-deploy-preview-release.txt).

With the owner's approval, `aws amplifygen3 deploy -e production --region ap-south-1 --logs` then deployed the same
build to production (`73iv0ow2u6`, no new migrations), and all 24 browser tests passed against it. Output:
[evidence/2026-12-24-deploy-production-release.txt](evidence/2026-12-24-deploy-production-release.txt).
