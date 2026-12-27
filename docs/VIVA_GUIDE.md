# CloudWise — Viva Preparation Guide (3-Minute Evaluation)

This short guide helps you explain any file, formula, or live change calmly during your hackathon viva.

## 1. Key Files to Know

| File | What it does |
| --- | --- |
| `src/config/cloudConfig.ts` | **Single source of truth** for ALL system parameters (`70%`, `1`, `1 hr`, `720 hrs`) and ABES Cloud rate card prices. If the evaluator asks for a live parameter change, **edit this file only**. |
| `src/calculations/elasticitySimulator.ts` | Implements `ceil(rps / (capacity × 0.70))`, minimum 1 instance, 1-hour scale-up delay, SLA breach detection, and over-provisioning waste %. |
| `src/calculations/costCalculator.ts` | Calculates all 5 mandatory options + Mixed Reserved/On-Demand optimizer + calls elasticity, break-even, and recommendation modules. |
| `src/calculations/recommendationEngine.ts` | Transparent rule catalog (`S1`–`S6` for Service Model, `D1`–`D6` for Deployment Model) rendered on `/how-we-decide`. |
| `src/calculations/breakEvenAnalyzer.ts` | Computes cumulative 0..48 month TCO for On-Premise vs every cloud option. |
| `prisma/schema.prisma` | Normalized Neon PostgreSQL database schema (`Scenario`, `WorkloadInput`, `Recommendation`, `CostBreakdown`, `SimulationResult`). |
| `src/services/scenarioService.ts` | All database CRUD logic using Prisma ORM. |
| `src/app/api/estimate/route.ts` | REST API `POST /api/estimate` with Zod validation. |
| `src/app/health/route.ts` & `src/app/api/health/route.ts` | Mandatory health check returning `{ roll_no, problem: 2, commit }`. |

## 2. Live Parameter Change Demo (Common Viva Task)

If the evaluator says: *"Change target utilisation from 70% to 80% (or scale-up delay to 2 hours) and redeploy."*

1. Open `src/config/cloudConfig.ts`.
2. Change `targetUtilisation: 0.7` → `0.8` (or `scaleUpDelayHours: 1` → `2`).
3. Commit and push to GitHub (Vercel auto-redeploys in ~45 seconds).
4. Refresh `/simulator` or `/cost-comparison` — every number, chart, API response, and PDF export updates automatically!

## 3. Quick Viva Q&A

- **Q: Why is there a 1-hour SLA breach in the simulator?**  
  A: In real clouds, new VMs need time to boot, pass health checks, and register with load balancers. When traffic jumps at hour `h`, instances requested at `h` only start serving at `h + 1`, leaving a capacity deficit during hour `h`.
- **Q: How does the Mixed Plan bonus find the cheapest mix?**  
  A: For each VM tier (Small/Medium/Large), `evaluateVmTier()` tests every integer number of reserved instances `r` from `0` to `peakInstances`. It charges `r` VMs at 40% off for all 720 hours, and bills any excess demand above `r` at the hourly on-demand rate, selecting the global minimum.
- **Q: What happens if 800 students use CloudWise at once?**  
  A: Static UI assets load from Vercel's CDN. The bottleneck is database connections on Neon Free Tier. Pooling via `DATABASE_URL` (`-pooler`) plus stateless serverless scaling handles bursts safely.
- **Q: Where is data stored if Vercel restarts?**  
  A: Nothing critical is stored on Vercel's disk or RAM. Saved scenarios live permanently in Neon PostgreSQL via Prisma ORM.
