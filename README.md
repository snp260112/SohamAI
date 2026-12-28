# SohamAI — Multi-Industry AI Chatbot Platform

One AI platform. Ten specialized industry workspaces. Strict organization-level data separation, knowledge-base document retrieval, persistent conversation history, analytics, and role-based organization management.

---

## Included Industry Workspaces

1. **Hospitality**
2. **School & Education**
3. **Healthcare** *(informational safeguards; never replaces licensed medical care)*
4. **Business & Support**
5. **Travel & Tourism**
6. **E-commerce**
7. **Manufacturing** *(OEM/LOTO/EHS safety reminders)*
8. **Robotics & Drones**
9. **Restaurants** *(allergen confirmation reminders)*
10. **Career Guider**

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React, Recharts
- **Backend:** Node.js, Express, `tsx`, Zod validation, `express-rate-limit`, Multer
- **Document Extraction:** `unpdf` (PDF), `mammoth` (DOCX), native UTF-8 (TXT & CSV)
- **Database:** PostgreSQL via Drizzle ORM (`src/db/schema.ts`), Cloud SQL runtime ready + reference Supabase SQL migration (`supabase/migrations/0001_sohamai_schema.sql`)
- **Authentication:** Firebase Authentication (Google Sign-In popup + Email/Password flows with server-side `firebase-admin` token verification)
- **AI Layer:** Provider-independent server-side adapter (`server/services/aiService.ts`) using `@google/genai` Interactions API (`gemini-helium`) with an honest, clearly labelled Demo Mode when `GEMINI_API_KEY` is not set.

---

## Environment Variables

Copy `.env.example` to `.env` (never commit `.env`):

```env
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
AI_PROVIDER="gemini"
APP_URL="http://localhost:3000"

SQL_HOST=""
SQL_USER=""
SQL_PASSWORD=""
SQL_DB_NAME=""
SQL_ADMIN_USER=""
SQL_ADMIN_PASSWORD=""
```

> **Security:** Keep `GEMINI_API_KEY` and database credentials strictly on the server. Never put secret keys in `src/` or `VITE_*` variables.

---

## Windows CMD Beginner-Friendly Setup

Open **Command Prompt (CMD)** inside the project folder in VS Code (`Ctrl + `` `, then choose Command Prompt):

### 1. Install dependencies
```cmd
npm install
```

### 2. Configure environment variables
```cmd
copy .env.example .env
```
Open `.env` in VS Code and fill in your PostgreSQL connection values (`SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`) and your server-side `GEMINI_API_KEY`.

### 3. Push the database schema (when using Drizzle + PostgreSQL)
```cmd
npx drizzle-kit push --config=src/db/drizzle.config.ts --force
```

### 4. Start the development server
```cmd
npm run dev
```
Open `http://localhost:3000` in your browser.

### 5. Build for production
```cmd
npm run lint
npm run build
npm run start
```

---

## Optional: Using the Supabase SQL Migration

If you deploy standalone on **Supabase**:
1. Create a new Supabase project.
2. Open **SQL Editor** in Supabase Dashboard.
3. Paste and run `supabase/migrations/0001_sohamai_schema.sql`.
4. All 10 tables, foreign keys, indexes, and Row Level Security (`RLS`) policies will be created.

---

## Enabling Email & Password Authentication (Firebase Console)

Google Sign-In works immediately out of the box. If you also want email/password sign-up and login in the Auth page:
1. Open the Firebase Console for your project.
2. Go to **Authentication -> Sign-in method**.
3. Enable **Email/Password** and click **Save**.

---

## Testing Checklist

1. **Public Homepage:** Check Hero, 10 industry cards, Features, About, Contact/Privacy/Terms modals, and mobile menu.
2. **Authentication:** Sign in with Google (or Email/Password once enabled). Confirm automatic redirect to the SohamAI Dashboard and persistence on browser refresh.
3. **Industry Workspaces:** Open Hospitality and Robotics & Drones; confirm distinct prompts, safeguard notes, and assistant behavior.
4. **Knowledge Base:** Upload a `.txt`, `.csv`, `.pdf`, or `.docx` file under 10 MB, confirm status turns `Indexed`, then ask a question referencing content inside the file.
5. **Organization Isolation:** Create a second organization in **Organization**, switch to it, and confirm conversations and uploaded documents remain strictly separated.
6. **Analytics & Settings:** Confirm live metrics update after chats/uploads, and toggle Dark Mode / Light Mode / Compact Mode in **Settings**.
7. **Sign Out:** Confirm Sign Out is visible on both desktop and mobile and returns cleanly to the homepage.

---

## Deployment Notes

- Build with `npm run build`.
- Start with `npm run start` (serves Express API routes and the compiled `dist/` frontend on port `3000` or `PORT`).
- Store `GEMINI_API_KEY` and PostgreSQL environment variables in your hosting platform's secret manager.
