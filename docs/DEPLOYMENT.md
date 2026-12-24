# Deployment

| Environment | State on 2026-12-23 | URL |
|---|---|---|
| preview | Deployed 2026-12-24 (8mref8opn5) with the release changes, backend ready, no new migrations | https://preview-yvw3--neuralens-ys3ra4.amplify.app |
| production | Deployed 2026-12-24 (73iv0ow2u6) with the release changes and the owner's approval, no new migrations | https://neuralens-ys3ra4.amplify.app |

`neuralens.afras.dev` is served by
Vercel, not by this app.

App `neuralens`, Region `ap-south-1`. Backends are not offered in `ap-southeast-1`.

## Prerequisites

AWS CLI 2.43.0 or later, AWS credentials, Node.js 22.12 or later, Docker for local backend work.

## Local development

```powershell
aws amplifygen3 local run
```

This starts the database, sign-in and a local mail catcher, then the dev server. Accounts appear only when the app
is started this way or built with `AMPLIFY_BACKEND_URL` and `AMPLIFY_BACKEND_PUBLISHABLE_KEY`.

## Preview

```powershell
aws amplifygen3 deploy --region ap-south-1
```

It uploads the working tree (minus `.gitignore` and `.amplifyignore` paths), applies pending migrations and builds.

## Production

Needs the owner's approval each time.

```powershell
aws amplifygen3 deploy -e production --region ap-south-1
```

Production has its own database and users; nothing is copied from preview. Afterwards, check that the URL answers
without credentials and that the lessons work.

## Rollback

```powershell
aws amplifygen3 rollback -e production --region ap-south-1
```

A web rollback does not roll back the database. There are no down migrations: fix forward with a new file.

## Git

Automatic deploys from GitHub are not connected. Deployments are uploads from the working tree.

## Evidence

`evidence/2026-12-23-deploy-preview.txt`, `-preview-checks.txt`, `-access-check-preview.txt`,
`-deploy-production.txt` and `-production-checks.txt`.

Both deployments uploaded the working tree before the changes were committed to Git.
