---
title: "বোনাস — Observability ও Tracing"
description: "জবের শেষ রেজাল্টের পাশাপাশি জেনে রাখো ভেতরে কোন এজেন্ট কোন ধাপে কী করল, কত সময় নিল আর কত টোকেন গেল — verbose, নিজের Tracer, টোকেন-হিসাব আর বাইরের ড্যাশবোর্ড।"
icon: Activity
---

> এই পাতাটা ধাপ ১৪-এর পরের **বোনাস** — ধাপ ১–১৪ আগে শেষ করো। এখানে ব্যবহার হচ্ছে `crew_core/`, `agents_app/` আর `config/` — ঠিক তোমার ডিপ্লয় করা প্রজেক্টের ফাইলগুলো।

## লক্ষ্য

শেষ রিপোর্টের পাশাপাশি প্রতিটি জবের **ভেতরের গল্প** রাখা — কোন এজেন্ট, কোন টুল, কোন ধাপে কত সময় নিল আর কত টোকেন খরচ হলো। ব্যর্থ জবের ক্ষেত্রেও যেন রেকর্ডটা থেকে যায়।

## গল্প

কল্পনা করো তোমার একটা রেস্তোরাঁ আছে। রান্নাঘরে দুই শেফ:

| শেফ | কাজ |
| --- | --- |
| Researcher | বাজার করে উপকরণ আনে |
| Writer | সেই উপকরণ দিয়ে খাবার সাজিয়ে দেয় |

একদিন কাস্টমার এসে বলল, *খাবারটা বিস্বাদ!* কিন্তু রান্নাঘরে কোনো খাতা বা ক্যামেরা নেই। কে কী কিনল, কতক্ষণ রাঁধল, কিছুই জানা নেই — শুধু আন্দাজ।

এবার রান্নাঘরে একটা **অর্ডার-স্লিপের খাতা** রাখো:

```text
০:০২  Researcher বাজারে গেল (টুল: Webpage Reader)
০:০৮  দোকান বন্ধ — উপকরণ আনতে পারেনি
০:১০  Writer তাই পুরনো জিনিস দিয়ে রাঁধল
০:২৫  খাবার পরিবেশিত, খরচ ১২০০ টোকেন
```

এক নজরেই সমস্যা ধরা পড়ে গেল। এই খাতাটাই **Observability** — ভেতরে কী ঘটছে তা দেখার ক্ষমতা। আর ধাপে ধাপে এই রেকর্ড রাখার নাম **Tracing**।

CrewAI-তেও একই সমস্যা। এজেন্ট নিজে চিন্তা করে, টুল ডাকে, ভুল করে, আবার চেষ্টা করে — আর তুমি শেষে শুধু রিপোর্টটা দেখো। রিপোর্ট খারাপ এলে বোঝা যায় না কোন এজেন্ট, কোন টুল বা কোন ধাপে গোলমাল হলো। খরচও অজানা থাকে।

চারটি স্তরে শিখব:

| স্তর | কী | রান্নাঘরের উপমা |
| --- | --- | --- |
| ১ | `verbose` ও লগ ফাইল | রান্নাঘরে দাঁড়িয়ে সরাসরি দেখা |
| ২ | নিজের Tracer | অর্ডার-স্লিপের খাতা |
| ৩ | টোকেন ও সময়ের হিসাব | দিনশেষের বিল |
| ৪ | বাইরের ড্যাশবোর্ড | অফিসে বসে CCTV মনিটর |

স্তর ১ ও ২ শুধু CrewAI দিয়ে চলে, স্তর ৩-এ Django লাগবে।

## স্তর ১: সরাসরি দেখা (`verbose` ও লগ ফাইল)

`verbose=True` দিলে টার্মিনালে এজেন্টের প্রতিটি চিন্তা ও টুল-ব্যবহার ছাপা হয় — লোকালে সবচেয়ে দ্রুত উপায়। কিন্তু সার্ভারে কেউ টার্মিনাল দেখছে না, তাই লগ ফাইলও লাগে। `crew_core/research_crew.py`-তে `Crew(...)`-এ দুটি প্যারামিটার যোগ করো:

```python
crew = Crew(
    agents=[researcher, writer],
    tasks=[research_task, write_task],
    process=Process.sequential,
    verbose=True,
    output_log_file='crew_log.txt',
)
```

চালালে প্রজেক্ট ফোল্ডারে `crew_log.txt` তৈরি হবে। ঘটনার সময় দেখতে ভালো, কিন্তু পরে নির্দিষ্ট একটা জবের ইতিহাস খুঁজে বের করা কঠিন। তাই পরের স্তরে যাচ্ছি।

