---
title: "ধাপ ২: AI দিয়ে Docker ফাইল"
description: "কপি-পেস্ট প্রম্পট দিয়ে AI এডিটরকে দিয়ে Dockerfile, compose আর settings বানিয়ে নেওয়া।"
icon: Sparkles
---

## প্রম্পট ১: সব ফাইল একবারে বানানো

এডিটরের AI চ্যাট বা Agent মোডে পুরোটা কপি করে পেস্ট করুন:

```text
This is a fresh Django project. Project package is "config", app is "products".
Prepare it for production deployment on Dokploy using Docker Compose.

1. Small demo so I can test the database:
   - In products: a Product model (name, price, created_at), register it in admin.
   - A homepage view at "/" that shows "Hello from Docker" and the number of products.
   - Add "products" to INSTALLED_APPS.

2. settings.py — read everything from environment variables:
   - DJANGO_SECRET_KEY, DEBUG (default "0"), ALLOWED_HOSTS and CSRF_TRUSTED_ORIGINS
     (comma-separated, ignore empty values)
   - PostgreSQL: DB_NAME, DB_USER, DB_PASSWORD, DB_HOST (default "localhost"), DB_PORT (default "5432")
   - REDIS_URL (default "redis://localhost:6379/0")
   - SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
   - WhiteNoise for static files (middleware right after SecurityMiddleware),
     STATIC_ROOT = BASE_DIR / "staticfiles", MEDIA_ROOT = BASE_DIR / "media"

3. requirements.txt: Django, gunicorn, psycopg[binary], redis, whitenoise

4. entrypoint.sh: if RUN_MIGRATIONS=1, run "migrate --noinput" and
   "collectstatic --noinput", then exec "$@". Use LF line endings.

5. Dockerfile: python:3.12-slim, install requirements, copy code,
   fix CRLF in entrypoint.sh with sed and chmod +x it,
   ENTRYPOINT entrypoint.sh,
   CMD gunicorn config.wsgi:application --bind 0.0.0.0:8000 --workers 3

6. docker-compose.yml (FOR DOKPLOY / PRODUCTION):
   - services: db (postgres:16), redis (redis:7), web (build: .)
   - NO "ports:" anywhere. NO "container_name:" anywhere.
   - db: env POSTGRES_DB/USER/PASSWORD from ${DB_NAME}/${DB_USER}/${DB_PASSWORD},
     named volume for data, healthcheck with pg_isready (use $$ to escape variables)
   - web: all env vars from ${...}, DB_HOST=db, REDIS_URL=redis://redis:6379/0,
     RUN_MIGRATIONS=1, depends_on db with condition service_healthy,
     named volume for /app/media, restart unless-stopped, memory limit 512m
   - restart: unless-stopped on all services

7. docker-compose.dev.yml (FOR MY LOCAL COMPUTER ONLY):
   - same services, but web uses "python manage.py runserver 0.0.0.0:8000",
     ports "8000:8000", DEBUG=1, mounts code with ".:/app",
     hard-coded simple dev passwords are OK here

8. .dockerignore and .gitignore: .env, venv/, .venv/, __pycache__/, *.pyc,
   db.sqlite3, staticfiles/, media/, .git (only in .dockerignore)

9. .env.example listing every variable with empty values (no real secrets).

Do not put any real secret in any file. When done, list every file you
created or changed with one line explaining each.
```

> 💡 চাইলে প্রম্পটটা বাংলাতেও লিখতে পারেন, AI বুঝবে। তবে কোডের কাজে ইংরেজি প্রম্পটে ফল সাধারণত বেশি নির্ভুল আসে।

## প্রম্পট ২: AI-কে দিয়ে নিজের কাজ নিজে যাচাই করানো

AI কাজ শেষ করার পর এটা পাঠান:

```text
Check your work against this list and fix anything that fails:
- docker-compose.yml has no "ports:" and no "container_name:"
- gunicorn binds to 0.0.0.0:8000, not 127.0.0.1
- healthcheck uses $$ not $
- .env is in .gitignore
- WhiteNoise middleware is right after SecurityMiddleware
- CSRF_TRUSTED_ORIGINS and ALLOWED_HOSTS ignore empty strings
- entrypoint.sh has LF line endings
Reply with PASS/FAIL for each line.
```

শেষে ফোল্ডারে এই ফাইলগুলো থাকার কথা:

```text
myshop/
├── config/            (settings.py বদলানো)
├── products/          (model, view, admin)
├── manage.py
├── requirements.txt
├── entrypoint.sh
├── Dockerfile
├── docker-compose.yml        ← সার্ভারের জন্য
├── docker-compose.dev.yml    ← নিজের কম্পিউটারের জন্য
├── .dockerignore
├── .gitignore
└── .env.example
```

**দুটো compose ফাইলের পার্থক্য এক লাইনে:** dev ফাইলে `ports: 8000:8000` থাকে যাতে আপনি ব্রাউজারে খুলতে পারেন। প্রোডাকশন ফাইলে কোনো `ports` থাকে না, কারণ সেখানে Dokploy-এর Traefik ডোমেইন দিয়ে ভেতর থেকেই অ্যাপের কাছে পৌঁছে যায়।

---

**পরের ধাপ →** [ধাপ ৩: নিজের কম্পিউটারে টেস্ট](/docs/docker/basic/local-test)
