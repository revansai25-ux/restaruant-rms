# Deploying BistroRMS to Railway (All-in-One: MySQL 8 + Spring Boot + Angular)

This repository is pre-configured for **Railway** using three services inside a single Railway Project:
1. **MySQL 8** (Railway managed database plugin)
2. **Backend** (`/backend` root directory, built via [backend/Dockerfile](../backend/Dockerfile))
3. **Frontend** (`/frontend` root directory, built via [frontend/Dockerfile](../frontend/Dockerfile))

---

## Step 1: Push Your Repository to GitHub

Create an empty repository on GitHub (e.g. `https://github.com/revansai25-ux/restaurant-rms`), then link and push from your local project root:

```powershell
git remote add origin https://github.com/revansai25-ux/restaurant-rms.git
git push -u origin main
```

---

## Step 2: Create a Railway Project & Add MySQL

1. Sign in to [railway.com](https://railway.com) with your GitHub account.
2. Click **New Project** -> **Add MySQL** (Wait ~15 seconds for MySQL to provision).
3. Keep the default MySQL service name (`MySQL`) so reference variables like `${{MySQL.MYSQLHOST}}` resolve automatically.

---

## Step 3: Deploy the Spring Boot Backend Service

1. In the same Railway project, click **+ New** -> **GitHub Repo** -> select `restaurant-rms`.
2. Open the new service -> **Settings**:
   - **Service Name:** `backend`
   - **Root Directory:** `/backend`
   - Railway auto-detects `backend/railway.json` and `backend/Dockerfile`.
3. Open **Variables** -> **RAW Editor** and paste:
   ```env
   DB_URL=jdbc:mysql://${{MySQL.MYSQLHOST}}:${{MySQL.MYSQLPORT}}/${{MySQL.MYSQLDATABASE}}?useSSL=false&allowPublicKeyRetrieval=true&serverTimezone=UTC&characterEncoding=UTF-8
   DB_USERNAME=${{MySQL.MYSQLUSER}}
   DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}
   JPA_DDL_AUTO=update
   APP_SEED_SAMPLE_DATA=true
   CORS_ALLOWED_ORIGINS=http://localhost:4200
   ```
4. Open **Settings** -> **Networking** -> **Generate Domain** (e.g., `https://backend-production-xxxx.up.railway.app`).
5. Wait for deployment to become **Active** and verify:
   - `https://<your-backend-domain>/actuator/health` -> `{"status":"UP"}`
   - `https://<your-backend-domain>/swagger-ui.html` -> OpenAPI Swagger UI
   - *(On first boot, Hibernate creates all 5 tables and `SampleDataSeeder` populates the 6 categories, 18 items, 10 tables, 10 customers, and 16 reservations once. Subsequent restarts preserve all data.)*

---

## Step 4: Deploy the Angular Frontend Service

1. In the same Railway project, click **+ New** -> **GitHub Repo** -> select the same `restaurant-rms` repo.
2. Open the new service -> **Settings**:
   - **Service Name:** `frontend`
   - **Root Directory:** `/frontend`
   - Railway auto-detects `frontend/railway.json` and `frontend/Dockerfile`.
3. Open **Variables** and add:
   ```env
   API_BASE_URL=https://<your-backend-domain>/api
   ```
   *(Replace `<your-backend-domain>` with the domain generated in Step 3.)*
4. Open **Settings** -> **Networking** -> **Generate Domain** (e.g., `https://frontend-production-xxxx.up.railway.app`).

---

## Step 5: Lock In Production CORS on Backend

1. Go back to the **`backend`** service -> **Variables**.
2. Update `CORS_ALLOWED_ORIGINS` to include your live frontend HTTPS URL:
   ```env
   CORS_ALLOWED_ORIGINS=https://<your-frontend-domain>,http://localhost:4200
   ```
3. Railway automatically redeploys the backend (~10 seconds). Open `https://<your-frontend-domain>` — your full-stack app is now live!

---

## Optional: Run the Exact Same Docker Stack Locally

If you have Docker Desktop installed, you can also run the full 3-container stack locally with:

```powershell
docker compose up --build
```
Then visit `http://localhost:4200` and `http://localhost:8080/swagger-ui.html`.