## স্তর ২: নিজের Tracer বানানো (অর্ডার-স্লিপের খাতা)

CrewAI-তে দুটি হুক আছে:

| হুক | কখন ডাকা হয় | কী জোগাড় করা যায় |
| --- | --- | --- |
| `step_callback` | এজেন্ট প্রতিটি ধাপে (চিন্তা বা টুল ব্যবহার) | কোন টুল, ইনপুট, ফলাফল, চিন্তা |
| `task_callback` | একটা টাস্ক শেষ হলে | কোন এজেন্ট, আউটপুটের ঝলক |

একটা ছোট ক্লাস বানাব, যেটা এই ঘটনাগুলো সময়সহ জমায় আর লগেও লেখে।

**`crew_core/observability.py` (নতুন ফাইল):**

```python
import time
import logging

logger = logging.getLogger('crew.trace')


class Tracer:
    def __init__(self, job_id=''):
        self.job_id = job_id
        self.started = time.time()
        self.events = []

    def _add(self, kind, **data):
        event = {'t': round(time.time() - self.started, 2), 'kind': kind, **data}
        self.events.append(event)
        logger.info('job=%s %s', self.job_id, event)

    def on_step(self, step):
        # step হলো AgentAction (টুল ডাকা) বা AgentFinish (চূড়ান্ত উত্তর)
        self._add(
            'step',
            type=type(step).__name__,
            tool=str(getattr(step, 'tool', '') or ''),
            tool_input=str(getattr(step, 'tool_input', '') or '')[:300],
            tool_result=str(getattr(step, 'result', '') or '')[:300],
            thought=str(getattr(step, 'thought', '') or '')[:300],
        )

    def on_task(self, output):
        self._add(
            'task_done',
            agent=str(getattr(output, 'agent', '')),
            preview=str(getattr(output, 'raw', ''))[:200],
        )
```

**ব্যাখ্যা:**

- `t` হলো শুরু থেকে কত সেকেন্ড পার হয়েছে — এতে বোঝা যায় কোন ধাপ ধীর।
- `[:300]` লম্বা টেক্সট কেটে দেয়। পুরো ওয়েবপেজ রাখলে ডাটাবেস ফুলে যাবে।
- `getattr(..., '')` ব্যবহার করা হয়েছে কারণ CrewAI-র ভার্সনভেদে স্টেপ অবজেক্টের ফিল্ড একটু আলাদা হতে পারে; এতে কোড ভেঙে না গিয়ে খালি মান দেয়।

**এবার `crew_core/research_crew.py` বদলাও।** Crew বানানোর অংশ আলাদা ফাংশনে নিচ্ছি, যাতে Tracer ঢোকানো যায়:

```python
import os
from crewai import Agent, Task, Crew, Process, LLM
from .tools import read_webpage
from .observability import Tracer


def build_crew(tracer=None) -> Crew:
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

    return Crew(
        agents=[researcher, writer],
        tasks=[research_task, write_task],
        process=Process.sequential,
        verbose=False,
        step_callback=tracer.on_step if tracer else None,
        task_callback=tracer.on_task if tracer else None,
        output_log_file=os.getenv('CREW_LOG_FILE') or None,
    )


def run_research_crew(topic: str) -> str:
    # আগের মতোই কাজ করে, যাতে পুরনো কোড না ভাঙে
    result = build_crew().kickoff(inputs={'topic': topic})
    return str(result.raw)


def run_research_crew_traced(topic: str, tracer: Tracer) -> dict:
    result = build_crew(tracer).kickoff(inputs={'topic': topic})
    usage = result.token_usage
    return {
        'report': str(result.raw),
        'usage': {
            'total_tokens': usage.total_tokens,
            'prompt_tokens': usage.prompt_tokens,
            'completion_tokens': usage.completion_tokens,
            'llm_calls': usage.successful_requests,
        },
    }


if __name__ == '__main__':
    from dotenv import load_dotenv

    load_dotenv()
    t = Tracer('local-test')
    data = run_research_crew_traced('বাংলাদেশে ই-কমার্সের ভবিষ্যৎ', t)
    print(data['report'])
    print('USAGE:', data['usage'])
    for e in t.events:
        print(e)
```

**✅ চেকপয়েন্ট:** প্রজেক্ট রুট থেকে চালাও:

```bash
python -m crew_core.research_crew
```

