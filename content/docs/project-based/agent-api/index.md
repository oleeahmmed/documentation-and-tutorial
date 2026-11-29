---
title: "Deploy Project — CrewAI Agent API"
description: "১৪ ধাপে CrewAI রিসার্চ টিমকে Django REST API, Celery ও Redis দিয়ে ব্যাকগ্রাউন্ড জবে চালিয়ে VPS-এ লাইভ করো — শেষে বোনাস Observability ও Tracing।"
icon: Rocket
---

> Project 1–9-এ এজেন্ট বানানো শেখা হয়েছে। এবার সেই এজেন্টকে **অন্য যেকোনো অ্যাপ থেকে কল করার মতো API** বানিয়ে ইন্টারনেটে তোলার পালা।

## গল্প

ধরো তোমার একটা ক্লায়েন্ট আছে, যার ওয়েব অ্যাপে “AI রিপোর্ট” বাটন আছে। সে চায় বাটনে চাপ দিলে তোমার এজেন্ট টিম কাজ শুরু করুক — কিন্তু ব্রাউজার দুই মিনিট ধরে ঘুরে থাকবে না।

তোমার কাজ দুটো:

1. একটা API দেওয়া, যেটা সঙ্গে সঙ্গে একটা `job_id` ফেরত দেয়
2. ক্লায়েন্ট পরে সেই `job_id` দিয়ে রেজাল্ট চেক করতে পারবে

**কেন Celery লাগবে?** একটা CrewAI এজেন্টের কাজ ১৫ সেকেন্ড থেকে ২ মিনিট নিতে পারে। এটা সরাসরি Django view-এর ভেতরে চালালে Nginx বা ক্লায়েন্ট timeout (504) দেবে। তাই Django রিকোয়েস্ট পেয়েই কাজটা Celery-কে দিয়ে দেবে, আর ফলাফল ডাটাবেসে জমা থাকবে।

```text
Client --POST /api/start-agent/--> Django --> Redis (queue) --> Celery Worker --> CrewAI --> LLM
   ^                                  |                                |
   |                                  v                                v
   +----GET /api/job-status/<id>---- PostgreSQL <------ result save ---+
```

## এই প্রজেক্টে কী বানাচ্ছি

| পর্ব | ধাপ | কাজ |
| --- | --- | --- |
| পর্ব ১ | Step 1–5 | CrewAI দিয়ে মাল্টি-এজেন্ট টিম (Researcher + Writer + Custom Tool) |
| পর্ব ২ | Step 6–10 | Django REST API + Celery + Redis দিয়ে এজেন্টকে কল করার সিস্টেম |
| পর্ব ৩ | Step 11–14 | VPS-এ Gunicorn, Nginx, systemd ও HTTPS দিয়ে লাইভ ডিপ্লয় |
| বোনাস | Step 14-এর পরে | Observability ও Tracing — ভেতরের ট্রেস, টোকেন-হিসাব, বাইরের ড্যাশবোর্ড |

## ফাইনাল প্রজেক্ট স্ট্রাকচার

```text
crew-django-project/
├── manage.py
├── requirements.txt
├── .env
├── .gitignore
├── playground/              # পর্ব ১-এর পরীক্ষামূলক স্ক্রিপ্ট
├── crew_core/               # CrewAI লজিক (Django থেকে আলাদা)
│   ├── __init__.py
│   ├── tools.py
│   └── research_crew.py
├── config/                  # Django প্রজেক্ট
│   ├── __init__.py
│   ├── settings.py
│   ├── celery.py
│   ├── urls.py
│   └── wsgi.py
└── agents_app/              # Django অ্যাপ
    ├── models.py
    ├── permissions.py
    ├── tasks.py
    ├── views.py
    └── urls.py
```

## ১৪ ধাপ এক নজরে

| ধাপ | কাজ | পেজ |
| --- | --- | --- |
| ১ | ফোল্ডার, venv ও ইনস্টল | [ধাপ ১](/docs/project-based/agent-api/step-1) |
| ২ | প্রথম এজেন্ট (Single Agent) | [ধাপ ২](/docs/project-based/agent-api/step-2) |
| ৩ | দুই এজেন্টের টিম | [ধাপ ৩](/docs/project-based/agent-api/step-3) |
| ৪ | Custom Tool (Webpage Reader) | [ধাপ ৪](/docs/project-based/agent-api/step-4) |
| ৫ | পুনঃব্যবহারযোগ্য ফাংশন | [ধাপ ৫](/docs/project-based/agent-api/step-5) |
| ৬ | Django + DRF সেটআপ | [ধাপ ৬](/docs/project-based/agent-api/step-6) |
| ৭ | AgentJob মডেল | [ধাপ ৭](/docs/project-based/agent-api/step-7) |
| ৮ | Redis ও Celery কনফিগ | [ধাপ ৮](/docs/project-based/agent-api/step-8) |
| ৯ | Celery টাস্ক | [ধাপ ৯](/docs/project-based/agent-api/step-9) |
| ১০ | API এন্ডপয়েন্ট ও টেস্ট | [ধাপ ১০](/docs/project-based/agent-api/step-10) |
| ১১ | VPS প্রস্তুতি ও নিরাপত্তা | [ধাপ ১১](/docs/project-based/agent-api/step-11) |
| ১২ | PostgreSQL ও কোড আপলোড | [ধাপ ১২](/docs/project-based/agent-api/step-12) |
| ১৩ | systemd ও Nginx | [ধাপ ১৩](/docs/project-based/agent-api/step-13) |
| ১৪ | HTTPS ও ক্লায়েন্ট ইন্টিগ্রেশন | [ধাপ ১৪](/docs/project-based/agent-api/step-14) |
| বোনাস | জবের ভেতরে কী ঘটছে দেখা | [Observability ও Tracing](/docs/project-based/agent-api/observability) |

> বোনাস পাতাটা ধাপ ১৪-এর পরের — VPS ডিপ্লয় না করেও লোকালে স্তর ১–৩ চালানো যায় (শুধু `journalctl` অংশটুকু VPS-এর)।

## শুরু করার আগে

- Python 3.10 থেকে 3.13 (CrewAI-এর জন্য)
- Python ও Django-র বেসিক ধারণা
- একটা LLM API key (OpenAI, Gemini ইত্যাদি যেকোনো একটি)
- পর্ব ৩-এর জন্য Ubuntu 22.04/24.04 VPS — কমপক্ষে **2 GB RAM** (আরামে চালাতে 4 GB), কারণ CrewAI-র ডিপেন্ডেন্সি ভারী; চাইলে একটা ডোমেইন

## এগোনোর নিয়ম

1. ধাপগুলো **ক্রম অনুযায়ী** করো — পর্ব ২-এর কোড পর্ব ১-এর ফাইলের ওপর দাঁড়িয়ে আছে।
2. প্রতিটা ধাপের **চেকপয়েন্ট** পার না হলে পরের ধাপে যেয়ো না।
3. এরর পেলে পেজের “সমস্যা হলে” টেবিল দেখো; ধাপ ১৪-এ পুরো সিস্টেমের বড় টেবিল আছে।

➡️ শুরু: [ধাপ ১ — ফোল্ডার, venv ও ইনস্টল](/docs/project-based/agent-api/step-1)

সংশ্লিষ্ট: [Project 1 — Django + React + CrewAI](/docs/project-based/project-1/overview) / [Production Architecture](/docs/core-concepts/production-architecture) / [MCP Integration](/docs/mcp-integration)