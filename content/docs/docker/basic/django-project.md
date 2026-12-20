---
title: "ধাপ ১: ছোট Django প্রজেক্ট"
description: "নিজের কম্পিউটারে venv, Django আর একটা ছোট অ্যাপ দিয়ে প্রজেক্ট বানানো।"
icon: FolderPlus
---

টার্মিনাল খুলে (VS Code বা Cursor-এর ভেতরের টার্মিনালেও চলবে):

```bash
mkdir myshop
cd myshop
python -m venv venv
```

venv চালু করুন:

```bash
# Mac / Linux
source venv/bin/activate
# Windows
venv\Scripts\activate
```

Django ইনস্টল করে প্রজেক্ট বানান:

```bash
pip install django
django-admin startproject config .
python manage.py startapp products
python manage.py runserver
```

ব্রাউজারে `http://127.0.0.1:8000` খুলে রকেটের ছবি দেখালেই প্রথম ধাপ শেষ। এরপর `Ctrl+C` চেপে বন্ধ করুন।

> 💡 প্রজেক্টের ভেতরের ফোল্ডারের নাম `config` রেখেছি (শেষে `.` সহ)। সব প্রজেক্টে একই নাম থাকলে Dockerfile-এ সবসময় `config.wsgi` লিখলেই চলবে, বদলাতে হবে না।

এখন `myshop` ফোল্ডারটা আপনার AI এডিটরে খুলুন।

---

**পরের ধাপ →** [ধাপ ২: AI দিয়ে Docker ফাইল](/docs/docker/basic/ai-prompts)
