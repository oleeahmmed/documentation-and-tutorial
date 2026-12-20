---
title: "পর্ব ৯: সমস্যা ও সমাধান + চেকলিস্ট"
description: যা দেখছেন তা থেকে কারণ খোঁজা, আর পুরো সেটআপের শেষ চেকলিস্ট।
icon: LifeBuoy
---

**দেখার ক্রম:** Deployments ট্যাব → Logs (`web`) → Logs (`worker`) → Monitoring।

> 💡 এরর বুঝতে না পারলে লগটা কপি করে AI এডিটরকে দিন — প্রম্পট আছে [এখানে](/docs/docker/basic/fix-with-ai)।

## সমস্যা আর কারণ

| যা দেখছেন | সম্ভাব্য কারণ | সমাধান |
| --- | --- | --- |
| `Bad Request (400)` | `ALLOWED_HOSTS`-এ ডোমেইন নেই | Environment ঠিক করে আবার Deploy |
| অ্যাডমিন লগইনে `CSRF verification failed` | `CSRF_TRUSTED_ORIGINS`-এ `https://` নেই, বা `SECURE_PROXY_SSL_HEADER` নেই | [পর্ব ১](/docs/docker/practical/django-ready) |
| `Bad Gateway` | gunicorn `127.0.0.1`-এ, Domains-এ ভুল পোর্ট বা সার্ভিস, অথবা web ক্র্যাশ করছে | Dockerfile CMD, Domains ট্যাব, Logs |
| Traefik-এর `404 page not found` | Domains-এ ডোমেইন নেই, বা DNS ভুল সার্ভারে যাচ্ছে | [পর্ব ২](/docs/docker/practical/servers) আর [পর্ব ৬](/docs/docker/practical/deploy-projects) |
| অ্যাডমিন পেজে CSS নেই | WhiteNoise নেই বা collectstatic চলেনি | পর্ব ১, `RUN_MIGRATIONS=1` |
| সাইটে "Not secure" | DNS তখনো আসেনি, বা Cloudflare-এর কমলা মেঘ চালু | কিছুক্ষণ অপেক্ষা, ধূসর মেঘ |
| `connection refused` (db) | `DB_HOST=db` নেই, বা healthcheck নেই | পর্ব ১-এর compose |
| `password authentication failed` | প্রথম ডিপ্লয়ের পর `DB_PASSWORD` বদলানো | পুরনো পাসওয়ার্ড ফিরিয়ে দিন (ডেটা থাকলে volume মুছবেন না!) |
| `entrypoint.sh: no such file` | Windows-এর CRLF | Dockerfile-এর `sed` লাইন |
| Build `Killed` / `exit 137` | RAM শেষ | Swap ([পর্ব ২](/docs/docker/practical/servers)), limit কমানো, বড় সার্ভার |
| Deploy অনেকক্ষণ "queued" | একই সার্ভারে আরেকটা build চলছে | অপেক্ষা করুন |
| রিপো তালিকায় নেই | GitHub App-কে অনুমতি দেওয়া হয়নি | [পর্ব ৪](/docs/docker/practical/github) |
| প্রজেক্ট অফিস সার্ভারে চলে গেছে | Server ড্রপডাউন বেছে নেওয়া হয়নি | সার্ভিস মুছে সঠিক সার্ভারে আবার বানান |
| `${DB_PASSWORD}` খালি আসছে | Environment-এ নাম ভুল বা Save হয়নি | বানান মিলিয়ে Save, আবার Deploy |
| পুশ করলেও অটো-ডিপ্লয় হয় না | Autodeploy বন্ধ, বা GitHub App-এর পরে প্যানেলের ডোমেইন বদলানো | [পর্ব ৩](/docs/docker/practical/office-dokploy) আর [পর্ব ৭](/docs/docker/practical/how-it-runs) |
| Remote Server Setup ব্যর্থ | অফিসের IP থেকে 22 বন্ধ, বা key ভুল জায়গায় | [পর্ব ৫](/docs/docker/practical/remote-servers) |
| টার্মিনালে `permission denied` | `sudo` বাদ পড়েছে | কমান্ডের শুরুতে `sudo` দিন; পাইপ থাকলে `sudo` বসবে পাইপের পরে |

## শেষ চেকলিস্ট

**প্রতিটা Django প্রজেক্টে**

- [ ] settings.py env থেকে পড়ে; `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, `SECURE_PROXY_SSL_HEADER`, WhiteNoise আছে
- [ ] Dockerfile-এ gunicorn `0.0.0.0:8000`-এ
- [ ] `docker-compose.yml`-এ কোনো `ports:` বা `container_name:` নেই; healthcheck আর memory limit আছে
- [ ] `.env` gitignore-এ আছে

**সার্ভারে**

- [ ] Dokploy শুধু VPS-1-এ
- [ ] প্যানেল HTTPS ডোমেইনে চলে, পোর্ট 3000 বন্ধ
- [ ] GitHub App শুধু নির্দিষ্ট রিপোর অনুমতি পেয়েছে
- [ ] Server-1 আর Server-2-এর ভ্যালিডেশনে সব সবুজ
- [ ] VPS-2 আর VPS-3-এ swap আছে
- [ ] প্রতিটা প্রজেক্ট বানানোর সময় Server ড্রপডাউন বেছে নেওয়া হয়েছে
- [ ] ব্যাকআপ cron চালু, আর অন্তত একবার রিস্টোর পরীক্ষা করা হয়েছে

---

**শুরুর পাতায় ফিরুন →** [৩ সার্ভারে প্র্যাক্টিক্যাল ডিপ্লয়](/docs/docker/practical)
