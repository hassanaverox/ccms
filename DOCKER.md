# Running Averox Courtflow with Docker

## Quick start

From the project root (where `docker-compose.yml` is):

```bash
docker compose up --build
```

Leave off `-d` the first time so you see build and runtime logs. The app will be at **http://localhost:5000** once both containers are up.

To run in the background:

```bash
docker compose up --build -d
```

---

## If "nothing happened" or it fails

### 1. Run without `-d` to see logs

```bash
docker compose up --build
```

You’ll see build output and then logs from the `db` and `app` services. Any build or startup error will show here.

### 2. Check container status

```bash
docker compose ps -a
```

- **Up** = running.
- **Exited** = container started then stopped (check logs).

### 3. Check logs

All services:

```bash
docker compose logs -f
```

Only the app (if it keeps exiting):

```bash
docker compose logs app
```

Only the database:

```bash
docker compose logs db
```

### 4. Rebuild from scratch

If something is cached or broken:

```bash
docker compose down
docker compose build --no-cache
docker compose up
```

### 5. Windows: run from the right folder

Ensure you’re in the repo root (where `docker-compose.yml` and `Dockerfile` are):

```powershell
cd "d:\Averox\case management\Averox-Courtflow"
docker compose up --build
```

---

## Services

| Service | Port | Description        |
|---------|------|--------------------|
| `app`   | 5000 | Node app (API + UI) |
| `db`    | 5432 | PostgreSQL         |

DB URL (from inside Docker): `postgresql://averox:averox@db:5432/averox_courtflow`
