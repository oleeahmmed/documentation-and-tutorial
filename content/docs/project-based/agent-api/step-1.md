---
title: "ধাপ ১ — ফোল্ডার, venv ও ইনস্টল"
description: "crew-django-project ফোল্ডার, virtual environment, CrewAI প্যাকেজ আর .env/.gitignore তৈরি করো।"
icon: FolderPlus
---

> **পর্ব ১ — CrewAI এজেন্ট** শুরু। এই পর্বে Django আসবে না; শুধু এজেন্ট বানিয়ে টার্মিনালে চালাব।

## লক্ষ্য

প্রজেক্ট ফোল্ডার, venv, দরকারি প্যাকেজ আর গোপন তথ্য রাখার `.env` তৈরি করা।

## ১.১ ফোল্ডার ও venv তৈরি

```bash
mkdir crew-django-project
cd crew-django-project
python3 -m venv venv
source venv/bin/activate
```

Windows হলে শেষ লাইনের বদলে `venv\Scripts\activate` চালাও। টার্মিনালের শুরুতে `(venv)` দেখলে বুঝবে ঠিক আছে।

## ১.২ প্যাকেজ ইনস্টল

```bash
pip install --upgrade pip
pip install crewai requests beautifulsoup4 python-dotenv
```

CrewAI অনেক ডিপেন্ডেন্সি নামায়, তাই কয়েক মিনিট লাগতে পারে।

## ১.৩ `.env` ফাইল (API key রাখার জায়গা)

প্রজেক্টের রুটে `.env` নামে ফাইল বানাও:

```text
OPENAI_API_KEY=sk-আপনার-কী-এখানে
CREW_MODEL=gpt-4o-mini
```

`CREW_MODEL`-এ তোমার প্রোভাইডারের বর্তমান মডেলের নাম বসাও। Gemini ব্যবহার করলে `GEMINI_API_KEY=...` দাও আর মডেলের নাম লেখো `gemini/মডেল-নাম` ফরম্যাটে।

## ১.৪ `.gitignore` (খুবই জরুরি, না হলে key GitHub-এ চলে যাবে)

```text
venv/
.env
__pycache__/
*.pyc
db.sqlite3
staticfiles/
```

## চেকপয়েন্ট

```bash
python -c "import crewai; print('CrewAI OK')"
```

`CrewAI OK` ছাপা হলে ধাপ ১ শেষ।

## সমস্যা হলে

| সমস্যা | কারণ | সমাধান |
| --- | --- | --- |
| `(venv)` দেখা যায় না | activate কমান্ড শেল-ভেদে আলাদা | Windows CMD: `venv\Scripts\activate`, Git Bash: `source venv/Scripts/activate` |
| `python3: command not found` | Windows-এ `python3` নাম নেই | `python --version` বা `py --version` ব্যবহার করো |
| `pip install` আটকে থাকে | বড় ডিপেন্ডেন্সি ডাউনলোড হচ্ছে | অপেক্ষা করো; নেট সমস্যা হলে আবার চালাও |
| `import crewai` ব্যর্থ | venv activate হয়নি | আবার activate করে ইনস্টল করো |

## চেকলিস্ট

- [ ] `crew-django-project` ফোল্ডারে `(venv)` চালু
- [ ] `python -c "import crewai; print('CrewAI OK')"` চলে
- [ ] `.env`-এ API key আছে, `.gitignore`-এ `.env` আছে

➡️ পরের ধাপ: [ধাপ ২ — প্রথম এজেন্ট](/docs/project-based/agent-api/step-2)