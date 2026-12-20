---
title: "পর্ব ১: Django প্রজেক্ট প্রস্তুত"
description: settings.py, entrypoint, Dockerfile, ignore ফাইল আর docker-compose আগে বনাম পরে — প্রতিটা প্রজেক্টে একবার।
icon: FileCode
---

এই কাজটা নিজের কম্পিউটারে, প্রতিটা প্রজেক্টে একবার করতে হয়। উদাহরণ `shop` দিয়ে।

> 💡 **সহজ পথ:** নিচের সব ফাইল হাতে না লিখে AI এডিটরকে দিয়ে বানিয়ে নিতে পারেন। [Basic গাইডের প্রম্পট](/docs/docker/basic/ai-prompts) কপি করে দিন, শুধু প্রজেক্টের নাম বদলে নিন। নিচের কোডগুলো তখন যাচাই করার রেফারেন্স হিসেবে কাজে লাগবে।

## ১.১ ফোল্ডার কাঠামো

```text
shop/
├── manage.py
├── shop/
│   ├── settings.py
│   └── wsgi.py
├── requirements.txt
├── Dockerfile
├── entrypoint.sh
├── docker-compose.yml        ← প্রোডাকশনের জন্য (Dokploy এটা চালাবে)
├── docker-compose.dev.yml    ← নিজের কম্পিউটারে চালানোর জন্য
├── .dockerignore
├── .env                      ← শুধু লোকালে থাকবে, GitHub-এ যাবে না
├── .env.example              ← কোন কোন ভেরিয়েবল লাগে তার তালিকা, GitHub-এ যাবে
└── .gitignore
```

## ১.২ requirements.txt

```text
Django>=5.0
gunicorn
psycopg[binary]
redis
whitenoise
celery          # Celery ব্যবহার না করলে বাদ দিন
```

## ১.৩ settings.py-তে পরিবর্তন

```python
import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", "dev-only-insecure-key")
DEBUG = os.environ.get("DEBUG", "0") == "1"

# কোন ডোমেইন থেকে সাইট খোলা যাবে
ALLOWED_HOSTS = [h for h in os.environ.get("ALLOWED_HOSTS", "localhost,127.0.0.1").split(",") if h]

# HTTPS-এ ফর্ম বা অ্যাডমিন লগইনের জন্য জরুরি
CSRF_TRUSTED_ORIGINS = [o for o in os.environ.get("CSRF_TRUSTED_ORIGINS", "").split(",") if o]

# Traefik HTTPS বন্ধ করে ভেতরে HTTP পাঠায়, Django-কে সেটা জানানো
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.postgresql",
        "NAME": os.environ.get("DB_NAME", "shop"),
        "USER": os.environ.get("DB_USER", "shop"),
        "PASSWORD": os.environ.get("DB_PASSWORD", ""),
        "HOST": os.environ.get("DB_HOST", "localhost"),
        "PORT": os.environ.get("DB_PORT", "5432"),
    }
}

REDIS_URL = os.environ.get("REDIS_URL", "redis://localhost:6379/0")
CELERY_BROKER_URL = REDIS_URL

# Static ফাইল (অ্যাডমিনের CSS ইত্যাদি)
STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
STORAGES = {
    "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
    "staticfiles": {"BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"},
}

# ইউজারের আপলোড করা ফাইল
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"
```

`MIDDLEWARE`-এ `SecurityMiddleware`-এর ঠিক পরে WhiteNoise যোগ করুন:

```python
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",   # ← এটা
    # ... বাকিগুলো আগের মতো
]
```

> 🪤 `ALLOWED_HOSTS` বা `CSRF_TRUSTED_ORIGINS` না দিলে সাইট খুলবে, কিন্তু "Bad Request (400)" বা অ্যাডমিন লগইনে "CSRF verification failed" দেখাবে। `CSRF_TRUSTED_ORIGINS`-এ অবশ্যই `https://` সহ লিখতে হয়।
>
> 🪤 `SECURE_PROXY_SSL_HEADER` না দিলে Django ভাবে রিকোয়েস্ট HTTP-তে এসেছে। তখন রিডাইরেক্ট লুপ বা CSRF এরর হয়।

## ১.৪ entrypoint.sh

container চালু হওয়ার সময় migrate আর collectstatic চালানোর স্ক্রিপ্ট:

```sh
#!/bin/sh
set -e

if [ "$RUN_MIGRATIONS" = "1" ]; then
  echo "Running migrations..."
  python manage.py migrate --noinput
  python manage.py collectstatic --noinput
fi

exec "$@"
```

শুধু `web` সার্ভিসে `RUN_MIGRATIONS=1` থাকবে, `worker`-এ থাকবে না। তাতে দুটো container একসাথে migrate চালিয়ে ঝামেলা করবে না।

