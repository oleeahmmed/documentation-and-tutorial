---
title: "প্রস্তুতি ১: দরকারি skill বসানো"
description: "প্রজেক্ট দেখে মানানসই skill খোঁজা, নিরাপদ কি না দেখা, তারপর বসানো।"
icon: PackagePlus
---

Skill হলো অভিজ্ঞ লোকের কাজের নিয়ম লেখা একটি ফাইল। Claude সেটি পড়ে সেভাবে কাজ করে। যেমন একজন নিরাপত্তা বিশেষজ্ঞ Django-র কোডে কী কী দেখেন, তা একটি skill-এ লেখা থাকে।

## ১. find-skills বসান

**কোথায়:** PowerShell, মূল ফোল্ডারে

```powershell
npx skills add vercel-labs/skills --skill find-skills -g -a claude-code --copy
```

| অংশ | মানে |
| --- | --- |
| `vercel-labs/skills` | GitHub-এর কোথা থেকে আসবে |
| `--skill find-skills` | শুধু এই skill-টি |
| `-g` | পুরো কম্পিউটারে, সব প্রজেক্টের জন্য। ক্লায়েন্টের repo-তে কিছু ঢোকে না |
| `-a claude-code` | Claude Code-এর জন্য |
| `--copy` | ফাইল কপি করে বসাও |

## ২. প্রজেক্ট দেখে skill খুঁজুন

**কোথায়:** মূল ফোল্ডারে নতুন session, নাম `skill`

```text
find-skills ব্যবহার করে এই প্রজেক্টের জন্য দরকারি skill খুঁজে দাও। আমি বলে দেব না প্রজেক্টটি কী দিয়ে তৈরি, তুমি নিজে দেখে বের করো।

1. আগে প্রজেক্ট বোঝো: এই ফোল্ডার ও ভেতরের সব repo-র CLAUDE.md, README, নোট আর প্যাকেজের তালিকা পড়ো। .env ফাইল পড়বে না।
2. সংক্ষেপে বলো: কী কী টেকনোলজি আছে, সবচেয়ে বড় ঝুঁকি কোথায়, কোন ধরনের কাজ বারবার করতে হবে। প্রতিটির সঙ্গে ফাইলের নাম দাও।
3. কোন skill আগে থেকেই আছে দেখো, প্রজেক্টের ভেতরে ও আমার কম্পিউটারে। একই কাজের skill আবার দেবে না।
4. প্রয়োজন ধরে সর্বোচ্চ ৫টি বাছো। সত্যিই দরকার না হলে কম দাও।
5. প্রতিটির SKILL.md পড়ে দেখো সন্দেহজনক কিছু আছে কি না।
6. টেবিলে দাও: নাম, কাজ, কে বানিয়েছে, কতবার install, এই প্রজেক্টে কেন লাগবে, কোন repo-তে লাগবে।
7. শেষে প্রতিটির install কমান্ড আলাদা করে দাও, এভাবে: npx skills add <owner/repo> --skill <নাম> -g -a claude-code --copy

কিছু install করবে না, কোনো ফাইল বদলাবে না। নিশ্চিত না হলে "নিশ্চিত নই" বলো। সহজ বাংলায় লেখো।
```

## ৩. বাছাই করা skill বসান

✅ **সত্যিই হয়েছে:** এই প্রজেক্টে এগুলো বসেছে। আপনার প্রজেক্টে তালিকা আলাদা হবে।

| Skill | কেন | কোথায় লাগে |
| --- | --- | --- |
| `django-access-review` | এক কোম্পানি অন্য কোম্পানির তথ্য পায় কি না | Backend |
| `stripe-best-practices` | টাকার লেনদেন আছে | Backend |
| `vercel-react-best-practices` | React ও Next.js | Frontend |
| `chrome-extensions` | প্রজেক্টে একটি extension আছে | Frontend |
| `systematic-debugging` | আন্দাজে না সারিয়ে আসল কারণ খোঁজা | দুই দিকেই |

একটি একটি করে চালান:

```powershell
npx skills add getsentry/skills --skill django-access-review -g -a claude-code --copy
```

```powershell
npx skills add stripe/ai --skill stripe-best-practices -g -a claude-code --copy
```

```powershell
npx skills add vercel-labs/agent-skills --skill vercel-react-best-practices -g -a claude-code --copy
```

```powershell
npx skills add googlechrome/modern-web-guidance --skill chrome-extensions -g -a claude-code --copy
```

```powershell
npx skills add obra/superpowers --skill systematic-debugging -g -a claude-code --copy
```

বসেছে কি না দেখুন:

```powershell
npx skills list -g
```

> 💡 নতুন skill পেতে **নতুন session** খুলুন।

## ৪. Security সতর্কতা এলে

✅ **সত্যিই হয়েছে:** `find-skills` বসাতে গিয়ে `Snyk Critical` লেখা এসেছিল। তখন সঙ্গে সঙ্গে Yes না দিয়ে আগে `No` দেওয়া হয়েছিল, তারপর এই prompt:

```text
এই skill বসাতে গিয়ে security সতর্কতা এসেছে: <সতর্কতার লেখা এখানে পেস্ট করুন>
সতর্কতার পাতা আর skill-এর সব ফাইল পড়ে সহজ বাংলায় বলো: ঠিক কী নিয়ে সতর্ক করেছে, সত্যিই ক্ষতিকর কিছু আছে কি না, বসানো উচিত কি না। কিছু install করবে না।
```

যাচাই করে ক্ষতিকর কিছু পাওয়া যায়নি, তাই পরে Yes দেওয়া হয়। প্রতিটি skill-এর কারণ আলাদা, তাই একটির ফল ধরে আরেকটিতে Yes দেবেন না।

> 🪤 নাম ছাড়া `npx skills update` চালাবেন না। সব skill একসঙ্গে বদলে যেতে পারে।

পরের ধাপ: [PROJECT-NOTES.md সাজানো](/claude/problem-solving/notes-file)।
