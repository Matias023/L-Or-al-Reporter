# Backend local (sin Supabase)

## 1) Levantar Postgres

```bash
docker compose up -d
```

## 2) Backend API

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

## 3) Frontend

En la raíz del proyecto:

```bash
npm install
npm run dev
```

La UI usa `VITE_API_BASE_URL` (por defecto: `http://localhost:3001`).
