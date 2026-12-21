<div align="center">

# 🏭 Industrial AI Quality Inspection Platform

**Upload a steel-surface image → get the defect type, confidence, a Grad-CAM explanation, repair guidance and a PDF report.**

![Python](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)
![TensorFlow](https://img.shields.io/badge/TensorFlow-2.21-FF6F00?logo=tensorflow&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-backend-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-Vite-61DAFB?logo=react&logoColor=black)
![Tailwind](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-database-4169E1?logo=postgresql&logoColor=white)
![Status](https://img.shields.io/badge/status-research_demo-orange)

[Overview](#-overview) · [Results](#-results) · [Architecture](#-architecture) · [Features](#-features) · [Structure](#-project-structure) · [Setup](#-getting-started) · [API](#-api-reference) · [Limitations](#-limitations-and-honest-notes) · [Roadmap](#-roadmap)

</div>

---

## 📌 Overview

The **Industrial AI Quality Inspection Platform** is a full-stack deep-learning application that automates visual inspection of hot-rolled steel surfaces. A user uploads an image in a React dashboard. A FastAPI backend validates it, runs an **EfficientNetB0** classifier, and returns the predicted defect, class probabilities and a **Grad-CAM heatmap** showing which regions influenced the decision. Every inspection is stored in **PostgreSQL**, so users get history, analytics charts and downloadable PDF reports.

The project covers the whole life-cycle of an applied AI product:

```
Data engineering → CNN baseline → Transfer learning → Evaluation → Explainable AI
      → REST API → Database → Authentication → React dashboard → Reports
```

> ⚠️ **This is a research and demonstration system built on a public dataset. It is not a certified industrial inspection tool and has not been validated on factory data.** See [Limitations](#-limitations-and-honest-notes).

### The problem

Manual inspection of steel surfaces is slow, costly and inconsistent. This project explores how a CNN can classify known surface defects, explain its decisions visually, and keep an auditable history of every inspection.

### Defect classes

| # | Class | Description |
|---|---|---|
| 0 | **Crazing** | Network-like surface cracks |
| 1 | **Inclusion** | Foreign material trapped in the surface |
| 2 | **Patches** | Irregular surface patches |
| 3 | **Pitted surface** | Small pits or holes |
| 4 | **Rolled-in scale** | Scale pressed into the surface during rolling |
| 5 | **Scratches** | Linear surface damage |

---

## 📊 Results

All numbers below were measured in this project on the **NEU Surface Defect Database** (1,799 images after removing one exact duplicate).

### Model comparison (validation set, 270 images)

| Model | Validation accuracy | Wrong predictions | Visual |
|---|---|---|---|
| Custom CNN (built from scratch) | **95%** | 14 / 270 | `▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓░` |
| **EfficientNetB0 (transfer learning)** | **99.6%** | 1 / 270 | `▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓` |

### Final model on the held-out test set

| Metric | Value |
|---|---|
| Model | EfficientNetB0 (frozen ImageNet base + new classifier head) |
| Test images | 270 (never used for training or model selection) |
| **Test accuracy** | **100% (270 / 270)** |

### Per-class report — EfficientNetB0, validation set

| Class | Precision | Recall | F1-score | Support |
|---|---|---|---|---|
| Crazing | 1.00 | 1.00 | 1.00 | 45 |
| Inclusion | 0.98 | 1.00 | 0.99 | 45 |
| Patches | 1.00 | 1.00 | 1.00 | 45 |
| Pitted surface | 1.00 | 1.00 | 1.00 | 45 |
| Rolled-in scale | 1.00 | 1.00 | 1.00 | 45 |
| Scratches | 1.00 | 0.98 | 0.99 | 45 |
| **Macro average** | **1.00** | **1.00** | **1.00** | 270 |

### Per-class report — custom CNN baseline, validation set

| Class | Precision | Recall | F1-score |
|---|---|---|---|
| Crazing | 0.98 | 1.00 | 0.99 |
| Inclusion | 0.87 | 0.87 | 0.87 |
| Patches | 1.00 | 0.98 | 0.99 |
| Pitted surface | 0.89 | 0.87 | 0.88 |
| Rolled-in scale | 1.00 | 1.00 | 1.00 |
| Scratches | 0.96 | 0.98 | 0.97 |

**Key finding:** the baseline CNN confused **inclusion ↔ pitted surface** (5 images each way — 10 of its 14 mistakes). Transfer learning removed that confusion.

### Dataset split

```mermaid
pie title Stratified split (1,799 images, seed 42)
    "Train (70%)" : 1259
    "Validation (15%)" : 270
    "Test (15%)" : 270
```

> 🔎 **Read these numbers carefully.** NEU is a clean, uniform, single-source dataset, so very high scores are plausible but do **not** prove factory reliability. Only exact duplicates were removed; near-duplicates could still exist across splits. Robustness to other cameras, lighting and surfaces has **not** been tested.

---

## 🏗 Architecture

```mermaid
flowchart LR
    U[👤 User] --> F[React + Vite + Tailwind<br/>Dashboard]
    F -- "HTTPS / JSON + JWT" --> B[FastAPI backend]
    B --> V[Validation<br/>type + decode]
    V --> M[EfficientNetB0<br/>TensorFlow / Keras]
    M --> G[Grad-CAM<br/>heatmap]
    B --> R[Rule-based<br/>recommendations]
    B <--> D[(PostgreSQL<br/>users, inspections)]
    B --> S[(storage/<br/>uploads, gradcam)]
    B --> P[ReportLab<br/>PDF reports]
```

### What happens when you click “Analyze”

```mermaid
sequenceDiagram
    participant U as React app
    participant A as FastAPI
    participant M as Model + Grad-CAM
    participant DB as PostgreSQL
    U->>A: POST /predict (image + JWT)
    A->>A: Check login, file type, decode image
    A->>M: 224×224 RGB image
    M-->>A: defect, probabilities, heatmap file
    A->>DB: Save inspection (user, defect, confidence, paths, timing)
    alt save fails
        A-->>U: 500 "Could not save the inspection"
    else saved
        A-->>U: result + recommendation (+ low-confidence warning)
    end
```

### Deep-learning pipeline

```mermaid
flowchart LR
    A[NEU dataset<br/>1,800 images] --> B[Explore + remove<br/>duplicate]
    B --> C[Stratified split<br/>70 / 15 / 15]
    C --> D[Custom CNN<br/>baseline]
    C --> E[EfficientNetB0<br/>transfer learning]
    D --> F[Compare on<br/>validation set]
    E --> F
    F --> G[Final test<br/>evaluation, once]
    G --> H[Grad-CAM +<br/>FastAPI service]
```

### Models

<table>
<tr><th>Custom CNN (baseline)</th><th>EfficientNetB0 (final)</th></tr>
<tr><td>

- Input 224×224×3
- Augmentation: random flip, brightness ±20%
- Rescaling 1/255
- 3 × (Conv2D + MaxPooling): 32 → 64 → 128 filters
- GlobalAveragePooling
- Dense 64 + Dropout 0.3
- Softmax (6 classes)
- Adam, sparse categorical cross-entropy, batch 16
- ModelCheckpoint + EarlyStopping (patience 8)

</td><td>

- ImageNet-pretrained EfficientNetB0, **base frozen**
- Random flip augmentation
- GlobalAveragePooling + Dropout 0.3
- Softmax (6 classes)
- Adam, batch 16, up to 20 epochs
- EarlyStopping (patience 5)
- Takes raw 0–255 pixels (the Keras model rescales internally)
- Fine-tuning skipped: validation accuracy was already 99.6%

</td></tr>
</table>

### Explainability — Grad-CAM

1. Run the image through the EfficientNet base to get its final **7×7 feature maps**.
2. Compute gradients of the predicted class score with respect to those maps.
3. Average each map's gradients to get an **importance weight** per map.
4. Take the weighted sum, keep positive values, scale to 0–1 and resize to 224×224.
5. Colour it with the `jet` colormap and blend 40% over the original image.

Red areas pushed the model towards its answer. Grad-CAM is an **explanation aid, not proof** that the model found the physical defect.

---

## ✨ Features

| Area | What it does |
|---|---|
| 🔐 **Authentication** | Register / login, Argon2 password hashing, JWT access tokens (60 min), protected routes |
| 🖼 **Upload & preview** | JPG / PNG upload with preview and clear error messages |
| 🤖 **Classification** | 6-class prediction with full probability breakdown and inference time |
| 🔥 **Explainable AI** | Original image and Grad-CAM overlay shown side by side |
| ⚠️ **Low-confidence warning** | Confidence below 0.80 is flagged for manual inspection |
| 💡 **Recommendations** | Likely causes and suggested actions per defect (rule-based, general guidance) |
| 🗂 **History** | Per-user list with defect filter, paging, detail view and delete |
| 📈 **Analytics dashboard** | Totals, review count, average confidence, distribution pie / bar, daily trend line |
| 📄 **PDF reports** | Report with details, both images, causes and actions, via short-lived download links |
| 🔒 **Data isolation** | Users can only see, download or delete their own inspections |

### Pages

| Page | Route | Purpose |
|---|---|---|
| Login / Register | `/login`, `/register` | Account access |
| Dashboard | `/` | KPI cards and charts |
| New Inspection | `/new` | Upload → result with Grad-CAM |
| History | `/history` | Filter, page through and delete inspections |
| Inspection detail | `/history/:id` | Full result and PDF download |

### 🖼 Screenshots

> Add your screenshots to `docs/images/` and keep these names (or edit the paths).

| Dashboard | New inspection result |
|---|---|
| ![Dashboard](docs/images/dashboard.png) | ![Result](docs/images/result.png) |

| History | Inspection detail |
|---|---|
| ![History](docs/images/history.png) | ![Detail](docs/images/detail.png) |

| Confusion matrix (EfficientNetB0) | Grad-CAM example |
|---|---|
| ![Confusion matrix](docs/images/confusion_matrix.png) | ![Grad-CAM](docs/images/gradcam_example.png) |

---

## 🧰 Tech stack

| Layer | Technology |
|---|---|
| Language | Python 3.11, JavaScript (ES modules) |
| Deep learning | TensorFlow 2.21, Keras 3.15, NumPy, scikit-learn |
| Image processing | Pillow, Matplotlib |
| Backend | FastAPI, Pydantic, Uvicorn |
| Database | PostgreSQL, SQLAlchemy 2 ORM, `psycopg` |
| Authentication | PyJWT, Argon2 via `pwdlib` |
| Reports | ReportLab |
| Frontend | React, Vite, React Router, Tailwind CSS 4, Recharts |
| Training environment | Google Colab (GPU) |

---

## 🗂 Project structure

```text
industrial-ai-quality-inspection/
├── README.md
├── requirements.txt              # one Python environment for ml + backend
├── .env.example                  # template for your own .env (never commit .env)
├── .gitignore
│
├── backend/                      # FastAPI application
│   └── app/
│       ├── main.py               # app creation, CORS, /predict, router registration
│       ├── api/v1/
│       │   ├── auth.py           # register, login, current user
│       │   ├── inspections.py    # list, detail, delete, original image
│       │   ├── analytics.py      # overview, distribution, trends
│       │   └── reports.py        # PDF building, short-lived download links
│       ├── core/
│       │   ├── config.py         # settings loaded from .env
│       │   └── security.py       # password hashing, JWT and download tokens
│       ├── db/
│       │   ├── database.py       # engine, session, Base
│       │   └── models.py         # User and Inspection tables
│       └── services/
│           ├── predictor.py      # model loading, inference, Grad-CAM
│           └── recommendations.py# defect → causes and actions
│
├── frontend/                     # React + Vite + Tailwind
│   └── src/
│       ├── main.jsx · App.jsx · index.css
│       ├── api.js                # fetch helper that adds the JWT
│       ├── utils/format.js       # names, percentages, dates
│       ├── components/
│       │   ├── Layout.jsx        # sidebar and page frame
│       │   └── ProtectedRoute.jsx
│       └── pages/
│           ├── Login.jsx · Register.jsx
│           ├── Dashboard.jsx
│           ├── NewInspection.jsx
│           ├── History.jsx
│           └── InspectionDetail.jsx
│
├── ml/
│   └── explainability/gradcam.py # standalone Grad-CAM script
├── notebook/                     # Colab notebook: exploration, CNN, EfficientNetB0, evaluation
├── model/                        # trained .keras files (not in Git, see model/README.md)
├── data/                         # dataset and train/val/test CSVs (not in Git)
├── storage/                      # runtime files (kept empty in Git)
│   ├── uploads/                  # original images
│   ├── gradcam/                  # generated heatmaps
│   └── reports/
└── docs/
    └── images/                   # README screenshots
```

---

## 🗄 Database design

```mermaid
erDiagram
    USERS ||--o{ INSPECTIONS : performs
    USERS {
        string id PK
        string full_name
        string email UK
        string password_hash
        string role
        datetime created_at
    }
    INSPECTIONS {
        string id PK
        string user_id FK
        string image_path
        string gradcam_url
        string defect
        float confidence
        json probabilities
        string model_version
        int inference_time_ms
        string status
        datetime created_at
    }
```

Images stay on disk, and the database stores only their paths. The schema is created automatically on startup. Roles are stored (`inspector` by default), and every user registered through the API becomes an inspector.

---

## 🚀 Getting started

### Prerequisites

- Python **3.11**, Node.js **20+**, Git
- PostgreSQL (a local server is fine)
- The trained model file `efficientnet_b0.keras` (see step 5)

### 1. Clone

```bash
git clone https://github.com/muzammilahmed321/industrial-ai-quality-inspection.git
cd industrial-ai-quality-inspection
```

### 2. Python environment

```bash
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # macOS / Linux
pip install -r requirements.txt
```

TensorFlow and Keras are pinned to the versions used for training (2.21.0 and 3.15.1), so the saved model loads without errors.

### 3. Create the database

```sql
CREATE USER inspector_app WITH PASSWORD 'choose-a-password';
CREATE DATABASE quality_inspection OWNER inspector_app;
```

### 4. Configure `.env` (project root)

```env
DATABASE_URL=postgresql+psycopg://inspector_app:YOUR_PASSWORD@localhost:5432/quality_inspection
SECRET_KEY=<64-character random hex>
```

Generate a key with `python -c "import secrets; print(secrets.token_hex(32))"`. If your password contains special characters, URL-encode it (`@` → `%40`). Never commit `.env`.

### 5. Get the model

Model files are too large for Git. Either train it with the notebook in `notebook/` on Google Colab (GPU), or place your own `efficientnet_b0.keras` in `model/`.

**Dataset:** [NEU Surface Defect Database on Kaggle](https://www.kaggle.com/datasets/kaustubhdikshit/neu-surface-defect-database). Check its licence before redistributing the images.

### 6. Run the backend

```bash
uvicorn backend.app.main:app --reload
```

API docs: <http://127.0.0.1:8000/docs>

### 7. Run the frontend

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:5173>, register an account, log in and upload an image.

---

## 🔌 API reference

Interactive docs are at `/docs`. Endpoints marked 🔒 need a `Bearer` token.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | Health check |
| POST | `/api/v1/auth/register` | Create an account |
| POST | `/api/v1/auth/login` | Get a JWT (form fields `username` = email, `password`) |
| GET | `/api/v1/auth/me` 🔒 | Current user |
| POST | `/predict` 🔒 | Upload an image → defect, probabilities, Grad-CAM URL, recommendation |
| GET | `/api/v1/inspections` 🔒 | Own inspections (`defect`, `limit`, `offset`) |
| GET | `/api/v1/inspections/{id}` 🔒 | Inspection details |
| GET | `/api/v1/inspections/{id}/image` 🔒 | Original image |
| DELETE | `/api/v1/inspections/{id}` 🔒 | Delete inspection and its files |
| GET | `/api/v1/analytics/overview` 🔒 | Totals, review count, average confidence |
| GET | `/api/v1/analytics/defect-distribution` 🔒 | Count and percent per defect |
| GET | `/api/v1/analytics/trends` 🔒 | Inspections per day |
| GET | `/api/v1/reports/{id}/pdf` 🔒 | PDF report |
| POST | `/api/v1/reports/{id}/link` 🔒 | Create a 60-second download link |
| GET | `/api/v1/reports/{id}/download?token=…` | Download PDF with that link |

### Example response — `POST /predict`

```json
{
  "id": "8cdb90e8-d8cf-4355-9804-e4764c20d42a",
  "defect": "patches",
  "confidence": 0.9999,
  "probabilities": {"crazing": 0.00004, "inclusion": 0.00001, "patches": 0.9999, "pitted_surface": 0.00003, "rolled-in_scale": 0.000003, "scratches": 0.000003},
  "gradcam_url": "/gradcam/<generated>.png",
  "inference_time_ms": 412,
  "recommendation": {"causes": "…", "actions": ["…"]},
  "recommendation_note": "General guidance only. Confirm with a qualified quality or process engineer."
}
```

*(Values are illustrative; the shape matches the real response.)*

---

## 🔐 Security

| Implemented | Notes |
|---|---|
| ✅ Argon2 password hashing | No plaintext passwords stored |
| ✅ JWT authentication | 60-minute tokens, signed with a secret from `.env` |
| ✅ Ownership checks | Another user's inspection returns **404**, not its data |
| ✅ Upload checks | JPG / PNG content type and a successful image decode |
| ✅ Same error for wrong email or password | Avoids revealing which emails exist |
| ✅ Narrow CORS | Only the local frontend origin |
| ✅ Scoped PDF links | 60-second token for one inspection and one purpose; it cannot be used as a login token |
| ✅ Secrets in `.env` | Excluded from Git |

| Not implemented yet | Planned |
|---|---|
| ⬜ Upload size limit and rate limiting | Before any public deployment |
| ⬜ Grad-CAM images are served without login (random file names only) | Move behind authentication |
| ⬜ Token stored in `localStorage` | Switch to HTTP-only cookies for production |
| ⬜ Admin features | The `role` field exists, but no admin endpoints yet |

---

## 🧪 Testing

- **Manual API test plan:** 38 cases covering registration, login, prediction, validation errors, history, privacy between users, deletion, analytics, image access and PDF links — all run through the FastAPI `/docs` page.
- **Manual UI checks:** authentication flow, upload, history, filters, delete, detail page, dashboard and PDF download.
- ⬜ **Automated tests (pytest, Vitest)** are planned — see the roadmap.

---

## ⚠️ Limitations and honest notes

1. **No "normal" class.** The model only knows six defect types. Given a defect-free surface or an unrelated photo, it will still name one of the six, sometimes with high confidence. Detecting "no defect" needs normal-product data and a separate classifier or anomaly detector.
2. **Public, clean dataset.** NEU images are uniform and well lit. Accuracy on real factory images, other cameras or lighting is unknown.
3. **100% test accuracy is a dataset result**, not a production guarantee. Near-duplicate images may exist across splits.
4. **Dashboard figures describe uploaded images in this app**, not real factory defect rates.
5. **Recommendations are general rules**, not engineering advice, and should be reviewed by a process engineer.
6. **Confidence is not correctness.** It shows how strongly the model prefers a class, and a model can be confidently wrong.
7. **Grad-CAM is coarse** (7×7 maps resized to 224×224) and only an aid for understanding the model.
8. **Training used ~55 epochs for the CNN** (25 + a 30-epoch continuation) and **up to 20 for EfficientNetB0**; the frozen EfficientNet was kept because fine-tuning showed no measurable benefit.

---

## 🛣 Roadmap

| Status | Item |
|---|---|
| ✅ | Data exploration, duplicate check, stratified split |
| ✅ | Custom CNN baseline and EfficientNetB0 transfer learning |
| ✅ | Grad-CAM explainability |
| ✅ | FastAPI backend, JWT authentication, PostgreSQL storage |
| ✅ | Inspection history, analytics, PDF reports, recommendations |
| ✅ | React dashboard |
| ⬜ | Automated tests (pytest for the API, Vitest for the UI) |
| ⬜ | Upload size limit, rate limiting, protected image files |
| ⬜ | Alembic migrations and separate `predictions` / `model_versions` tables |
| ⬜ | Deployment: React on Vercel; the TensorFlow backend needs a separate host (it is too heavy for serverless functions) |
| ⬜ | Anomaly detection with MVTec AD and U-Net segmentation (needs pixel-level masks) |
| ⬜ | Normal-vs-defective detection, robustness tests on other datasets |

---

## 🎓 What this project demonstrates

- Building, comparing and evaluating CNN and transfer-learning models with proper train / validation / test discipline
- Explaining model decisions with Grad-CAM
- Serving a TensorFlow model through a secure REST API
- Relational database design with SQLAlchemy and PostgreSQL
- Token authentication and per-user data isolation
- A complete React dashboard with charts and file downloads
- Reporting results honestly, including the limitations

---

## 👤 Author

**Muzammil Ahmed**
Computer Science (AI specialization) student, **NED University of Engineering & Technology**, Karachi, Pakistan

GitHub: [@muzammilahmed321](https://github.com/muzammilahmed321)

## 🙏 Acknowledgements

- NEU Surface Defect Database (Northeastern University, China)
- Keras Applications for the pretrained EfficientNetB0 weights
- The FastAPI, React, Tailwind CSS and Recharts communities

## 📄 License

No licence has been chosen yet. Add a `LICENSE` file before sharing the code for reuse. The dataset and pretrained weights keep their own licences.

<div align="center">

⭐ If this project helped you learn something, consider giving it a star.

</div>