রিপোর্টের পরে `USAGE:` লাইন এবং একের পর এক ইভেন্ট (`{'t': 3.2, 'kind': 'step', ...}`) ছাপা হলে খাতা কাজ করছে। প্রতিটি `step`-এর `tool` ফিল্ড দেখে বুঝবে Researcher কোন টুল কখন ডাকল।

## স্তর ৩: Django-তে ট্রেস সংরক্ষণ (দিনশেষের হিসাব)

এবার প্রতিটি জবের ট্রেস ডাটাবেসে রাখব — **ব্যর্থ জবেরও**।

**(ক) মডেলে নতুন ফিল্ড।** `agents_app/models.py`-র `AgentJob`-এ `error` ফিল্ডের নিচে যোগ করো:

```python
    trace = models.JSONField(default=dict, blank=True)
```

```bash
python manage.py makemigrations agents_app
python manage.py migrate
```

**(খ) `agents_app/tasks.py` সম্পূর্ণ বদলাও:**

```python
import time

from celery import shared_task
from celery.exceptions import SoftTimeLimitExceeded
from django.utils import timezone

from crew_core.observability import Tracer
from crew_core.research_crew import run_research_crew_traced
from .models import AgentJob


@shared_task
def execute_crew_task(job_id):
    try:
        job = AgentJob.objects.get(job_id=job_id)
    except AgentJob.DoesNotExist:
        return

    job.status = 'RUNNING'
    job.save(update_fields=['status'])

    tracer = Tracer(str(job.job_id))
    usage = {}

    try:
        data = run_research_crew_traced(job.topic, tracer)
        job.result = data['report']
        usage = data['usage']
        job.status = 'COMPLETED'
    except SoftTimeLimitExceeded:
        job.error = 'নির্ধারিত সময়ের মধ্যে কাজ শেষ হয়নি।'
        job.status = 'FAILED'
    except Exception as e:
        job.error = str(e)
        job.status = 'FAILED'
    finally:
        # সফল বা ব্যর্থ, দুই ক্ষেত্রেই ট্রেস সেভ হয়
        job.trace = {
            'usage': usage,
            'duration_sec': round(time.time() - tracer.started, 1),
            'events': tracer.events,
        }
        job.finished_at = timezone.now()
        job.save()
```

সবচেয়ে গুরুত্বপূর্ণ হলো `finally` ব্লক। এজেন্ট মাঝপথে ক্র্যাশ করলেও তখন পর্যন্ত যা ঘটেছে ট্রেসে থেকে যায় — ডিবাগিংয়ে এটাই সবচেয়ে কাজে লাগে।

**(গ) API-তে debug অপশন।** `agents_app/views.py`-র `JobStatusView.get`-এর শেষ অংশ বদলাও:

```python
        payload = {
            'job_id': str(job.job_id),
            'topic': job.topic,
            'status': job.status,
            'result': job.result,
            'error': job.error,
            'created_at': job.created_at,
            'finished_at': job.finished_at,
        }
        if request.query_params.get('debug') == '1':
            payload['trace'] = job.trace
        return Response(payload)
```

সাধারণ ক্লায়েন্ট আগের মতোই রেজাল্ট পাবে। তুমি `?debug=1` দিলে ট্রেসও পাবে। **এটা শুধু নিজের জন্য রাখো** — ট্রেসে ওয়েবপেজের টেক্সট ও এজেন্টের ভেতরের চিন্তা থাকে, যা ক্লায়েন্টকে দেখানো ঠিক নয়। ক্লায়েন্টকে দেখাতে চাইলে আলাদা অ্যাডমিন কী দিয়ে সুরক্ষিত করো।

**(ঘ) লগিং কনফিগ।** `config/settings.py`-র শেষে যোগ করো:

```python
LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'handlers': {'console': {'class': 'logging.StreamHandler'}},
    'loggers': {
        'crew.trace': {'handlers': ['console'], 'level': 'INFO', 'propagate': False},
    },
}
```

VPS-এ `sudo journalctl -u crew-celery -f` চালালে প্রতিটি ঘটনা `job=<আইডি> {...}` আকারে লাইভ দেখা যাবে। একটা নির্দিষ্ট জবের গল্প বের করতে:

```bash
sudo journalctl -u crew-celery --no-pager | grep 'job=আপনার-জব-আইডি'
```

**খরচের হিসাব:** প্রোভাইডারের মূল্যতালিকা থেকে ইনপুট ও আউটপুট টোকেনের দাম দেখে নাও (সাধারণত প্রতি দশ লক্ষ টোকেনে)। তারপর:

`খরচ = (prompt_tokens * ইনপুট দাম + completion_tokens * আউটপুট দাম) / ১০,০০,০০০`

