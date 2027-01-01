# ReportSaathi — AI-Powered Medical Lab Report Explainer

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-0d9488?style=for-the-badge)](https://report-saathi-teal.vercel.app/)
[![GitHub Repo](https://img.shields.io/badge/Source-GitHub-181717?style=for-the-badge&logo=github)](https://github.com/ansh1789/ReportSaathi)

> **Live Demo:** [https://report-saathi-teal.vercel.app/](https://report-saathi-teal.vercel.app/) *(Click **Try Fictional Demo Account**. Free-tier Render backends may take ~30–50 seconds to wake up on the first request. Custom file uploads are disabled publicly to prevent accidental upload of real patient records — use the 6 built-in synthetic sample reports instead.)*

> **Educational Demonstration Disclaimer:** ReportSaathi is an educational demonstration project. It does not provide medical diagnosis or treatment advice. Consult a qualified healthcare professional for interpretation of medical reports. All demo accounts and sample laboratory reports in this repository are fictional and synthetic.

---

## 1. Project Introduction

**ReportSaathi** is a final-year engineering academic project and full-stack portfolio demonstration built as three decoupled services (**React + Vite**, **Node.js + Express + MongoDB Atlas**, and **Python + FastAPI**). It helps a demo user upload synthetic laboratory reports, extract structured measurements, evaluate them deterministically against each report's **printed** reference ranges, understand the results in **simple English or Hindi (Devanagari)** via Google Gemini, manually correct OCR mistakes, and compare results across dates.

## Screenshots

| Landing Page & Live Service Health | Patient Dashboard |
| :---: | :---: |
| ![Landing Page](docs/screenshots/landing.png) | ![Patient Dashboard](docs/screenshots/dashboard.png) |
| **Privacy-Safe Synthetic Report Analyzer** | **Report Details & Hindi AI Explanation** |
| ![Analyze Report](docs/screenshots/analyze-report.png) | ![Report Details and Hindi Explanation](docs/screenshots/report-details-hi.png) |

**Side-by-Side Comparison & Shaded Reference-Range Trend Chart**
![Compare Reports and Trends](docs/screenshots/compare-trends.png)

## 2. Problem Statement

Patients frequently receive laboratory reports filled with medical abbreviations, decimal numbers, units, and reference ranges that are difficult to read and track over time. Existing generic chat tools risk hallucinating reference ranges, misclassifying boundary values, or giving unsafe diagnostic advice.

## 3. Objectives

- Build a **real end-to-end document extraction pipeline** for both digital PDFs (`PyMuPDF`) and scanned PDFs/images (`Tesseract OCR`).
- Keep numerical classification **100% deterministic** (`LOW`, `NORMAL`, `HIGH`, `NEEDS_REVIEW`) in backend code using only the reference ranges printed on the uploaded report.
- Provide calm, non-diagnostic **English and Hindi** explanations plus **doctor discussion questions** using Google Gemini strictly through the backend.
- Allow **manual correction** of extraction errors with full audit snapshots, instant re-evaluation, and stale-explanation tracking.
- Support **unit-safe historical comparison** and trend visualization without silently converting incompatible units.

## 4. Features

- **Authentication & Demo Mode:** Email/password registration & login (`bcrypt` + JWT), rate-limiting, protected routes, strict user-scoped report authorization, and an env-gated one-click Demo Login (`ENABLE_DEMO_MODE=true`).
- **Patient Dashboard:** Live MongoDB totals (`Total Reports`, `LOW`, `NORMAL`, `HIGH`, `NEEDS_REVIEW`), recent reports, and activity feed.
- **Report Upload & Extraction:** Drag-and-drop PDF/PNG/JPG uploader with extension, MIME, magic-byte, and 10 MB size checks; automatic PyMuPDF → Tesseract OCR fallback; ephemeral temp-file cleanup.
- **Deterministic Evaluation (`rangeEvaluator.js`):** Evaluates intervals (`min - max`), en-dashes, `<`, `<=`, `>`, `>=` and flags missing, invalid, reversed, multi-gender, or qualitative ranges as `NEEDS_REVIEW`.
- **Manual Correction Loop:** Edit, add, or delete rows inline; keeps `originalExtracted` snapshots, increments `correctionCount`, re-runs deterministic evaluation, and marks cached AI explanations as stale.
- **Bilingual AI Explanations (`geminiService.js`):** Generates structured JSON explanations in **English** and **Hindi (`Noto Sans Devanagari`)**, medical glossary terms, and copyable doctor discussion questions — cached in MongoDB with graceful error handling (`429`, `502`, `503`, `504`).
- **Report History:** Search, category filter, summary badges, view, edit, and delete with confirmation modal.
- **Unit-Safe Comparison & Trends (`comparator.js`):** Matches tests strictly by `canonicalKey`, skips incompatible units (`mg/dL` vs `mmol/L`) with explicit warnings, lists unmatched tests, and plots single-unit Recharts trend graphs (lazy-loaded).

## 5. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend (`client/`)** | React 18, Vite 6, JavaScript, Tailwind CSS 3, React Router DOM 7, Axios, Recharts, Lucide React, `Noto Sans Devanagari` |
| **Backend (`server/`)** | Node.js (ESM), Express 4, MongoDB Atlas, Mongoose 8, JWT (`jsonwebtoken`), `bcrypt`, Multer, `express-rate-limit`, `@google/genai` |
| **Document Service (`doc-service/`)** | Python 3.10+ (tested on 3.14), FastAPI, Uvicorn, PyMuPDF (`pymupdf`), Tesseract OCR (`pytesseract`), Pillow |
| **AI** | Google Gemini API (backend-only, structured JSON schema output, configurable via `GEMINI_MODEL`) |

## 6. System Architecture Diagram

```mermaid
flowchart LR
    subgraph Client["React + Vite Frontend (:5173)"]
        UI["Pages, Sidebar, Header, Footer<br/>Recharts + EN/HI Toggle + Demo Banner"]
    end

    subgraph Server["Node.js + Express Backend (:5000)"]
        API["REST API + JWT & bcrypt Auth"]
        Upload["Multer Validator & Temp Cleanup"]
        Norm["normalizer.js + testCatalog.js"]
        Eval["rangeEvaluator.js (Deterministic)"]
        Comp["comparator.js (Unit-Safe Diff)"]
        AI["geminiService.js (Structured JSON)"]
    end

    subgraph DocSvc["Python FastAPI Doc-Service (:8000)"]
        Sec["X-Internal-Key Check"]
        PDF["PyMuPDF (Digital PDF)"]
        OCR["Pillow Preprocess + Tesseract OCR"]
        Parser["lab_parser.py"]
    end

    DB[("MongoDB Atlas<br/>(reportsaathi)")]
    Gemini["Google Gemini API"]

    UI -- "REST / JSON + JWT" --> API
    API --> Upload
    Upload -- "Multipart + X-Internal-Key" --> Sec
    Sec --> PDF
    Sec --> OCR
    PDF --> Parser
    OCR --> Parser
    Parser -- "Structured Rows + Confidence" --> Norm
    Norm --> Eval
    Eval --> DB
    API --> Comp
    Comp --> DB
    API --> AI
    AI -- "HTTPS (Server-Side Only)" --> Gemini
    AI --> DB
```

**Strict Service Boundaries:**
- React **never** calls FastAPI (`:8000`) or Gemini directly.
- Express owns auth, MongoDB Atlas, validation, deterministic evaluation, comparison math, and Gemini integration.
- FastAPI performs document extraction only and requires the shared `X-Internal-Key` header.

## 7. Folder Structure

```text
REPORT-SAATHI/
├── client/                  # React + Vite frontend (:5173)
│   ├── src/api/             # axiosClient, authApi, reportApi, comparisonApi
│   ├── src/components/      # layout/, common/, reports/, charts/
│   ├── src/context/         # AuthContext, LanguageContext
│   ├── src/pages/           # Landing, Login, Register, Dashboard, Upload, ReportDetails, History, Compare, NotFound
│   ├── src/styles/          # Tailwind + Devanagari font utilities
│   └── src/utils/           # constants.js, formatters.js
├── server/                  # Express + Mongoose backend (:5000)
│   ├── src/config/          # env.js, db.js, testCatalog.js
│   ├── src/controllers/     # health, auth, report, explanation, comparison
│   ├── src/middleware/      # authMiddleware, uploadMiddleware, rateLimiters
│   ├── src/models/          # User.js, Report.js
│   ├── src/routes/          # health, auth, report, comparison
│   ├── src/services/        # docServiceClient, normalizer, rangeEvaluator, comparator, geminiService
│   ├── src/scripts/         # seedDemoData.js
│   ├── tests/               # normalizer, rangeEvaluator, geminiService, comparator (node:test)
│   └── uploads-tmp/         # Ephemeral Multer folder (gitignored)
├── doc-service/             # Python FastAPI extraction service (:8000)
│   └── app/                 # main.py, config.py, security.py, schemas.py, extractors/
├── sample-data/             # Synthetic report generator & expected ground-truth JSONs
│   ├── generate_samples.py
│   └── expected/
├── .gitignore
└── README.md
```

## 8. Database Schema Overview

- **`User`:** `name`, unique lowercase `email`, `passwordHash` (`select: false`), `preferredLanguage` (`"en" | "hi"`), `isDemo`, `lastLoginAt`, `timestamps`.
- **`Report`:**
  - Ownership & metadata: `userId` (indexed), `title`, `category`, `labName`, `reportDate`, `uploadedAt`, `isDemoData`, `reviewStatus` (`"NEEDS_REVIEW" | "REVIEWED"`).
  - Source & extraction tracking: `sourceFile` (`originalName`, `mimeType`, `sizeBytes`, `pageCount`, `extractionMethod`), `extractionMeta` (`overallConfidence`, `warnings`, `rawTextPreview`, `extractedAt`).
  - `summaryCounts`: `{ low, normal, high, needsReview, total }` (auto-recalculated on save).
  - `results[]`: embedded rows with `canonicalKey`, `rawTestName`, `displayTestName`, `valueRaw`, `valueNumeric`, `unitRaw`, `unitNormalized`, `referenceRangeRaw`, `referenceLow`, `referenceHigh`, `rangeOperator`, `evaluationStatus` (`LOW | NORMAL | HIGH | NEEDS_REVIEW`), `evaluationReason`, `confidence`, `needsManualCheck`, `manuallyCorrected`, `correctedAt`, and `originalExtracted` snapshot.
  - AI cache & staleness: `explanations.en`, `explanations.hi`, `explanationsStale`, `lastCorrectedAt`, `correctionCount`.

## 9. API Endpoint Documentation

### Express Backend (`http://localhost:5000/api`)

| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | No | Separate health statuses for Express, MongoDB Atlas, and FastAPI |
| `POST` | `/api/auth/register` | No | Register user (`bcrypt` + JWT) |
| `POST` | `/api/auth/login` | No | Login with email/password |
| `POST` | `/api/auth/demo-login` | No | Env-gated login for seeded fictional demo user |
| `GET` | `/api/auth/me` | JWT | Current user profile |
| `PATCH` | `/api/auth/preferences` | JWT | Update `preferredLanguage` (`en` / `hi`) |
| `POST` | `/api/auth/logout` | JWT | Sign-out acknowledgment |
| `GET` | `/api/reports/dashboard-summary` | JWT | Totals, recent reports, and recent activity |
| `POST` | `/api/reports/upload` | JWT | Multipart upload → FastAPI → deterministic evaluation → Atlas |
| `GET` | `/api/reports` | JWT | List user's reports (`search`, `category`, `reviewStatus`, pagination) |
| `GET` | `/api/reports/:id` | JWT | Single report (owner only — `403` for other users) |
| `PATCH` | `/api/reports/:id/results` | JWT | Manual corrections + re-evaluation + stale flag |
| `POST` | `/api/reports/:id/confirm-review` | JWT | Mark report `REVIEWED` |
| `POST` | `/api/reports/:id/explain` | JWT | Cached/fresh Gemini EN or HI explanation + doctor questions |
| `DELETE` | `/api/reports/:id` | JWT | Delete report (owner only) |
| `GET` | `/api/compare/reports?reportA=&reportB=` | JWT | Unit-safe side-by-side comparison |
| `GET` | `/api/compare/metrics` | JWT | Available `(canonicalKey, unit)` metrics for trends |
| `GET` | `/api/compare/trends/:canonicalKey?unit=` | JWT | Unit-isolated chronological Recharts series |

### FastAPI Doc-Service (`http://localhost:8000`)

| Method | Endpoint | Auth | Purpose |
| :--- | :--- | :---: | :--- |
| `GET` | `/health` | No | Checks FastAPI, PyMuPDF, and Tesseract OCR binary |
| `POST` | `/internal/extract` | `X-Internal-Key` | Extracts structured lab rows from PDF/PNG/JPG |

## 10. Installation Instructions

1. Clone the repository:
   ```powershell
   git clone <your-repo-url>
   cd REPORT-SAATHI
   ```
2. Install Express dependencies:
   ```powershell
   npm --prefix server install
   ```
3. Install React dependencies:
   ```powershell
   npm --prefix client install
   ```
4. Create Python virtual environment and install FastAPI dependencies:
   ```powershell
   python -m venv doc-service\.venv
   doc-service\.venv\Scripts\python.exe -m pip install -r doc-service\requirements.txt
   ```

## 11. Windows Setup Instructions

- **Python path tip:** If the Microsoft Store `python.exe` stub shadows your real Python installation, invoke the full interpreter path (e.g., `C:\Users\<you>\AppData\Local\Programs\Python\Python314\python.exe -m venv doc-service\.venv`).
- **Tesseract OCR:**
  ```powershell
  winget install UB-Mannheim.TesseractOCR
  ```
  If `tesseract --version` is not recognized in PowerShell, set `TESSERACT_CMD=C:\Program Files\Tesseract-OCR\tesseract.exe` in `doc-service/.env` (ReportSaathi also checks default Windows install folders automatically).
- **Windows Node.js SRV DNS note:** On some Windows setups, Node's c-ares resolver defaults to `127.0.0.1` and causes `querySrv ECONNREFUSED` for MongoDB Atlas `mongodb+srv://` URIs. `server/src/config/db.js` automatically handles this when loopback-only DNS is detected (or honors `DNS_SERVERS=8.8.8.8,1.1.1.1`).

## 12. Environment Variable Configuration

Copy each `.env.example` to `.env` (never commit `.env` files):

```powershell
Copy-Item server\.env.example server\.env
Copy-Item doc-service\.env.example doc-service\.env
Copy-Item client\.env.example client\.env
```

Generate two random secrets for `JWT_SECRET` and `INTERNAL_API_KEY`:
```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

- **`server/.env`:** Set `MONGODB_URI` (use a dedicated `/reportsaathi` DB name), `JWT_SECRET`, `INTERNAL_API_KEY`, `DEMO_USER_PASSWORD`, `GEMINI_API_KEY`, and `GEMINI_MODEL=gemini-3.5-flash-lite`.
- **`doc-service/.env`:** Set the **exact same `INTERNAL_API_KEY`** as `server/.env` and optional `TESSERACT_CMD`.
- **`client/.env`:** Keep `VITE_API_BASE_URL=http://localhost:5000/api` (no secrets ever go in `client/`).

## 13. How to Run All Three Services

Open **3 PowerShell terminals** from `REPORT-SAATHI/`:

```powershell
# Terminal 1 — FastAPI Doc-Service (:8000)
cd doc-service
.\.venv\Scripts\uvicorn app.main:app --reload --port 8000

# Terminal 2 — Express Backend (:5000)
cd server
npm run dev

# Terminal 3 — React Frontend (:5173)
cd client
npm run dev
```

Visit `http://localhost:5173`.

## 14. How to Generate Synthetic Reports

Generate fictional CBC & Blood Glucose digital PDFs, a scanned-style PNG, an image-only PDF (for OCR fallback testing), and expected ground-truth JSONs:

```powershell
doc-service\.venv\Scripts\python.exe sample-data\generate_samples.py
```

Seed the fictional demo account and ingest the 4 digital synthetic PDFs through the **real** FastAPI + `rangeEvaluator.js` + MongoDB Atlas pipeline (ensure FastAPI is running on port `8000`):

```powershell
npm --prefix server run seed:demo
```

## 15. Demo Login Instructions

- Click **Try Fictional Demo Account** on the Landing Page or Login Page (calls `POST /api/auth/demo-login`, enabled only when `ENABLE_DEMO_MODE=true`).
- No plaintext password is stored in frontend code.
- The seeded demo user (`Ansh Goel (Synthetic Demo)`) comes pre-loaded with 2 synthetic CBC reports (`Oct 2025`, `Jan 2026`) and 2 synthetic Blood Glucose reports (`Nov 2025`, `Feb 2026`) ready for review, EN/HI AI explanations, manual editing, comparison, and trend charts.

## 16. Testing Instructions

```powershell
# Server unit tests (normalizer, rangeEvaluator, geminiService, comparator)
npm --prefix server test

# Production frontend build (verifies lazy chunk splitting)
npm --prefix client run build
```

**Verified checks:**
- `14/14` unit tests passing (`normalizer`, `rangeEvaluator`, `geminiService`, `comparator`).
- Digital PDF extraction (`PyMuPDF`): `6/6` CBC rows and `3/3` Glucose rows matched expected ground-truth JSONs verbatim.
- Scanned PNG & image-only PDF OCR (`Tesseract 5.4.0`): `6/6` rows extracted via automatic OCR fallback.
- Live Gemini API (`gemini-3.5-flash-lite`): structured EN & HI (Devanagari) explanations, MongoDB caching, and staleness tracking after edits verified.
- Security & edge cases: `401` on missing/bad JWT, `403` on cross-user read/delete/compare, `400` on unsupported/fake signature files, `413` on >10 MB uploads, `0` secrets in `client/src` & `client/dist`, `0` leftover temp files in `server/uploads-tmp/`.

## 17. Academic Disclaimer

> ReportSaathi is an educational demonstration project developed solely for academic final-year evaluation and software engineering portfolio purposes. It does not connect to hospitals, laboratories, or real patient databases. All included accounts and sample reports are fictional and synthetic. It does **not** provide clinical accuracy, medical diagnosis, prescriptions, or treatment recommendations. Always consult a qualified healthcare professional for interpretation of real medical laboratory reports.

## 18. Known Limitations & Future Improvements

**Honest Current Limitations:**
- **OCR symbol quirks:** Tesseract may misread superscript units (e.g., `x10^3/uL` → `x1043/uL`). ReportSaathi intentionally avoids silently guessing unit corrections and relies on manual review + strict unit mismatch warnings.
- **Unlisted lab layouts:** `lab_parser.py` targets standard tabular/line-based lab reports; heavily stylized multi-column hospital layouts may require manual row entry or editing.
- **Single-reference evaluation:** Multi-tiered/gender-specific printed ranges (e.g., `M: 13-17, F: 12-15`) are intentionally flagged `NEEDS_REVIEW` rather than guessed.
- **Test scope:** Automated backend unit tests cover core logic; browser E2E automation (e.g., Playwright) is not included.

**Future Improvements:**
- Optional user-profile-aware range splitting (with explicit user confirmation) for gender/age-stratified reference ranges.
- Playwright end-to-end UI tests and CI workflow (GitHub Actions).
- Docker Compose orchestration for one-command startup across all three services.
- Expand `testCatalog.js` alias coverage for lipid, thyroid, kidney, and liver panels.
