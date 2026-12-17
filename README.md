<<<<<<< HEAD
# JEWELAI — Production-Ready AI Jewelry Virtual Try-On Platform

JEWELAI is a full-stack virtual try-on SaaS web application specifically engineered for luxury Indian and global jewelry e-commerce. It uses Gemini image models to synthesize photorealistic images of a target model wearing an uploaded jewelry piece while preserving model identity and strict jewelry product fidelity across 7 distinct categories.

---

## 💎 Features

- **Model Identity Lock**: Strict prompt and vision alignment guarantees that facial structure, eye geometry, lips, skin tone, hair, and posture are preserved without model drift.
- **Jewelry Product Fidelity**: Faithfully preserves metal finish, gemstones, pendant geometry, dangling beads, chains, and craftsmanship.
- **7 Mandatory Categories Supported**:
  1. **Earrings** (Drops, studs, hoops, cuffs)
  2. **Necklaces & Pendants** (Chokers, haar, chains, collar necklaces)
  3. **Bracelets & Wristwear** (Kadas, bangles, charm bracelets)
  4. **Jhumkas** (Traditional bell-shaped dome drops)
  5. **Payal / Anklets** (Anklet chains, ghungroos)
  6. **Maang Tikka** (Forehead centerpieces, matha patti)
  7. **Haath Phool** (Hand harness connecting wrist to rings)
- **4 Editorial Background Environments**: Studio, Luxury, Minimal, Outdoor.
- **Multi-Ratio & Quality Targets**: 4:5, 1:1, 3:4, 16:9 output with 2K Ultra HD export.
- **Dual Drag-and-Drop Upload Zones**: File signature (magic byte) inspection, dimension verification, and image corruption protection.
- **Before / After Comparison Slider**: Interactive split comparison with mobile-responsive view.
- **History & Export Manager**: Local + remote persistent history with sanitized download naming (`jewelai-{category}-{date}.webp`).
- **Security & Rate Limiting**: Helmet, strict CORS, rate limiters, request ID tracking, zero frontend secrets exposure.

---

## 🏗️ Architecture

```text
jewelai/
├── backend/
│   ├── src/
│   │   ├── config/          # Zod environment validation
│   │   ├── constants/       # Centralized 7 jewelry categories
│   │   ├── controllers/     # TryOn generation & validation controllers
│   │   ├── middleware/      # Rate limiting, upload, error handler
│   │   ├── prompts/         # Base prompt, category placements, prompt builder
│   │   ├── routes/          # API endpoints (/generate, /history, /validate)
│   │   ├── services/        # GeminiImageProvider & TryOnService
│   │   ├── storage/         # StorageProvider (Local, Supabase, S3)
│   │   ├── types/           # TypeScript interfaces & types
│   │   ├── utils/           # Structured Pino logger, magic bytes, errors
│   │   ├── app.ts           # Express application setup
│   │   └── server.ts        # Server entry point
│   ├── tests/               # Vitest unit & integration test suite
│   ├── Dockerfile
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── app/                 # Next.js App Router (layout, page, globals.css)
│   ├── components/
│   │   ├── ai-tryon/        # CategorySelector, GenerationSettings, LiveProgress
│   │   ├── layout/          # Header, Hero, SettingsModal
│   │   ├── result/          # ResultSection, ComparisonSlider, HistoryModal
│   │   ├── ui/              # Button, Card, Badge, Modal dialog
│   │   └── upload/          # ImageUploader drag-and-drop
│   ├── constants/           # Frontend category & option definitions
│   ├── lib/                 # Utility helpers (cn, formatBytes, download naming)
│   ├── services/            # API client with offline resilience
│   ├── types/               # Shared frontend types
│   ├── validators/          # Client-side image dimension & MIME validator
│   ├── Dockerfile
│   ├── package.json
│   └── tailwind.config.ts
├── docker-compose.yml
├── README.md
└── package.json
```

---

## 🚀 Quickstart Guide

### 1. Prerequisites
- Node.js >= 18.0.0
- npm >= 9.0.0
- Gemini API Key

### 2. Backend Setup

```bash
cd backend
npm install
```

Create `backend/.env`:

```env
NODE_ENV=development
PORT=4000
CLIENT_URL=http://localhost:3000

# Gemini AI Image Configuration
GEMINI_API_KEY=YOUR_GEMINI_API_KEY
GEMINI_IMAGE_MODEL=gemini-2.5-flash

# Storage (local | supabase | s3)
STORAGE_PROVIDER=local

# Rate Limiting
GENERAL_RATE_LIMIT_WINDOW_MS=900000
GENERAL_RATE_LIMIT_MAX=100
AI_RATE_LIMIT_WINDOW_MS=600000
AI_RATE_LIMIT_MAX=20

# Upload constraints
MAX_UPLOAD_MB=8
```