দাম প্রায়ই বদলায়, তাই হার্ডকোড না করে মিলিয়ে নেওয়াই নিরাপদ।

**✅ চেকপয়েন্ট:** Celery রিস্টার্ট করে একটা জব চালাও, তারপর:

```bash
curl 'http://127.0.0.1:8000/api/job-status/আপনার-জব-আইডি/?debug=1' -H 'X-API-Key: আপনার-এপিআই-কী'
```

উত্তরে `trace`-এর ভেতরে `usage`, `duration_sec` ও `events` দেখা গেলে এই স্তর সম্পন্ন।

## হাতে-কলমে ডিবাগিং: গোয়েন্দা সাজাও

এবার গল্পের কাস্টমারের অভিযোগ নকল করে সত্যিকারের ডিবাগিং করি।

**পরীক্ষা ১: ভুয়া লিংকে রিসার্চ**

```bash
curl -X POST http://127.0.0.1:8000/api/start-agent/ -H 'Content-Type: application/json' -H 'X-API-Key: আপনার-এপিআই-কী' -d '{"topic": "https://this-site-does-not-exist-12345.com এই সাইটের তথ্য পড়ে বিশ্লেষণ করো"}'
```

জব শেষ হলে `?debug=1` দিয়ে ট্রেস দেখো:

- কোনো `step`-এ `tool` ফিল্ডে `Webpage Reader` আছে কি না।
- সেই স্টেপের `tool_result`-এ `পেজ লোড করা যায়নি` লেখা আছে কি না।
- এরপর Researcher কী করল: আবার চেষ্টা করল, নাকি কল্পনা থেকে লিখে দিল?

ট্রেস থেকে প্রমাণসহ বলতে পারবে টুল ব্যর্থ হয়েছিল, তাই রিপোর্টের তথ্য নির্ভরযোগ্য নয়। সমাধানও এখান থেকেই আসে: Researcher-এর `backstory` বা টাস্কের বিবরণে লিখে দাও — *তথ্য না পেলে বানিয়ে লিখবে না, স্পষ্ট বলবে*।

**পরীক্ষা ২: ভুল মডেলের নাম**

`.env`-এ `CREW_MODEL=ভুল-মডেল` বসিয়ে Celery রিস্টার্ট করে একটা জব চালাও। জব `FAILED` হবে, `error`-এ প্রোভাইডারের বার্তা আসবে। `events` খালি বা খুব ছোট হলে বুঝবে এজেন্ট কাজ শুরুর আগেই LLM কলে আটকে গেছে — অর্থাৎ সমস্যা প্রম্পটে নয়, কনফিগে। পরীক্ষা শেষে মডেলের নাম ঠিক করে নাও।

**পরীক্ষা ৩: ধীর জব**

`events`-এর `t` মানগুলো পাশাপাশি দেখো। যেখানে দুই ঘটনার মধ্যে ফাঁক সবচেয়ে বড়, সময় সেখানেই যাচ্ছে। সাধারণত কারণ লম্বা ওয়েবপেজ পড়া বা একই টুল বারবার ডাকা। দ্বিতীয়টা হলে `max_iter` কমানো বা টাস্কের বিবরণ আরও স্পষ্ট করা।

## স্তর ৪: বাইরের ড্যাশবোর্ড

ছোট প্রজেক্টে নিজের Tracer যথেষ্ট। জব ও ব্যবহারকারী বাড়লে রেডিমেড ড্যাশবোর্ড কাজে লাগে — প্রতিটি রান গ্রাফে, খরচ-সময়ের চার্ট, সার্চ। জনপ্রিয় বিকল্প: **AgentOps**, **Langfuse**, **Arize Phoenix**, **LangSmith** আর OpenTelemetry-ভিত্তিক টুলস।

সবচেয়ে সহজ শুরু AgentOps দিয়ে (অ্যাকাউন্ট খুলে API key নিতে হবে):

```bash
pip install agentops
```

`.env`-এ `AGENTOPS_API_KEY=আপনার-কী` যোগ করে Crew চালানোর আগে একবার ইনিশিয়ালাইজ করো:

```python
import agentops

agentops.init()
```

এরপর যথারীতি Crew চালাও, রানগুলো ড্যাশবোর্ডে দেখা যাবে। প্রতিটি টুলের সঠিক ধাপ ও ভার্সন সময়ের সাথে বদলায়, তাই ইনস্টলের আগে CrewAI-র অফিসিয়াল ডকুমেন্টেশনের Observability অংশে বর্তমান নির্দেশনা মিলিয়ে নাও।

