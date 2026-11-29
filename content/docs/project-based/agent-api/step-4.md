---
title: "ধাপ ৪ — Custom Tool (Webpage Reader)"
description: "URL-এর মূল লেখা পড়ে আনার একটা CrewAI টুল বানিয়ে Researcher-এর হাতে দাও।"
icon: Wrench
---

## লক্ষ্য

টুল ছাড়া এজেন্ট শুধু LLM-এর মুখস্থ জ্ঞান থেকে উত্তর দেয়। টুল দিলে সে বাইরের জগতে কাজ করতে পারে। এবার এমন একটা টুল বানাব, যা কোনো URL-এর লেখা পড়ে আনে।

```bash
mkdir crew_core
touch crew_core/__init__.py
```

`crew_core/tools.py`:

```python
import requests
from bs4 import BeautifulSoup
from crewai.tools import tool


@tool('Webpage Reader')
def read_webpage(url: str) -> str:
    """একটি ওয়েবপেজের URL দিলে সেই পেজের মূল লেখা ফেরত দেয়।"""
    try:
        response = requests.get(
            url,
            timeout=15,
            headers={'User-Agent': 'Mozilla/5.0 (CrewAI Research Bot)'},
        )
        response.raise_for_status()
    except requests.RequestException as e:
        return f'পেজ লোড করা যায়নি: {e}'

    soup = BeautifulSoup(response.text, 'html.parser')
    for tag in soup(['script', 'style', 'nav', 'footer']):
        tag.decompose()

    text = ' '.join(soup.get_text(separator=' ').split())
    return text[:4000]  # টোকেন খরচ কমাতে সীমা
```

## গুরুত্বপূর্ণ নিয়ম

- `@tool('নাম')` ডেকোরেটর ফাংশনটিকে CrewAI-র টুলে পরিণত করে।
- **docstring বাধ্যতামূলক।** LLM এই বর্ণনা পড়েই বোঝে টুলটি কখন ও কীভাবে ব্যবহার করবে।
- টাইপ হিন্ট (`url: str`) দাও, এতে ইনপুটের ধরন স্পষ্ট হয়।
- ত্রুটি হলে Exception ছুড়ে না দিয়ে স্ট্রিং ফেরত দাও, যাতে এজেন্ট ত্রুটি দেখে নিজেকে সামলাতে পারে।

## টুলটি এজেন্টকে দাও

Step 3-এর Researcher-এ `tools=[read_webpage]` যোগ করো:

```python
from crew_core.tools import read_webpage

researcher = Agent(
    role='Senior Researcher',
    goal='{topic} সম্পর্কে গুরুত্বপূর্ণ তথ্য ও ট্রেন্ড খুঁজে বের করা',
    backstory='তুমি তথ্য যাচাই করে সাজিয়ে দেওয়ায় দক্ষ একজন গবেষক।',
    llm=llm,
    tools=[read_webpage],
    max_iter=5,
    verbose=True,
)
```

প্লেগ্রাউন্ড থেকে `crew_core` ইমপোর্ট করতে প্রজেক্টের রুট থেকে `python -m playground.step3_two_agents` চালাও (এজন্য `playground/__init__.py` ফাইলও বানিয়ে নাও)।

**ঐচ্ছিক:** ওয়েব সার্চের জন্য `crewai-tools` প্যাকেজের `SerperDevTool` ব্যবহার করতে পারো (`pip install crewai-tools`, আর `.env`-এ `SERPER_API_KEY` লাগবে)। সেক্ষেত্রে টুলস লিস্টে `SerperDevTool()` যোগ করলেই Researcher নিজে গুগলে সার্চ করতে পারবে।

## চেকপয়েন্ট

টপিকে একটি URL উল্লেখ করে চালাও; verbose লগে `Webpage Reader` টুল ব্যবহারের ধাপ দেখবে।

## সমস্যা হলে

| সমস্যা | কারণ | সমাধান |
| --- | --- | --- |
| `ModuleNotFoundError: bs4` | beautifulsoup4 নেই | `pip install beautifulsoup4` |
| `ModuleNotFoundError: crew_core` | রুট থেকে চালানো হয়নি | রুটে গিয়ে `python -m playground.step3_two_agents` |
| টুল কখনো ডাকা হচ্ছে না | docstring/description অস্পষ্ট | টুলের docstring-এ স্পষ্ট লেখো কী কাজ করে |
| পেজ লোড হয় না | সাইট ব্লক করছে বা URL ভুল | অন্য URL ট্রাই করো; টুল ত্রুটি-স্ট্রিং ফেরত দেবে |

## চেকলিস্ট

- [ ] `crew_core/tools.py`-এ `read_webpage` তৈরি
- [ ] `playground/__init__.py` আছে
- [ ] Researcher-এ `tools=[read_webpage]` দেওয়া
- [ ] verbose লগে টুল ব্যবহার দেখা গেছে

➡️ পরের ধাপ: [ধাপ ৫ — পুনঃব্যবহারযোগ্য ফাংশন](/docs/project-based/agent-api/step-5)