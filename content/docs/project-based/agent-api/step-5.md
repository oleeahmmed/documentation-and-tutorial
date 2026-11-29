---
title: "ধাপ ৫ — পুনঃব্যবহারযোগ্য ফাংশন"
description: "পুরো CrewAI লজিককে run_research_crew(topic) ফাংশনে মুড়ে দাও, যাতে Django শুধু একটা স্ট্রিং চাইলেই পায়।"
icon: Box
---

## লক্ষ্য

Django এজেন্টের ভেতরের জটিলতা জানতে চায় না। সে শুধু বলবে `run_research_crew('টপিক')` আর একটা স্ট্রিং ফেরত পাবে। তাই পুরো লজিক একটা ফাংশনে মুড়ে ফেলি।

`crew_core/research_crew.py`:

```python
import os
from crewai import Agent, Task, Crew, Process, LLM
from .tools import read_webpage


def run_research_crew(topic: str) -> str:
    llm = LLM(model=os.getenv('CREW_MODEL', 'gpt-4o-mini'), temperature=0.3)

    researcher = Agent(
        role='Senior Researcher',
        goal='{topic} সম্পর্কে গুরুত্বপূর্ণ তথ্য ও ট্রেন্ড খুঁজে বের করা',
        backstory='তুমি তথ্য যাচাই করে সাজিয়ে দেওয়ায় দক্ষ একজন গবেষক।',
        llm=llm,
        tools=[read_webpage],
        max_iter=5,
        verbose=False,
    )

    writer = Agent(
        role='Business Report Writer',
        goal='গবেষণার তথ্য থেকে পরিষ্কার ও পেশাদার রিপোর্ট লেখা',
        backstory='তুমি জটিল তথ্যকে সহজ বাংলায় গুছিয়ে লিখতে পারো।',
        llm=llm,
        max_iter=5,
        verbose=False,
    )

    research_task = Task(
        description='{topic} বিষয়ে ৮-১০টি গুরুত্বপূর্ণ তথ্য ও ট্রেন্ড সংগ্রহ করো।',
        expected_output='তথ্যের একটি তালিকা',
        agent=researcher,
    )

    write_task = Task(
        description='গবেষণার তথ্য ব্যবহার করে {topic} বিষয়ে একটি সংক্ষিপ্ত রিপোর্ট লেখো।',
        expected_output='শিরোনাম, ভূমিকা, বুলেট পয়েন্ট ও উপসংহারসহ বাংলা রিপোর্ট',
        agent=writer,
        context=[research_task],
    )

    crew = Crew(
        agents=[researcher, writer],
        tasks=[research_task, write_task],
        process=Process.sequential,
        verbose=False,
    )

    result = crew.kickoff(inputs={'topic': topic})
    return str(result.raw)  # CrewOutput থেকে সাধারণ স্ট্রিং


if __name__ == '__main__':
    from dotenv import load_dotenv

    load_dotenv()
    print(run_research_crew('বাংলাদেশে ই-কমার্সের ভবিষ্যৎ'))
```

## লক্ষ্য করো

- প্রতি কলে নতুন Agent ও Crew বানানো হচ্ছে। Celery-তে একাধিক কাজ একসাথে চলতে পারে, তাই এটি নিরাপদ — কোনো শেয়ার্ড স্টেট নেই।
- `verbose=False`: প্রোডাকশন লগ পরিষ্কার থাকে।
- `load_dotenv()` শুধু `__main__` ব্লকে আছে। Django-র ভেতরে `settings.py` এটি লোড করবে।

## চালাও (প্রজেক্টের রুট থেকে)

```bash
python -m crew_core.research_crew
```

## চেকপয়েন্ট

রিপোর্ট ছাপা হলে এজেন্ট প্রস্তুত। **পর্ব ১ শেষ** — এবার একে API-র পেছনে বসানোর পালা।

## সমস্যা হলে

| সমস্যা | কারণ | সমাধান |
| --- | --- | --- |
| `ImportError: attempted relative import` | ফাইলটা সরাসরি চালানো হয়েছে | রুট থেকে `python -m crew_core.research_crew` |
| `KeyError` বা key error | `.env` লোড হয়নি | `__main__` ব্লকে `load_dotenv()` আছে কি না দেখো |
| আউটপুট `CrewOutput` দেখাচ্ছে | `.raw` ব্যবহার করা হয়নি | `str(result.raw)` ফেরত দাও |

## চেকলিস্ট

- [ ] `crew_core/research_crew.py` তৈরি
- [ ] `run_research_crew('...')` স্ট্রিং ফেরত দেয়
- [ ] `python -m crew_core.research_crew` চালিয়ে রিপোর্ট পাওয়া গেছে

➡️ পরের ধাপ: [ধাপ ৬ — Django + DRF সেটআপ](/docs/project-based/agent-api/step-6)