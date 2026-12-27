# CloudWise — Zero-Cost Deployment Guide (Neon + GitHub + Vercel)

Follow these steps to deploy CloudWise completely **free** with **no credit card**.

## 1. Create a Free Neon PostgreSQL Database
1. Sign in to [neon.tech](https://neon.tech) using your college email (no card required).
2. Create a new project named `cloudwise`.
3. Copy **two** connection strings from the Connection Details panel:
   - **Pooled connection** (contains `-pooler`) → use for `DATABASE_URL`
   - **Direct connection** (no `-pooler`) → use for `DIRECT_URL`

## 2. Push Schema & Seed Locally (Optional)
```bash
cp .env.example .env
# Paste DATABASE_URL, DIRECT_URL, and your ROLL_NO into .env
npx prisma db push
npm run db:seed
```

## 3. Push to a Public GitHub Repository
```bash
git init
git add .
git commit -m "feat: complete CloudWise Problem 2 implementation"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO>.git
git push -u origin main
```

## 4. Deploy on Vercel (Hobby Free Tier)
1. Sign in to [vercel.com](https://vercel.com) with GitHub (no card required).
2. Click **Add New → Project** and import your `cloudwise` repository.
3. Add Environment Variables under **Settings → Environment Variables**:
   - `DATABASE_URL` = your Neon pooled URL
   - `DIRECT_URL` = your Neon direct URL
   - `ROLL_NO` = your actual university roll number
   - *(Optional)* `HF_API_TOKEN` = free Hugging Face token
4. Click **Deploy**. Vercel runs `prisma generate && next build` automatically.
5. Run schema push against production Neon DB if you haven't already: `npx prisma db push`.

## 5. Verify Mandatory Endpoints
- Open `https://<your-app>.vercel.app/health` → confirm `{ "roll_no": "...", "problem": 2, "commit": "..." }`
- Open `https://<your-app>.vercel.app/api/health` → confirm identical JSON
- Save a test scenario on `/workload` → confirm `/scenario/<id>` opens and survives refresh
- **Reminder:** Do NOT push or redeploy after the hour-48 deadline, and open your app once every few days so Neon stays warm during evaluation.
