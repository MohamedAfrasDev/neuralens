# NeuraLens: seeing the brain behind everyday habits, on AWS Amplify for an estimated $0 a month

"You scroll for an hour. What is your brain doing?" It is an easy question to answer badly. Popular explanations jump
from one study to "your phone is rewiring your brain". NeuraLens tries to do better: show which parts of the brain an
everyday activity involves, say what research can and cannot tell us, and let people try things for themselves.

**Try it, no sign-up needed:** https://neuralens-ys3ra4.amplify.app
**Code:** https://github.com/MohamedAfrasDev/neuralens

## What you can do

- **Explore a 3D brain** by region or by function, with cross-sections.
- **Follow four situations**, such as doomscrolling and sleep loss, step by step.
- **Browse the Lifestyle Lab**: moving, eating, sleeping, relaxing, learning, connecting and focusing. Follow a
  nutrient from plate to brain, play through a 24-hour day, and compare two routines.
- **Try five short experiments** on reaction time, attention, spatial memory, task switching and interruption.

It is for learning, not for medical advice. The colours show which areas are being discussed, not measured brain
activity.

## How it is built

The app is Next.js, React and Three.js, hosted with **AWS Amplify Gen 3** in the Mumbai region (ap-south-1). Almost
everything runs in the browser. The brain model is a static file, the lessons are static content, and plans, records
and experiment scores stay on your own device.

There is one small backend for people who want an account: Amplify Gen 3's email sign-in and a managed PostgreSQL
database with row-level security. It stores which lessons you explored and the comparisons you choose to save. Scores
and journal entries are never sent.

```
Browser ── Amplify hosting (static page, brain model)
   └── optional account only: sign-in ── Data API ── PostgreSQL (row-level security)
```

## Building with an AI agent

I used Claude Code, an AI coding agent, which wrote code for the project. The app existed before the AWS work. For
hosting, the database migration, accounts and deployment, the agent used the official `aws-amplify` skill from the
**AWS Agent Toolkit**:

```
aws agent-toolkit add-skill --skill-name aws-amplify --agent claude-code --region us-east-1
```

The skill steered the work towards Gen 3 (`amplify.jsonc` and `aws amplifygen3`), a local stack before any cloud
deployment, preview before production, and my approval before anything reached production. The repository records
what the skill was and was not used for.

## Three things that went wrong

**Line endings broke a deployment.** Git on Windows rewrote an already-applied database migration with Windows line
endings. The SQL was identical, but the checksum was not, and the deployment was refused. A `.gitattributes` rule and
a test now protect the file. No database change was needed.

**The brain looked torn.** Each area in the model is a thin, open surface. Inside a see-through brain, highlighted
areas looked like loose scraps of paper. Outer areas are now drawn as tinted glass on the whole brain, and areas
inside use closed shapes. The cerebellum is still pitted; I did not invent geometry to hide that.

**Some devices cannot show 3D.** Without WebGL the centre of the app used to be empty. It now shows illustrations
rendered from the same model, or a words-only version.

## Checking the content

A claim register lists 96 scientific statements and their sources. They were compared with abstracts and guidance
pages, not full papers, and two rest on titles alone. **No neuroscientist or nutrition expert has reviewed them
yet.** That is the biggest gap, and I would rather say so.

The release passed 152 unit tests and 15 browser tests on the live site, including an automated accessibility scan
with one documented exception. Screen readers, Safari, Firefox and real phones have not been tested.

## What it costs

**Expected cost: $0 a month on the Amplify Basic plan.** This is an estimate from
[published pricing](https://aws.amazon.com/amplify/pricing/), read on 23 December 2026. I have not seen a bill, and I
have not confirmed the account's plan in the console.

| Resource | Monthly allowance | What it means here |
|---|---|---|
| Data transfer | 100 GB | A first visit is about 4.8 MB, so roughly 20,000 first visits (10,000 with cross-sections) |
| CDN requests | 1 million | Assuming 25 to 40 a visit, 25,000 to 40,000 visits |
| Compute, including builds | 5 vCPU-hours, 400 GB-hours | A build takes under a minute and the page is static |
| Backend compute | 100 BCU-hours | 0.95 used this month, as of 24 December |
| Database storage | 1 GB | A full account is well under 100 KB |
| Sign-in emails | 100 a day | One per sign-up or password reset |

The download sizes were measured on preview. No paid plan, custom domain or extra service was added. CloudWatch logs
may be billed separately and are not estimated. At a Basic limit there is no surprise overage charge: delivery stops
or the backend pauses until the allowance resets.

The main design choice behind that number is simple: keep the page static and the data on the device, and call the
backend only when someone asks for it.

## What's next

Expert review of the content comes first, then testing with screen readers and real phones.

---

*Brain geometry derives from [Brain for Blender](https://brainder.org/brain-for-blender/) by A. Winkler,
CC BY-SA 3.0.*
