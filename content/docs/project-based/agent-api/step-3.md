---
title: "ধাপ ৩ — দুই এজেন্টের টিম"
description: "Researcher তথ্য জোগাড় করবে, Writer রিপোর্ট লিখবে — Process.sequential আর context দিয়ে দুজনকে জোড়া দাও।"
icon: Network
---

## লক্ষ্য

দুই এজেন্ট একের পর এক কাজ করবে। Researcher তথ্য জোগাড় করবে, Writer সেটি দিয়ে রিপোর্ট লিখবে। `{topic}` প্লেসহোল্ডার ব্যবহার করব, যাতে একই টিম যেকোনো বিষয়ে চলে।

`playground/step3_two_agents.py`:

```python
import os
from dotenv import load_dotenv
from crewai import Agent, Task, Crew, Process, LLM

load_dotenv()
llm = LLM(model=os.getenv('CREW_MODEL', 'gpt-4o-mini'), temperature=0.3)

researcher = Agent(
    role='Senior Researcher',
    goal='{topic} সম্পর্কে গুরুত্বপূর্ণ তথ্য ও ট্রেন্ড খুঁজে বের করা',
    backstory='তুমি তথ্য যাচাই করে সাজিয়ে দেওয়ায় দক্ষ একজন গবেষক।',
    llm=llm,
    max_iter=5,
    verbose=True,
)

writer = Agent(
    role='Business Report Writer',
    goal='গবেষণার তথ্য থেকে পরিষ্কার ও পেশাদার রিপোর্ট লেখা',
    backstory='তুমি জটিল তথ্যকে সহজ বাংলায় গুছিয়ে লিখতে পারো।',
    llm=llm,
    max_iter=5,
    verbose=True,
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
    verbose=True,
)

result = crew.kickoff(inputs={'topic': 'বাংলাদেশে ই-কমার্সের ভবিষ্যৎ'})
print(result.raw)
```

## নতুন যা শিখলে

| জিনিস | কাজ |
| --- | --- |
| `Process.sequential` | টাস্কগুলো লেখার ক্রমে একটির পর একটি চলে |
| `context=[research_task]` | Writer, Researcher-এর আউটপুট ইনপুট হিসেবে পায় |
| `inputs={'topic': ...}` | `{topic}` লেখা সব জায়গায় এই মান বসে যায়; পরে Django এই জায়গা দিয়েই ক্লায়েন্টের টপিক পাঠাবে |
| `max_iter=5` | এজেন্ট একটি টাস্কে সর্বোচ্চ কতবার চেষ্টা করবে; প্রোডাকশনে এটি খরচের বড় নিয়ন্ত্রণ |

## চালাও

```bash
python playground/step3_two_agents.py
```

## চেকপয়েন্ট

দুই এজেন্টের কাজ পরপর চলবে এবং Writer-এর পূর্ণ রিপোর্ট ছাপা হবে।

## সমস্যা হলে

| সমস্যা | কারণ | সমাধান |
| --- | --- | --- |
| Writer আগের তথ্য পাচ্ছে না | `context` দেওয়া হয়নি | `write_task`-এ `context=[research_task]` দাও |
| এজেন্ট বারবার ঘুরছে | `max_iter` সীমা নেই | `max_iter=5`-এর মতো সীমা দাও |
| `inputs` বসছে না | `{topic}` বানান আলাদা | description/goal-এ ঠিক `{topic}` লিখো |

## চেকলিস্ট

- [ ] `playground/step3_two_agents.py` তৈরি
- [ ] `Process.sequential` আর `context` দেওয়া
- [ ] `inputs={'topic': ...}` দিয়ে চালানো হয়েছে
- [ ] Writer-এর রিপোর্ট আউটপুটে এসেছে

➡️ পরের ধাপ: [ধাপ ৪ — Custom Tool](/docs/project-based/agent-api/step-4)