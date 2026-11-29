---
title: "ধাপ ৬ — Django + DRF সেটআপ"
description: "Django প্রজেক্ট, Django REST Framework, .env ভ্যারিয়েবল আর settings-এর প্রোডাকশন প্রস্তুতি।"
icon: Server
---

> **পর্ব ২ — Django API** শুরু। venv চালু আছে কি না দেখে নাও।

## লক্ষ্য

Django প্রজেক্ট আর DRF অ্যাপ তৈরি করা, আর সব গোপন কনফিগ `.env` থেকে পড়ার ব্যবস্থা করা।

## ৬.১ প্যাকেজ ইনস্টল ও প্রজেক্ট তৈরি

```bash
pip install django djangorestframework celery redis psycopg2-binary gunicorn
django-admin startproject config .
python manage.py startapp agents_app
```

শেষ কমান্ডের **শেষে ডট (.)** ভুলো না। এতে `manage.py` সরাসরি প্রজেক্ট রুটে বসে এবং `crew_core` ফোল্ডারের পাশেই থাকে।

## ৬.২ `.env`-এ নতুন ভ্যারিয়েবল

```text
DJANGO_SECRET_KEY=এখানে-লম্বা-র‍্যান্ডম-স্ট্রিং
DJANGO_DEBUG=True
DJANGO_ALLOWED_HOSTS=localhost,127.0.0.1
AGENT_API_KEY=আপনার-গোপন-এপিআই-কী
REDIS_URL=redis://localhost:6379/0
```

Secret key ও API key বানানোর সহজ উপায়:

```bash
python -c "import secrets; print(secrets.token_urlsafe(50))"
```

প্রতিবার চালিয়ে আলাদা আলাদা মান নাও: একটা `DJANGO_SECRET_KEY`-এর জন্য, আরেকটা `AGENT_API_KEY`-এর জন্য।

## ৬.৩ `config/settings.py` পরিবর্তন

ফাইলের একদম উপরের দিকের ইমপোর্টের জায়গা এভাবে বদলাও:

```python
import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / '.env')

SECRET_KEY = os.getenv('DJANGO_SECRET_KEY', 'dev-only-insecure-key')
DEBUG = os.getenv('DJANGO_DEBUG', 'True') == 'True'
ALLOWED_HOSTS = os.getenv('DJANGO_ALLOWED_HOSTS', 'localhost,127.0.0.1').split(',')
```

`INSTALLED_APPS`-এর শেষে দুটি লাইন যোগ করো:

```python
INSTALLED_APPS = [
    # ... Django-র ডিফল্ট অ্যাপগুলো যেমন আছে তেমনই থাকবে ...
    'rest_framework',
    'agents_app',
]
```

ফাইলের একদম শেষে যোগ করো:

```python
# ডেভেলপমেন্টে SQLite, DB_NAME সেট থাকলে PostgreSQL (প্রোডাকশনে)
if os.getenv('DB_NAME'):
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.postgresql',
            'NAME': os.getenv('DB_NAME'),
            'USER': os.getenv('DB_USER'),
            'PASSWORD': os.getenv('DB_PASSWORD'),
            'HOST': os.getenv('DB_HOST', 'localhost'),
            'PORT': os.getenv('DB_PORT', '5432'),
        }
    }

STATIC_ROOT = BASE_DIR / 'staticfiles'

AGENT_API_KEY = os.getenv('AGENT_API_KEY', '')
```

## চেকপয়েন্ট

```bash
python manage.py check
```

`System check identified no issues` দেখালে ধাপ ৬ শেষ।

## সমস্যা হলে

| সমস্যা | কারণ | সমাধান |
| --- | --- | --- |
| `manage.py` রুটে নেই | `startproject`-এ ডট দেওয়া হয়নি | `django-admin startproject config .` আবার চালাও |
| `ModuleNotFoundError: rest_framework` | DRF ইনস্টল হয়নি | `pip install djangorestframework` |
| `SECRET_KEY` খালি | `.env` লোড হয়নি | `BASE_DIR / '.env'` পাথ ঠিক আছে কি না দেখো |
| `psycopg2` ইনস্টল হয় না | PostgreSQL dev হেডার নেই | Ubuntu-তে `sudo apt install libpq-dev` |

## চেকলিস্ট

- [ ] `manage.py` রুটে আছে
- [ ] `rest_framework` ও `agents_app` `INSTALLED_APPS`-এ
- [ ] `.env` থেকে `SECRET_KEY`/`DEBUG`/`ALLOWED_HOSTS` পড়ছে
- [ ] `python manage.py check` পাস

➡️ পরের ধাপ: [ধাপ ৭ — AgentJob মডেল](/docs/project-based/agent-api/step-7)