> **সতর্কতা:** বাইরের সার্ভিসে তোমার প্রম্পট, ক্লায়েন্টের টপিক ও এজেন্টের আউটপুট চলে যায়। সংবেদনশীল তথ্য থাকলে ওই সার্ভিসের গোপনীয়তা নীতি দেখো, অথবা নিজের সার্ভারে চালানো যায় এমন টুল (সেলফ-হোস্টেড Langfuse বা Phoenix) বেছে নাও। CrewAI নিজেও বেনামী টেলিমেট্রি পাঠায় — বন্ধ করতে `.env`-এ `OTEL_SDK_DISABLED=true` দাও।

## কোনটি কখন ব্যবহার করবেন

| পরিস্থিতি | কী ব্যবহার করবে |
| --- | --- |
| লোকালে নতুন এজেন্ট বানাচ্ছ | `verbose=True` |
| সার্ভারে একটা জবের গোলমাল খুঁজছ | ডাটাবেসের `trace` + `journalctl` ও `grep` |
| খরচ ও ধীর জবের হিসাব চাই | `usage` ও `duration_sec` |
| অনেক ক্লায়েন্ট, নিয়মিত মনিটরিং | Langfuse, AgentOps বা Phoenix |

## সারকথা

এজেন্ট একটা ব্ল্যাক বক্স, আর Tracing সেই বক্সে একটা জানালা কেটে দেয়। ছোট থেকে শুরু করো: `verbose`, তারপর নিজের Tracer, তারপর দরকার হলে বাইরের ড্যাশবোর্ড। ব্যর্থ জবের ট্রেস সবসময় রাখো — ব্যর্থতা থেকেই সবচেয়ে বেশি শেখা যায়।

## সমস্যা হলে

| সমস্যা | সম্ভাব্য কারণ | সমাধান |
| --- | --- | --- |
| `unexpected keyword argument 'output_log_file'` | পুরোনো CrewAI | `pip install -U crewai`; না হলে প্যারামিটারটা বাদ দাও |
| `step`-এ `tool`, `tool_result` ফাঁকা | ভার্সনভেদে স্টেপ ফিল্ডের নাম আলাদা | `print(vars(step))` করে ফিল্ডের নাম দেখে `getattr` ঠিক করো |
| `?debug=1`-এ `trace` নেই | মাইগ্রেশন হয়নি বা পুরোনো জব | `migrate` চালাও, নতুন জব দিয়ে টেস্ট করো |
| ট্রেস সেভ হচ্ছে না, জব আটকে | Celery পুরোনো কোড চালাচ্ছে | `sudo systemctl restart crew-celery` |
| `journalctl`-এ `job=` লাইন নেই | `LOGGING` ব্লক যোগ হয়নি | `settings.py` দেখে worker রিস্টার্ট করো |
| `usage` শূন্য বা `None` | প্রোভাইডার টোকেন-হিসাব দেয়নি | খরচ প্রোভাইডারের ড্যাশবোর্ডে মিলিয়ে দেখো |
| AgentOps-এ রান পাওয়া যাচ্ছে না | init হয়নি বা key নেই | `.env`-এ `AGENTOPS_API_KEY`, Crew-এর আগে `agentops.init()` |

> টিউটোরিয়ালের কোড চালিয়ে পরীক্ষা করা হয়নি — `step_callback`-এর অবজেক্টের ফিল্ড CrewAI-র ভার্সনভেদে বদলাতে পারে। কোনো স্টেপে মান ফাঁকা এলে `print(vars(step))` করলেই তোমার ভার্সনের ফিল্ডের নাম বোঝা যাবে।

## চেকলিস্ট

- [ ] `verbose=True`-এ টার্মিনালে এজেন্টের ধাপ দেখা যাচ্ছে
- [ ] `crew_log.txt` তৈরি হচ্ছে
- [ ] `python -m crew_core.research_crew` চালালে `USAGE:` আর ইভেন্ট লাইন আসছে
- [ ] `AgentJob`-এ `trace` সেভ হচ্ছে, **ব্যর্থ জবেও**
- [ ] `?debug=1` দিলে `usage`, `duration_sec`, `events` আসছে
- [ ] `journalctl ... | grep 'job=...'` দিয়ে একটা জবের পুরো গল্প বের হচ্ছে

⬅️ আগের ধাপ: [ধাপ ১৪ — HTTPS ও ক্লায়েন্ট ইন্টিগ্রেশন](/docs/project-based/agent-api/step-14) / [প্রকল্পের শুরু](/docs/project-based/agent-api) / [Production Architecture](/docs/core-concepts/production-architecture)