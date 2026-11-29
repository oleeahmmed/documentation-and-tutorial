---
title: "ধাপ ১৪ — HTTPS ও ক্লায়েন্ট ইন্টিগ্রেশন"
description: "Certbot দিয়ে HTTPS, প্রোডাকশন সিকিউরিটি, পোলিং ক্লায়েন্ট, আপডেট রুটিন আর পুরো সিস্টেমের ট্রাবলশুটিং।"
icon: Globe
---

## লক্ষ্য

API-কে HTTPS-এ লাইভ করা, Django-র প্রোডাকশন সিকিউরিটি সেট করা, আর ক্লায়েন্ট কীভাবে কল করবে তার উদাহরণ দেওয়া।

## ১৪.১ ডোমেইন ও HTTPS

ডোমেইনের DNS প্যানেলে একটি **A রেকর্ড** বানাও: `api` → `SERVER_IP`। DNS কার্যকর হলে (কয়েক মিনিট) সার্ভারে:

```bash
sudo apt install -y certbot python3-certbot-nginx
sudo certbot --nginx -d api.yourdomain.com
sudo certbot renew --dry-run
```

Certbot নিজেই Nginx কনফিগে HTTPS বসাবে ও HTTP থেকে HTTPS-এ রিডাইরেক্ট করবে। শেষ কমান্ডে `renew`-এর স্বয়ংক্রিয় নবায়ন পরীক্ষা হয়।

## ১৪.২ Django-র প্রোডাকশন সিকিউরিটি সেটিংস

HTTPS চালু হওয়ার **পরেই** `config/settings.py`-র শেষে যোগ করো (HTTPS-এর আগে করলে অ্যাডমিন লগইন কাজ করবে না):

```python
CSRF_TRUSTED_ORIGINS = [o for o in os.getenv('CSRF_TRUSTED_ORIGINS', '').split(',') if o]

if not DEBUG:
    SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
```

আর ধাপ ১০.৫-এর `REST_FRAMEWORK` সেটিংসে `NUM_PROXIES` যোগ করে এভাবে বদলাও:

```python
REST_FRAMEWORK = {
    'DEFAULT_THROTTLE_CLASSES': ['rest_framework.throttling.AnonRateThrottle'],
    'DEFAULT_THROTTLE_RATES': {'anon': '30/hour'},
    'NUM_PROXIES': 1,
}
```

**`NUM_PROXIES` কেন জরুরি:** Nginx-এর পেছনে Django সব রিকোয়েস্টে IP দেখে `127.0.0.1`। `NUM_PROXIES: 1` না দিলে সব ক্লায়েন্ট মিলে একটাই লিমিট ভাগ করে নেবে এবং কিছুক্ষণ পর সবাই ব্লক হবে।

সার্ভারের `.env`-তে যোগ করো এবং সব রিস্টার্ট করো:

```text
CSRF_TRUSTED_ORIGINS=https://api.yourdomain.com
```

```bash
cd ~/crew-django-project && git pull
sudo systemctl restart crew-gunicorn crew-celery
```

(তুমি `settings.py` সার্ভারে সরাসরি এডিট করলে `git pull` লাগবে না। তবে ভালো অভ্যাস হলো লোকালে বদলে `git push` করে সার্ভারে `pull` করা।)

## ১৪.৩ ক্লায়েন্ট কীভাবে ব্যবহার করবে

ক্লায়েন্টের **ব্যাকএন্ড** থেকে কল করতে হবে। `X-API-Key` কখনো ব্রাউজারের JavaScript-এ বসাবে না, কারণ সেখানে যে কেউ দেখে ফেলবে।

Python উদাহরণ (পোলিং):

```python
import time
import requests

BASE = 'https://api.yourdomain.com/api'
HEADERS = {'X-API-Key': 'আপনার-এপিআই-কী'}

job = requests.post(
    BASE + '/start-agent/',
    json={'topic': 'AI Trends 2026'},
    headers=HEADERS,
    timeout=30,
).json()
job_id = job['job_id']

while True:
    data = requests.get(BASE + '/job-status/' + job_id + '/', headers=HEADERS, timeout=30).json()
    if data['status'] in ('COMPLETED', 'FAILED'):
        break
    time.sleep(5)

print(data['status'])
print(data['result'] or data['error'])
```

পোলিংয়ের ব্যবধান ৫ সেকেন্ড রাখো। ঘণ্টায় ৩০ রিকোয়েস্টের লিমিট থাকায় অনেক ক্লায়েন্টের জন্য লিমিট বাড়াও বা ওয়েবহুক যোগ করো।

