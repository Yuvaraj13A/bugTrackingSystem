# BugPilot — Full-Stack Bug Tracker (React + Spring Boot 3 + MySQL)

Complete standalone source code featuring the **Project → Module → Issue** hierarchy.

## Architecture
- **`frontend/`** — React 19 + Vite (ES6+ JavaScript, modular standard CSS, React Router DOM, Recharts, Lucide React)
- **`backend/`** — **Spring Boot 3.3.5** (Java 17, Maven, Spring Security + JWT + BCrypt, Spring Data JPA, MySQL 8, **43 REST endpoints**)
- **`database/`** — Normalized MySQL 8 schema (`schema.sql`) and initial seed data (`seed.sql`)

## Prerequisites
- Java 17+
- Maven 3.9+
- MySQL 8.0+
- Node.js 18+ & npm (for running the Vite React frontend dev server/build only)

## Quick Start

### 1. Database Setup (MySQL 8)
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

### 2. Backend Setup (`backend/` — Spring Boot 3)
Set environment variables (see `.env.example`):
```bash
export DB_HOST=localhost
export DB_PORT=3306
export DB_NAME=bugpilot
export DB_USER=root
export DB_PASSWORD=your_mysql_password
export JWT_SECRET=replace-with-at-least-32-character-random-secret
export CLIENT_ORIGIN=http://localhost:5173
export PORT=8080

cd backend
mvn spring-boot:run
```
API runs at `http://localhost:8080` (`GET http://localhost:8080/api/health`).

### 3. Frontend Setup (`frontend/` — React + Vite)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies all `/api/*` requests directly to `http://localhost:8080`.

Register your first user account via the sign-up screen (or `POST /api/auth/register`). The first registered user receives Admin access if needed, or configure roles directly in MySQL `users.role`.

## Production Build
- Backend JAR:
  ```bash
  cd backend
  mvn clean package -DskipTests
  java -jar target/bugpilot-backend-1.0.0.jar
  ```
- Frontend static bundle:
  ```bash
  cd frontend
  npm run build
  ```
  Serve `frontend/dist` behind Nginx (or your reverse proxy), forwarding `/api/*` to the Spring Boot server on port `8080`.

See `backend/README.md` for the full list of 43 REST API endpoints and RBAC rules.
