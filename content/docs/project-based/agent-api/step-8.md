---
title: "ধাপ ৮ — Redis ও Celery কনফিগ"
description: "Redis চালু করে Django-র সাথে Celery অ্যাপ জুড়ে দাও, টাইম লিমিটসহ।"
icon: RefreshCw
---

## লক্ষ্য

Redis broker আর Celery worker-কে Django-র সাথে জোড়া দেওয়া, যাতে লম্বা এজেন্ট কাজ ব্যাকগ্রাউন্ডে চলে।

## ৮.১ Redis চালু করো (লোকাল মেশিনে)

Ubuntu/WSL-এ:

```bash
sudo apt update && sudo apt install -y redis-server
sudo service redis-server start
redis-cli ping
```

উত্তরে `PONG` এলে Redis ঠিক আছে। Docker থাকলে বিকল্প: `docker run -d --name redis -p 6379:6379 redis:7`

## ৮.২ `config/celery.py` (নতুন ফাইল)

```python
import os
from celery import Celery

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')

app = Celery('config')
app.config_from_object('django.conf:settings', namespace='CELERY')
app.autodiscover_tasks()
```

## ৮.৩ `config/__init__.py` (সম্পূর্ণ প্রতিস্থাপন করো)

```python
from .celery import app as celery_app

__all__ = ('celery_app',)
```

এটি Django চালু হলেই Celery অ্যাপ লোড নিশ্চিত করে।

## ৮.৪ `settings.py`-তে Celery সেটিংস (ফাইলের শেষে)

```python
CELERY_BROKER_URL = os.getenv('REDIS_URL', 'redis://localhost:6379/0')
CELERY_TASK_SOFT_TIME_LIMIT = 300   # ৫ মিনিটে নরম সতর্কতা
CELERY_TASK_TIME_LIMIT = 330        # ৫.৫ মিনিটে জোর করে বন্ধ
CELERY_WORKER_PREFETCH_MULTIPLIER = 1
CELERY_BROKER_CONNECTION_RETRY_ON_STARTUP = True
```

- `SOFT_TIME_LIMIT`: সময় পার হলে টাস্কের ভেতরে একটি Exception ওঠে, যা ধরে জবকে `FAILED` করা যায়।
- `TIME_LIMIT`: এরপরও আটকে থাকলে Celery প্রসেসটিই বন্ধ করে দেয়।
- `PREFETCH_MULTIPLIER = 1`: লম্বা টাস্কে একটি ওয়ার্কার একসাথে একাধিক টাস্ক আটকে রাখবে না।

## চেকপয়েন্ট

```bash
celery -A config worker --loglevel=info
```

টার্মিনালে `celery@... ready.` লেখা এলে Celery ওয়ার্কার Redis-এর সাথে যুক্ত। (এখনকার জন্য `Ctrl+C` দিয়ে বন্ধ করো। Windows হলে শেষে `--pool=solo` যোগ করো।)

## সমস্যা হলে

| সমস্যা | কারণ | সমাধান |
| --- | --- | --- |
| `redis-cli` পাওয়া যাচ্ছে না | redis-tools নেই | `sudo apt install redis-tools` |
| `Connection refused` | Redis চালু নেই | `sudo service redis-server start` |
| worker উঠছে না | Django settings ইমপোর্ট হচ্ছে না | `DJANGO_SETTINGS_MODULE=config.settings` আছে কি না দেখো |
| Windows-এ worker আটকে থাকে | prefork pool সাপোর্ট নেই | `--pool=solo` দাও |

## চেকলিস্ট

- [ ] `redis-cli ping` → `PONG`
- [ ] `config/celery.py` ও `config/__init__.py` তৈরি
- [ ] `CELERY_*` সেটিংস যোগ করা
- [ ] `celery -A config worker --loglevel=info` চলে

➡️ পরের ধাপ: [ধাপ ৯ — Celery টাস্ক](/docs/project-based/agent-api/step-9)