## ১৪.৪ কোড আপডেট করার নিয়ম (প্রতিবার)

```bash
cd ~/crew-django-project
git pull
source venv/bin/activate
pip install -r requirements.txt
python manage.py migrate
python manage.py collectstatic --noinput
sudo systemctl restart crew-gunicorn crew-celery
```

## ১৪.৫ লগ, মনিটরিং ও খরচ নিয়ন্ত্রণ

```bash
sudo journalctl -u crew-celery -n 100 --no-pager   # শেষ ১০০ লাইন
sudo journalctl -u crew-gunicorn -f                # লাইভ লগ
sudo tail -f /var/log/nginx/error.log
free -h                                            # মেমোরি
```

- তোমার LLM প্রোভাইডারের ড্যাশবোর্ডে **মাসিক বাজেট লিমিট** সেট করো। এজেন্ট যত টুল ও ধাপ চালায়, খরচ তত বাড়ে।
- `max_iter` (ধাপ ৩) ও Celery টাইম লিমিট (ধাপ ৮) তোমার খরচের প্রথম প্রতিরক্ষা।
- নিয়মিত ডাটাবেস ব্যাকআপ রাখো: `sudo -u postgres pg_dump crewdb > ~/backup_$(date +%F).sql`, এটি cron দিয়ে প্রতিদিন চালানো যায়।

## ১৪.৬ সমস্যা ও সমাধান

| সমস্যা | সম্ভাব্য কারণ | সমাধান |
| --- | --- | --- |
| `502 Bad Gateway` | Gunicorn বন্ধ | `sudo systemctl status crew-gunicorn` এবং `journalctl -u crew-gunicorn -n 50` দেখো |
| জব সবসময় `PENDING` | Celery বন্ধ বা Redis সংযোগ নেই | `systemctl status crew-celery` ও `redis-cli ping` চালাও |
| জব `FAILED`, `AuthenticationError` | LLM key লোড হয়নি | `.env`-এ `OPENAI_API_KEY` আছে কি না দেখো, তারপর `systemctl restart crew-celery` |
| `DisallowedHost` এরর | `DJANGO_ALLOWED_HOSTS`-এ ডোমেইন/IP নেই | `.env` ঠিক করে `crew-gunicorn` রিস্টার্ট |
| অ্যাডমিনে CSRF `403` | `CSRF_TRUSTED_ORIGINS` সেট নেই | ধাপ ১৪.২ দেখো |
| ওয়ার্কার হঠাৎ মারা যায় | RAM শেষ (OOM) | `sudo dmesg`-এ `Killed process` খোঁজো, `--concurrency` কমানো বা RAM বাড়াও |
| সবাই হঠাৎ `429` পাচ্ছে | `NUM_PROXIES` সেট নেই | ধাপ ১৪.২ দেখো |
| স্ট্যাটিক ফাইল (অ্যাডমিন CSS) আসছে না | `collectstatic` চালানো হয়নি বা home ফোল্ডার পারমিশন | `collectstatic` চালাও এবং `sudo chmod o+x /home/deploy` |

## সম্পূর্ণ প্রজেক্টের চূড়ান্ত চেকলিস্ট

- [ ] CrewAI এজেন্ট লোকালে চলছে (`python -m crew_core.research_crew`)
- [ ] Django API `start-agent` ও `job-status` কাজ করছে
- [ ] Celery ব্যাকগ্রাউন্ডে জব চালিয়ে ডাটাবেসে রেজাল্ট রাখছে
- [ ] VPS-এ Gunicorn ও Celery systemd সার্ভিস হিসেবে চলছে
- [ ] Nginx + HTTPS চালু, API key ও rate limit সক্রিয়
- [ ] `.env`, API key কোথাও GitHub-এ যায়নি

## পরবর্তী ধাপ

জব শেষে শুধু রেজাল্ট না, ভেতরে কোন এজেন্ট কোন ধাপে কত সময় আর টোকেন নিল তার রেকর্ড রাখতে [বোনাস — Observability ও Tracing](/docs/project-based/agent-api/observability) দেখো।

এরপর:

1. কাজ শেষ হলে ক্লায়েন্টের URL-এ রেজাল্ট পাঠানোর **Webhook**
2. **Docker Compose** দিয়ে পুরো স্ট্যাক এক কমান্ডে ডিপ্লয়
3. প্রতিটি ক্লায়েন্টের জন্য আলাদা API key ও ব্যবহার-সীমা

⬅️ প্রকল্পের শুরু: [Deploy Project — CrewAI Agent API](/docs/project-based/agent-api) / [Project Based](/docs/project-based)