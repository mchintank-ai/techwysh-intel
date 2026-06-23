# Techwysh Intel — O&G Market Intelligence Dashboard (Free Version)

Uses **Google Gemini API** — completely free, no credit card needed.
Free tier: 1,500 requests/day — plenty for team daily use.

---

## Step 1 — Get your FREE Gemini API Key

1. Go to: https://aistudio.google.com/app/apikey
2. Sign in with your Google account
3. Click **"Create API Key"**
4. Copy the key — save it somewhere safe

---

## Step 2 — Create a GitHub account (if you don't have one)

1. Go to https://github.com
2. Sign up free → verify email

---

## Step 3 — Upload project to GitHub

1. Go to https://github.com/new
2. Name it: techwysh-intel → click "Create repository"
3. Click "uploading an existing file"
4. Drag ALL files and folders from this unzipped folder into the page
5. Click "Commit changes"

---

## Step 4 — Deploy on Vercel (free hosting)

1. Go to https://vercel.com → Sign up with GitHub
2. Click "Add New Project" → Import "techwysh-intel"
3. Under "Environment Variables" add:
   - Name:  GEMINI_API_KEY
   - Value: (paste your key from Step 1)
4. Click "Deploy" → wait 2 minutes

---

## Step 5 — Share with your team

Vercel gives you a URL like: https://techwysh-intel.vercel.app
Share this link — anyone can open it, no install needed.

---

## Cost summary

| Service        | Cost |
|----------------|------|
| GitHub         | Free |
| Vercel hosting | Free |
| Gemini API     | Free (1,500 req/day) |

**Total: $0/month**

When you're ready to upgrade to Claude (better quality), just swap the
GEMINI_API_KEY for ANTHROPIC_API_KEY and deploy the paid version.
