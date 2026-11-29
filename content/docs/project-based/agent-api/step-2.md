---
title: "ধাপ ২ — প্রথম এজেন্ট"
description: "Agent, Task, Crew — তিনটা ধারণা দিয়ে একটা একক এজেন্ট চালিয়ে ফাইনাল রেজাল্ট নাও।"
icon: Users
---

## লক্ষ্য

CrewAI-র তিনটা মূল ধারণা হাতে-কলমে দেখা:

- **Agent** — কে কাজ করবে
- **Task** — কী কাজ
- **Crew** — টিম, যেটা কাজ চালায়

```bash
mkdir playground
```

`playground/step2_single_agent.py` ফাইল বানাও:

```python
import os
from dotenv import load_dotenv
from crewai import Agent, Task, Crew, LLM

load_dotenv()

llm = LLM(model=os.getenv('CREW_MODEL', 'gpt-4o-mini'), temperature=0.3)

analyst = Agent(
    role='Market Analyst',
    goal='যেকোনো বিষয়ে সংক্ষিপ্ত ও নির্ভরযোগ্য বিশ্লেষণ দেওয়া',
    backstory='তুমি ১০ বছরের অভিজ্ঞ বিজনেস অ্যানালিস্ট।',
    llm=llm,
    verbose=True,
)

task = Task(
    description='AI Trends 2026 বিষয়ে ৫টি বুলেট পয়েন্টে সংক্ষিপ্ত রিপোর্ট লেখো।',
    expected_output='৫টি বুলেট পয়েন্টসহ বাংলা রিপোর্ট',
    agent=analyst,
)

crew = Crew(agents=[analyst], tasks=[task], verbose=True)
result = crew.kickoff()

print('\n===== ফাইনাল রেজাল্ট =====')
print(result.raw)
```

## কোডের ব্যাখ্যা

- `load_dotenv()` তোমার `.env` ফাইল থেকে key পড়ে।
- `LLM(...)` কোন মডেল ব্যবহার হবে তা ঠিক করে। `temperature` কম হলে উত্তর স্থির ও নির্ভরযোগ্য হয়।
- `role`, `goal`, `backstory` মিলে এজেন্টের ব্যক্তিত্ব ও আচরণ তৈরি করে। এগুলো যত স্পষ্ট, আউটপুট তত ভালো।
- `expected_output` এজেন্টকে বলে ফলাফল ঠিক কেমন দেখতে হবে।
- `kickoff()` কাজ শুরু করে এবং একটি `CrewOutput` অবজেক্ট ফেরত দেয়। টেক্সট পেতে `.raw` ব্যবহার করো।

## চালাও

```bash
python playground/step2_single_agent.py
```

## চেকপয়েন্ট

`verbose=True` থাকায় টার্মিনালে এজেন্টের চিন্তার ধাপ দেখবে, আর শেষে বুলেট পয়েন্ট রিপোর্ট পাবে।

## সমস্যা হলে

| সমস্যা | কারণ | সমাধান |
| --- | --- | --- |
| `AuthenticationError` | API key ভুল বা `.env` লোড হয়নি | `.env` প্রজেক্টের রুটে আছে কি না আর রুট থেকে স্ক্রিপ্ট চালাচ্ছো কি না দেখো |
| `ModuleNotFoundError: dotenv` | python-dotenv ইনস্টল হয়নি | `pip install python-dotenv` |
| মডেল পাওয়া যাচ্ছে না | `CREW_MODEL`-এ ভুল নাম | প্রোভাইডারের সঠিক মডেল-নাম বসাও |
| `RateLimitError` | API কোটা শেষ | কিছুক্ষণ পরে চালাও বা অন্য key ব্যবহার করো |

## চেকলিস্ট

- [ ] `playground/step2_single_agent.py` তৈরি
- [ ] `verbose` লগে এজেন্টের ধাপ দেখা যাচ্ছে
- [ ] শেষে `result.raw`-এ বাংলা রিপোর্ট এসেছে

➡️ পরের ধাপ: [ধাপ ৩ — দুই এজেন্টের টিম](/docs/project-based/agent-api/step-3)