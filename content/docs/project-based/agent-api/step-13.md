---
title: "ধাপ ১৩ — systemd ও Nginx"
description: "Gunicorn আর Celery-কে systemd সার্ভিস বানাও, Nginx দিয়ে বাইরের দরজা খোলো।"
icon: Server
---

## লক্ষ্য

systemd সার্ভিস বানালে সার্ভার রিবুট হলে বা প্রসেস ক্র্যাশ করলে সব নিজে থেকেই আবার চালু হবে।

## ১৩.১ Gunicorn সার্ভিস

```bash
sudo nano /etc/systemd/system/crew-gunicorn.service
```

```text
[Unit]
Description=Gunicorn for crew-django-project
After=network.target postgresql.service

[Service]
User=deploy
Group=deploy
WorkingDirectory=/home/deploy/crew-django-project
EnvironmentFile=/home/deploy/crew-django-project/.env
ExecStart=/home/deploy/crew-django-project/venv/bin/gunicorn config.wsgi:application --bind 127.0.0.1:8000 --workers 3 --timeout 60
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

Gunicorn-এ কোনো লম্বা কাজ চালানো হয় না (শুধু জব তৈরি করে ফিরে আসে), তাই `--timeout 60` যথেষ্ট।

## ১৩.২ Celery সার্ভিস

```bash
sudo nano /etc/systemd/system/crew-celery.service
```

```text
[Unit]
Description=Celery worker for crew-django-project
After=network.target redis-server.service postgresql.service

[Service]
User=deploy
Group=deploy
WorkingDirectory=/home/deploy/crew-django-project
EnvironmentFile=/home/deploy/crew-django-project/.env
ExecStart=/home/deploy/crew-django-project/venv/bin/celery -A config worker --loglevel=info --concurrency=2
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

`--concurrency=2` মানে একসাথে ২টি এজেন্ট জব চলবে। 2 GB RAM হলে `1` দাও, 4 GB বা বেশি হলে ২-৩ রাখা যায়।

## ১৩.৩ সার্ভিস চালু করো

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now crew-gunicorn crew-celery
sudo systemctl status crew-gunicorn crew-celery --no-pager
```

দুটিই `active (running)` দেখালে ঠিক আছে। লাইভ লগ দেখতে: `sudo journalctl -u crew-celery -f`

## ১৩.৪ Nginx কনফিগারেশন

```bash
sudo nano /etc/nginx/sites-available/crew
```

```text
server {
    listen 80;
    server_name api.yourdomain.com SERVER_IP;

    client_max_body_size 1m;

    location /static/ {
        alias /home/deploy/crew-django-project/staticfiles/;
    }

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

স্ট্যাটিক ফাইল সার্ভ করতে Nginx-কে হোম ফোল্ডারে ঢোকার অনুমতি দাও এবং সাইট চালু করো:

```bash
sudo chmod o+x /home/deploy
sudo ln -s /etc/nginx/sites-available/crew /etc/nginx/sites-enabled/
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl reload nginx
```

`nginx -t`-এ `syntax is ok` আসতে হবে।

## চেকপয়েন্ট (নিজের কম্পিউটার থেকে)

```bash
curl -X POST http://SERVER_IP/api/start-agent/ -H 'Content-Type: application/json' -H 'X-API-Key: আপনার-এপিআই-কী' -d '{"topic": "AI Trends 2026"}'
```

`job_id` ও `PENDING` এলে পুরো চেইন (Nginx → Gunicorn → Redis → Celery) কাজ করছে। সার্ভারে `sudo journalctl -u crew-celery -f` চালিয়ে দেখো worker টাস্কটি ধরেছে, তারপর `job-status` এন্ডপয়েন্টে `COMPLETED` পর্যন্ত অপেক্ষা করো।

## সমস্যা হলে

| সমস্যা | কারণ | সমাধান |
| --- | --- | --- |
| `502 Bad Gateway` | Gunicorn বন্ধ/ক্র্যাশ | `systemctl status crew-gunicorn`, `journalctl -u crew-gunicorn -n 50` |
| `502` আর Gunicorn চলছে | ভুল socket/port | `curl 127.0.0.1:8000` চালিয়ে দেখো |
| জব `PENDING` | Celery বা Redis বন্ধ | `systemctl status crew-celery`, `redis-cli ping` |
| Nginx `syntax is ok` নয় | কনফিগে ভুল | `sudo nginx -t`-এর লাইন ধরে ঠিক করো |
| স্ট্যাটিক ফাইল 403 | home ফোল্ডার পারমিশন | `sudo chmod o+x /home/deploy` |

## চেকলিস্ট

- [ ] Gunicorn ও Celery `active (running)`
- [ ] `nginx -t` পাস
- [ ] বাইরের curl-এ `job_id` + `PENDING`
- [ ] worker লগে টাস্ক রিসিভ হয়েছে

➡️ পরের ধাপ: [ধাপ ১৪ — HTTPS ও ক্লায়েন্ট ইন্টিগ্রেশন](/docs/project-based/agent-api/step-14)