# Cost estimate

**Expected: $0 a month on the Amplify Basic plan.** This is an estimate from published allowances, not a bill.
Actual usage and billing have not been observed. Basic is the default for an account that has not subscribed to a
paid plan; the account's plan was not independently checked in the console.

Source, read 2026-12-23: https://aws.amazon.com/amplify/pricing/

## Measured download per visit (preview, compressed)

| Visit | Size |
|---|---|
| Page, scripts and brain model | about 4.8 MB |
| The same, plus cross-sections | about 10 MB |
| Every public file, uncompressed | 47.3 MB |

## Against the allowances

| Resource | Monthly allowance | Estimate |
|---|---|---|
| Data transfer | 100 GB | about 20,000 first visits, or 10,000 with cross-sections; fewer for people who isolate many regions |
| CDN requests | 1 million | at about 25 to 40 a visit (assumed), 25,000 to 40,000 visits |
| Compute, including builds | 5 vCPU-hours, 400 GB-hours | a build took 26 s; the page is static |
| Backend compute | 100 BCU-hours | used only by account users |
| Database storage | 1 GB | an account with 20 comparisons is well under 100 KB of rows |
| Auth emails | 100 a day | one per sign-up or reset |

## Lifestyle Lab, 2026-12-23

It adds no paid resource. A first visit to the Lifestyle home downloaded 4.5 MB on preview, about the same as before.
Three preview deployments were made, of which two built (28 s and 17 s). Two production
deployments followed (33 s and 14 s builds). Backend use this month was 0.26 BCU-hours of
100 when read before the last deployments. No bill has been seen.

## Assumptions and risks

- Low traffic: a competition demo.
- Basic has no overage billing. At a limit, delivery stops or the backend pauses until reset; a paused backend may
  need `aws amplifygen3 backend resume`.
- The documentation says Basic backends pause after 7 idle days; the pricing page describes idle behaviour
  differently. Check before judging.
- CloudWatch log groups are created for the app and database logs are enabled. Their charges, if any, are billed by
  CloudWatch and were not estimated.
- No paid plan, custom domain or other AWS service was added.