> 🪤 **Windows ব্যবহারকারীদের জন্য:** Windows-এ সেভ করা ফাইলে লাইনের শেষে CRLF থাকে। তখন container এরর দেয় `exec ./entrypoint.sh: no such file or directory`, যদিও ফাইলটা আছে। নিচের Dockerfile-এ এটা নিজে থেকে ঠিক করার লাইন রাখা আছে।

## ১.৫ Dockerfile

```dockerfile
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# Windows-এর CRLF ঠিক করা + চালানোর অনুমতি দেওয়া
RUN sed -i 's/\r$//' /app/entrypoint.sh && chmod +x /app/entrypoint.sh

ENTRYPOINT ["/app/entrypoint.sh"]
CMD ["gunicorn", "shop.wsgi:application", "--bind", "0.0.0.0:8000", "--workers", "3", "--timeout", "60"]
```

> 🪤 gunicorn-কে `127.0.0.1:8000`-এ bind করলে container-এর বাইরে থেকে কেউ ঢুকতে পারে না, ফলে Traefik "Bad Gateway" দেখায়। সবসময় **`0.0.0.0`** দিন।

## ১.৬ .dockerignore, .gitignore, .env.example

**.dockerignore**

```text
.env
.git
venv/
.venv/
__pycache__/
*.pyc
*.sqlite3
media/
staticfiles/
```

**.gitignore**

```text
.env
venv/
.venv/
__pycache__/
*.sqlite3
media/
staticfiles/
```

**.env.example** (GitHub-এ যাবে, এতে আসল পাসওয়ার্ড থাকবে না)

```text
DJANGO_SECRET_KEY=
DEBUG=0
ALLOWED_HOSTS=
CSRF_TRUSTED_ORIGINS=
DB_NAME=
DB_USER=
DB_PASSWORD=
```

> 🪤 `.env` একবার GitHub-এ push হয়ে গেলে পরে মুছলেও পুরনো commit-এ থেকে যায়। এমন হলে সব পাসওয়ার্ড আর SECRET_KEY বদলে ফেলুন।

## ১.৭ docker-compose: আগে বনাম পরে

দুটো আলাদা ফাইল রাখবেন:

- **`docker-compose.dev.yml`** (আগে): নিজের কম্পিউটারে ডেভেলপমেন্টের জন্য
- **`docker-compose.yml`** (পরে): Dokploy এটা দিয়ে সার্ভারে চালাবে

### 🔴 আগে: `docker-compose.dev.yml`

```yaml
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_DB: shop
      POSTGRES_USER: shop
      POSTGRES_PASSWORD: devpassword
    ports:
      - "5433:5432"          # pgAdmin/DBeaver দিয়ে দেখার জন্য
    volumes:
      - pgdata_dev:/var/lib/postgresql/data

  redis:
    image: redis:7
    ports:
      - "6380:6379"

  web:
    build: .
    command: python manage.py runserver 0.0.0.0:8000   # ডেভেলপমেন্ট সার্ভার
    ports:
      - "8000:8000"          # ব্রাউজারে localhost:8000
    volumes:
      - .:/app               # কোড বদলালে সাথে সাথে দেখা যায়
    environment:
      DEBUG: "1"
      DB_HOST: db
      DB_NAME: shop
      DB_USER: shop
      DB_PASSWORD: devpassword
      REDIS_URL: redis://redis:6379/0
      RUN_MIGRATIONS: "1"
    depends_on:
      - db
      - redis

volumes:
  pgdata_dev:
```

চালাবেন এভাবে:

```bash
docker compose -f docker-compose.dev.yml up --build
```

### 🟢 পরে: `docker-compose.yml` (Dokploy-র জন্য)

```yaml
services:
  db:
    image: postgres:16
    restart: unless-stopped
    environment:
      POSTGRES_DB: ${DB_NAME}
      POSTGRES_USER: ${DB_USER}
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U $${POSTGRES_USER} -d $${POSTGRES_DB}"]
      interval: 5s
      timeout: 5s
      retries: 10
    deploy:
      resources:
        limits:
          memory: 512m

  redis:
    image: redis:7
    restart: unless-stopped
    volumes:
      - redisdata:/data
    deploy:
      resources:
        limits:
          memory: 128m

  web:
    build: .
    restart: unless-stopped
    environment:
      DJANGO_SECRET_KEY: ${DJANGO_SECRET_KEY}
      DEBUG: "0"
      ALLOWED_HOSTS: ${ALLOWED_HOSTS}
      CSRF_TRUSTED_ORIGINS: ${CSRF_TRUSTED_ORIGINS}
      DB_HOST: db
      DB_NAME: ${DB_NAME}
      DB_USER: ${DB_USER}
      DB_PASSWORD: ${DB_PASSWORD}
      REDIS_URL: redis://redis:6379/0
      RUN_MIGRATIONS: "1"
    volumes:
      - media:/app/media
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_started
    deploy:
      resources:
        limits:
          memory: 512m

  worker:                      # Celery না থাকলে এই পুরো অংশ মুছে দিন
    build: .
    restart: unless-stopped
    command: celery -A shop worker -l info --concurrency 2
    environment:
      DJANGO_SECRET_KEY: ${DJANGO_SECRET_KEY}
      DB_HOST: db
      DB_NAME: ${DB_NAME}
      DB_USER: ${DB_USER}
      DB_PASSWORD: ${DB_PASSWORD}
      REDIS_URL: redis://redis:6379/0
    volumes:
      - media:/app/media
    depends_on:
      db:
        condition: service_healthy
    deploy:
      resources:
        limits:
          memory: 384m

volumes:
  pgdata:
  redisdata:
  media:
```

