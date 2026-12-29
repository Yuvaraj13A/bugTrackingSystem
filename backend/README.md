# BugPilot — Spring Boot 3 Backend

Spring Boot 3.3.5 (Java 17, Maven, Spring Security + JWT + BCrypt, Spring Data JPA, MySQL 8) REST API implementing the **Project → Module → Issue** hierarchy.

## Prerequisites
- Java 17+
- Maven 3.9+
- MySQL 8.0+

## Setup & Run
1. Import the normalized schema into MySQL:
   ```bash
   mysql -u root -p < ../database/schema.sql
   ```
   *(Optional: also import `../database/seed.sql` for sample workspace labels and initial data.)*
2. Set environment variables (never commit real secrets):
   ```bash
   export DB_HOST=localhost
   export DB_PORT=3306
   export DB_NAME=bugpilot
   export DB_USER=root
   export DB_PASSWORD=your_mysql_password
   export JWT_SECRET=replace-with-at-least-32-character-random-secret
   export CLIENT_ORIGIN=http://localhost:5173,http://localhost:3000
   export PORT=8080
   ```
3. Run the Spring Boot API on port `8080`:
   ```bash
   mvn spring-boot:run
   ```
4. Build a production JAR:
   ```bash
   mvn clean package -DskipTests
   java -jar target/bugpilot-backend-1.0.0.jar
   ```

## REST API Endpoints (43 total)

### Health & Auth
- `GET /api/health` — Service health check
- `GET /api/auth/status` — Auth initialization status
- `GET /api/auth/demo-accounts` — Returns available demo accounts (empty in production mode)
- `POST /api/auth/register` — Register a new user (BCrypt + JWT cookie & token)
- `POST /api/auth/login` — Sign in with email and password
- `GET /api/auth/me` — Current authenticated user profile
- `POST /api/auth/logout` — Clear auth cookie

### Projects & Modules
- `GET /api/projects` — List projects with derived module & issue metrics
- `GET /api/projects/{id}` — Project detail including its modules and issues
- `POST /api/projects` — Create project *(Admin / Project Manager)*
- `PATCH /api/projects/{id}` — Update project *(Admin / Project Manager)*
- `DELETE /api/projects/{id}` — Delete project *(Admin)*
- `GET /api/modules?projectId=&status=&search=` — List modules with owner, members, and derived issue KPIs
- `GET /api/modules/{id}` — Module detail + all issues inside the module
- `POST /api/modules` — Create module *(Admin / Project Manager)*
- `PATCH /api/modules/{id}` — Update module, owner, members, or status *(Admin / Project Manager)*
- `DELETE /api/modules/{id}` — Delete module *(Admin)*

### Issues & Comments
- `GET /api/issues` — Search, filter (`projectId`, `moduleId`, `sprintId`, `assigneeId`, `status`, `priority`, `severity`, `issueType`, `dateFrom`, `dateTo`), sort, and paginate issues
- `GET /api/issues/{idOrKey}` — Issue detail with comments and activity timeline
- `POST /api/issues` — Create issue *(Admin / PM / Developer / Tester)*
- `POST /api/issues/bulk` — Bulk update status, assignee, module, sprint, etc.
- `PATCH /api/issues/{idOrKey}` — Update issue *(Admin / PM / Developer / Tester)*
- `DELETE /api/issues/{idOrKey}` — Delete issue *(Admin / PM)*
- `POST /api/issues/{idOrKey}/comments` — Add comment
- `PATCH /api/issues/{idOrKey}/comments/{commentId}` — Edit own comment (or Admin)
- `DELETE /api/issues/{idOrKey}/comments/{commentId}` — Delete own comment (or Admin)

### Sprints, Users, Notifications & Settings
- `GET /api/sprints` — List sprints with points & completion stats
- `POST /api/sprints` — Create sprint *(Admin / PM)*
- `PATCH /api/sprints/{id}` — Update sprint *(Admin / PM)*
- `DELETE /api/sprints/{id}` — Delete sprint *(Admin)*
- `GET /api/users?search=&role=&status=` — List team members with workload stats
- `POST /api/users` — Invite/create team member *(Admin)*
- `PATCH /api/users/{id}` — Update team member *(Admin)*
- `DELETE /api/users/{id}` — Delete team member *(Admin)*
- `GET /api/notifications` — List notifications for current user
- `PATCH /api/notifications/{id}/read` — Mark single notification read
- `PATCH /api/notifications/read-all` — Mark all notifications read
- `GET /api/settings` — Read workspace settings
- `PATCH /api/settings` — Update workspace settings *(Admin / PM)*

### Analytics, Labels & Search
- `GET /api/dashboard?projectId=&moduleId=` — Scoped KPIs, charts (`trend`, `bySeverity`, `byStatus`, `byProject`, `byModule`, `workload`), activity, and my tasks
- `GET /api/reports?projectId=&moduleId=&rangeDays=` — Full analytics metrics, charts, `moduleBreakdown`, and `teamPerformance`
- `GET /api/labels` — List issue labels
- `GET /api/search?q=` — Global search across projects, modules, and issues
