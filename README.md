# Chatbot Monorepo

Minimal interview-friendly chatbot boilerplate with a React frontend and NestJS backend.

## Stack

- **Frontend:** React + Vite + TypeScript
- **Backend:** NestJS + TypeScript
- **Database (included, not wired up yet):** TypeORM + PostgreSQL

## Prerequisites

- Node.js 18+
- npm

## Setup

### Backend

```bash
cd backend
npm install
cp .env.example .env
npm run start:dev
```

The API runs at `http://localhost:3000`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

The app runs at `http://localhost:5173` and proxies `/chat` requests to the backend.

## API

### POST /chat

**Request:**

```json
{ "message": "Hello" }
```

**Response:**

```json
{ "role": "assistant", "content": "Test complete" }
```

## Project Structure

```
chatbot/
├── frontend/   # React chat UI
└── backend/    # NestJS API
```
