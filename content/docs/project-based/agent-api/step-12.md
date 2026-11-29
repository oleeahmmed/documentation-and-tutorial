---
title: "ধাপ ১২ — PostgreSQL ও কোড আপলোড"
description: "ডাটাবেস ইউজার, প্রাইভেট রিপো থেকে কোড, venv, প্রোডাকশন .env আর Gunicorn হাতে চালিয়ে পরীক্ষা।"
icon: Database
---

## লক্ষ্য

সার্ভারে ডাটাবেস, কোড ও প্রোডাকশন কনফিগ বসানো — এবং Gunicorn দিয়ে Django ঠিকঠাক চলছে কি না হাতে-কলমে দেখা।

## ১২.১ PostgreSQL ডাটাবেস ও ইউজার তৈরি

```bash
sudo -u postgres psql
```

`psql` প্রম্পটে একটি একটি করে চালাও (পাসওয়ার্ড নিজে শক্তিশালী কিছু দাও):

```sql
CREATE USER crewuser WITH PASSWORD 'শক্তিশালী-পাসওয়ার্ড';
CREATE DATABASE crewdb OWNER crewuser;
\q
```

## ১২.২ কোড সার্ভারে তোলা

প্রথমে নিজের কম্পিউটারে (venv চালু থাকা অবস্থায়) ডিপেন্ডেন্সি ফাইল বানাও এবং প্রজেক্টটি একটি **প্রাইভেট** GitHub রিপোজিটরিতে পুশ করো:

```bash
pip freeze > requirements.txt
git init
git add .
git commit -m 'first version'
```

`.gitignore` থাকায় `.env` ও `venv/` পুশ হবে না। এবার সার্ভারে:

```bash
cd ~
git clone https://github.com/আপনার-ইউজারনেম/আপনার-রিপো.git crew-django-project
cd crew-django-project
```

(GitHub ব্যবহার না করলে নিজের কম্পিউটার থেকে `rsync -av --exclude venv --exclude .env ./ deploy@SERVER_IP:~/crew-django-project/` দিয়েও পাঠাতে পারো।)

## ১২.৩ venv ও প্যাকেজ ইনস্টল

```bash
python3 -m venv venv
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
```

CrewAI ইনস্টলে কয়েক মিনিট লাগতে পারে।

## ১২.৪ প্রোডাকশন `.env` ফাইল

```bash
nano .env
```

```text
DJANGO_SECRET_KEY=নতুন-র‍্যান্ডম-সিক্রেট
DJANGO_DEBUG=False
DJANGO_ALLOWED_HOSTS=SERVER_IP,127.0.0.1,api.yourdomain.com
AGENT_API_KEY=নতুন-শক্তিশালী-এপিআই-কী
REDIS_URL=redis://localhost:6379/0
DB_NAME=crewdb
DB_USER=crewuser
DB_PASSWORD=ধাপ-১২.১-এর-পাসওয়ার্ড
OPENAI_API_KEY=sk-আপনার-কী
CREW_MODEL=gpt-4o-mini
```

ডোমেইন না থাকলে `api.yourdomain.com` বাদ দাও। **লোকাল মেশিনের Secret ও API Key সার্ভারে আবার ব্যবহার করো না** — নতুন বানাও। তারপর ফাইলটি শুধু নিজের জন্য পাঠযোগ্য করো:

```bash
chmod 600 .env
```

## ১২.৫ মাইগ্রেশন ও স্ট্যাটিক ফাইল

```bash
python manage.py migrate
python manage.py collectstatic --noinput
python manage.py createsuperuser
```

## ১২.৬ Gunicorn হাতে চালিয়ে পরীক্ষা

```bash
gunicorn config.wsgi:application --bind 127.0.0.1:8000
```

আরেকটি SSH টার্মিনালে:

```bash
curl -i http://127.0.0.1:8000/api/job-status/00000000-0000-0000-0000-000000000000/ -H 'X-API-Key: আপনার-এপিআই-কী'
```

`404 Job not found` JSON এলে Django, ডাটাবেস ও API key সব ঠিক আছে। এবার Gunicorn-কে `Ctrl+C` দিয়ে বন্ধ করো।

## চেকপয়েন্ট

মাইগ্রেশন এরর ছাড়া শেষ হয়েছে এবং উপরের curl `404` JSON দিয়েছে।

## সমস্যা হলে

| সমস্যা | কারণ | সমাধান |
| --- | --- | --- |
| `connection refused` PostgreSQL-এ | ভুল `DB_*` মান | `.env` মিলিয়ে দেখো, `systemctl status postgresql` |
| `DisallowedHost` | `DJANGO_ALLOWED_HOSTS`-এ IP নেই | IP/ডোমেইন যোগ করে Gunicorn আবার চালাও |
| `collectstatic` এরর | `STATIC_ROOT` নেই | settings-এ `STATIC_ROOT` যোগ করো |
| Gunicorn `ModuleNotFoundError` | venv activate হয়নি | `source venv/bin/activate` |
| `psycopg2` ইনস্টল ব্যর্থ | libpq-dev নেই | `sudo apt install libpq-dev` |

## চেকলিস্ট

- [ ] `crewdb` ও `crewuser` তৈরি
- [ ] কোড সার্ভারে, `.env`-এ প্রোডাকশন মান আর `chmod 600`
- [ ] `migrate`, `collectstatic`, `createsuperuser` সফল
- [ ] Gunicorn curl-এ `404 Job not found`

➡️ পরের ধাপ: [ধাপ ১৩ — systemd ও Nginx](/docs/project-based/agent-api/step-13)