### 🔍 কী বদলাল আর কেন

| বিষয় | আগে (dev) | পরে (Dokploy) | কেন |
| --- | --- | --- | --- |
| `web`-এর `ports: 8000:8000` | আছে | **মুছে দেওয়া** | Traefik ডোমেইন দেখে ভেতরের নেটওয়ার্ক দিয়েই 8000-এ পৌঁছায়। পোর্ট খুললে একই সার্ভারে দুটো প্রজেক্ট 8000 নিয়ে মারামারি করবে |
| `db`-এর `ports` | আছে | **মুছে দেওয়া** | ডাটাবেস ইন্টারনেটে খোলা রাখা বিপজ্জনক |
| `redis`-এর `ports` | আছে | **মুছে দেওয়া** | পাসওয়ার্ডহীন Redis খোলা থাকলে সার্ভার হ্যাক হওয়ার পথ |
| `.:/app` volume | আছে | **মুছে দেওয়া** | সার্ভারে কোড image-এর ভেতরেই থাকে |
| `runserver` | আছে | **gunicorn** (Dockerfile-এর CMD) | runserver প্রোডাকশনের জন্য নয় |
| পাসওয়ার্ড | ফাইলে সরাসরি লেখা | `${DB_PASSWORD}` | আসল মান আসবে Dokploy-র Environment ট্যাব থেকে |
| `restart: unless-stopped` | নেই | আছে | রিবুট বা ক্র্যাশের পর নিজে থেকে চালু হবে |
| `healthcheck` + `service_healthy` | নেই | আছে | Postgres প্রস্তুত না হওয়া পর্যন্ত Django অপেক্ষা করবে |
| memory limit | নেই | আছে | এক প্রজেক্টের বাগ পুরো সার্ভারের RAM খেতে পারবে না |
| `media` volume | নেই | আছে | আপলোড করা ছবি পরের ডিপ্লয়ে হারাবে না |
| `DEBUG` | "1" | "0" | প্রোডাকশনে DEBUG চালু থাকলে এরর পেজে সব সেটিং দেখা যায় |

> 🪤 healthcheck-এ `$${POSTGRES_USER}` লিখতে হয়, দুটো `$` দিয়ে। একটা `$` দিলে compose ভেরিয়েবলটা ফাইল পড়ার সময়েই বসিয়ে দেয়।
>
> 🪤 compose ফাইলে `container_name:` লিখবেন না। একই সার্ভারে দুটো প্রজেক্টে একই নাম হলে সংঘর্ষ হয়।
>
> 🪤 memory limit-এর মানগুলো শুরুর অনুমান। এক প্রজেক্টে মোটামুটি দেড় GB, ৪ GB সার্ভারে দুটো প্রজেক্ট। পরে Monitoring দেখে ঠিক করবেন।

## ১.৮ লোকালি টেস্ট

```bash
cp .env.example .env     # তারপর .env-এ মান বসান (ALLOWED_HOSTS=localhost)
docker compose up --build
```

প্রোডাকশন ফাইলে পোর্ট নেই, তাই ব্রাউজারে খুলবে না। লগে `Booting worker` দেখালে আর কোনো এরর না থাকলেই যথেষ্ট। `Ctrl+C` চেপে বন্ধ করুন।

## ১.৯ GitHub-এ প্রাইভেট রিপোতে push

```bash
git add .
git status          # নিশ্চিত হোন .env তালিকায় নেই!
git commit -m "Docker setup for production"
git push origin main
```

চারটা প্রজেক্টেই এই পুরো পর্বের কাজ করুন। শুধু `shop` নামটা বদলাবে (Dockerfile-এ `shop.wsgi`, worker-এ `celery -A shop`)।

---

**পরের ধাপ →** [পর্ব ২: VPS, DNS, ফায়ারওয়াল আর প্রস্তুতি](/docs/docker/practical/servers)