Run tests and start the backend:

```bash
# Run unit & integration tests
npm test

# Build TypeScript
npm run build

# Start dev server
npm run dev
```

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🐳 Docker Deployment

To launch the full stack with Docker Compose:

```bash
export GEMINI_API_KEY="your-gemini-key"
docker compose up --build
```

- Frontend available at: `http://localhost:3000`
- Backend API available at: `http://localhost:4000`

---

## 🧪 Testing

Run backend tests:

```bash
cd backend
npm test
```

Suite covers:
- Magic byte validation (JPEG, PNG, WebP vs invalid files).
- Dimension and corrupted image rejection.
- All 7 jewelry category prompt placement instructions.
- API endpoints and error handlers.

---

## 🔒 Security Highlights

1. **Zero Secret Leakage**: The Gemini API key is strictly maintained on the backend. No `NEXT_PUBLIC_` secrets are exposed.
2. **Magic Byte Verification**: File payloads are verified at byte-level before decompression to prevent arbitrary upload exploits.
3. **UUID Naming**: Original client filenames are sanitized and replaced with cryptographically secure UUID keys.
4. **Rate Limiting**: AI generation endpoints are rate-limited to avoid abuse and denial of service.
=======
# AI-Virtual-Jewelry-Try-On
>>>>>>> d0c715f3e8c9f8700934e3a3691976521935f640


## Cloudflare text-to-image

Text to Image uses Cloudflare Workers AI FLUX Schnell. The Studio opens on Upload Model (2 Imgs).
Set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in `backend/.env`
(or in the hosting service environment), then restart the backend. The token
needs Workers AI access for the configured account. Keep it server-side.

Upload Model (2 Imgs) uses Cloudflare FLUX.2 Klein 9B when
`TRYON_IMAGE_PROVIDER=cloudflare`. It sends the existing prompt unchanged plus
the model and jewelry references, in that order. Reference copies are resized
below 512 pixels per side for Cloudflare; originals are preserved. Output sizes
are 1024x1024, 768x1024, 1024x1280, or 1536x864 according to aspect ratio,
not native 2K/4K despite the unchanged prompt quality target. This path does not
call the optional Gemini anatomical pre-check; local upload validation remains.
Set `TRYON_IMAGE_PROVIDER=gemini` and restart to restore the original path.
Product-only mode, photoshoots, and video retain their existing providers.
FLUX Schnell remains text-only; Klein 9B handles the two-reference workflow.
The authenticated `POST /api/text-to-image/generate` endpoint accepts
`{"prompt":"your image description"}`, checks membership and credits,
and records one credit after successful generation and upload.

From `backend`, run `npm run test:cloudflare` for a live provider test.
It writes `test-output/cloudflare-sample.jpg` (or `.png`); this consumes
Cloudflare usage but does not debit an application user's credits.
Run `npm run test:local` for regression tests using mock data without connecting
to the configured database.

Test two references without deducting application credits: from `backend`, run
`npx tsx scripts/test-cloudflare-tryon.ts <model-file> <jewelry-file>`. This calls
Cloudflare and consumes provider usage; output is written under `test-output`.


## Render and Supabase keep-alive

`.github/workflows/keep-alive.yml` runs at minutes 03, 13, 23, 33, 43, and 53
of every hour (UTC). It calls `/api/health?check=database` on Render.
The optional database probe executes a read-only `SELECT 1` through the existing
Prisma connection, so the request checks both Render and Supabase. Normal
`/api/health` requests retain their previous response and do not query the database.
Repeated database probes are briefly cached, and database failures return 503
without exposing connection details. No user data, credits, or AI providers are touched.

Activation:
1. Deploy the updated backend to Render with its existing Supabase `DATABASE_URL`.
2. Push the workflow to the GitHub repository's default branch.
3. If needed, set the repository Actions variable `RENDER_HEALTH_URL` to the full
   backend health URL, without query parameters. The workflow defaults to
   `https://ai-virtual-jewelry-try-on.onrender.com/api/health`.
4. Open GitHub Actions, select **Render and Supabase health check**, and use
   **Run workflow** to verify the first run. Confirm both status and database are `ok`.

No Cloudflare or Supabase keys belong in this workflow. GitHub scheduling is
best effort and can be delayed; public repositories can have schedules disabled
after 60 days without repository activity. This does not guarantee continuous
uptime or resume an already-paused Supabase project; restore that in Supabase first.
The job is not active merely because the workflow exists locally.
