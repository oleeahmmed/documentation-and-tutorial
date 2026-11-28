---
title: Tools
description: Extend agents with custom and built-in tools.
icon: Wrench
---

> এই পেজটা [Agent Capabilities](/docs/core-concepts/agent-capabilities) পেজের ধারাবাহিকতা — পাঁচটা সক্ষমতার প্রথমটা: Tools।

## ধাপ ৭: Tools

### বাস্তব গল্প (রূপসী ফ্যাশন)

রফিক বাজার থেকে ফিরে এসে প্রায়ই দামের ব্যাপারে আন্দাজে কথা বলতো — “একটা ওভারকোটের দাম মনে হয় ১৫০০-২০০০ টাকার মধ্যে হবে।” কিন্তু এটা সবসময় সঠিক হতো না, কারণ দাম সময়ে সময়ে বদলায়।

করিম ভাই এটা লক্ষ্য করে রফিককে একটা জিনিস দিলেন — কোম্পানির একটা ছোট্ট দাম-তালিকার যন্ত্র (ডাটাবেস), যেখান থেকে রফিক যেকোনো সময় নির্দিষ্ট পণ্যের দাম চেক করে নিতে পারবে।

> “রফিক, এখন থেকে দাম বলার আগে এই যন্ত্রে চেক করে নাও, আন্দাজ করার দরকার নেই।”

### CrewAI-তে এই একই জিনিস

এই “দাম-চেকার যন্ত্র”-টাকেই CrewAI-তে বলা হয় **Tool**। Tool হলো এমন একটা ফাংশন, যা Agent নিজে থেকে দরকার মনে করলে কল করতে পারে, আর তার থেকে একটা নির্ভরযোগ্য উত্তর পায় — অনুমান না করে।

### কোড (নতুন অংশ যোগ হলো)

```python
from crewai.tools import BaseTool
from pydantic import BaseModel, Field

class PriceCheckInput(BaseModel):
    item: str = Field(..., description="যে পণ্যের দাম জানতে হবে")

class PriceCheckerTool(BaseTool):
    name: str = "Price Checker"
    description: str = "একটা ফ্যাশন আইটেমের বর্তমান বাজার-দাম চেক করে।"
    args_schema: type[BaseModel] = PriceCheckInput

    def _run(self, item: str) -> str:
        # আসল জীবনে এটা একটা ডাটাবেস বা API-কে কল করতে পারতো,
        # এখানে সহজ রাখার জন্য একটা ফিক্সড তালিকা ব্যবহার করছি
        price_list = {
            "উলের ওভারকোট": "১৮০০-২৫০০ টাকা",
            "চাদর": "৮০০-১২০০ টাকা",
            "মাফলার": "৩০০-৫০০ টাকা"
        }
        return price_list.get(item, "এই পণ্যের দাম তালিকায় পাওয়া যায়নি")

price_checker = PriceCheckerTool()
```

এবার এই টুলটা রফিককে (`researcher`) দিয়ে দিই:

```python
researcher = Agent(
    role="বাজার গবেষক",
    goal="প্রতিটা সিজনে নতুন ফ্যাশন ট্রেন্ড খুঁজে বের করা",
    backstory="তুমি রফিক, অনেক বছর ধরে কাপড়ের বাজার ঘুরে বেড়াও। দাম বলার "
               "আগে সবসময় Price Checker টুল দিয়ে যাচাই করে নাও।",
    tools=[price_checker]   # 👈 নতুন যোগ হলো
)
```

### বাস্তবে কী ঘটে

`research_task` চলাকালীন রফিক নিজে থেকে চিন্তা করে:

```text
Thought: ট্রেন্ড লেখার সময় দামও উল্লেখ করা ভালো হবে, যাচাই করে নিই।

Action: Price Checker
Action Input: {"item": "উলের ওভারকোট"}

Observation: ১৮০০-২৫০০ টাকা
```

রফিক এবার এই যাচাই করা তথ্য দিয়ে তার আউটপুট লেখে:

```text
- মাটি-রঙা উলের ওভারকোট জনপ্রিয় হচ্ছে (দাম: ১৮০০-২৫০০ টাকা)
- হাতে আঁকা মোটিফ-সহ চাদর ফিরে আসছে (দাম: ৮০০-১২০০ টাকা)
...
```

লক্ষ্য করো — এবার দামটা আন্দাজ না, Tool থেকে যাচাই করে নেওয়া সঠিক তথ্য।

### যেকোনো ওপেন-সোর্স লাইব্রেরিকে CrewAI টুল বানানো (@tool)

#### গল্পের ধারাবাহিকতা

করিম ভাই এবার রফিককে নতুন কাজ দিলেন — ইউটিউবের কোনো ভিডিওর কথা শুনে সেটা থেকে একটা ব্লগ পোস্ট লেখা। রফিক মুখ কালো করে বলল, “ভিডিও তো আমি দেখতে পারি না!”

করিম ভাই হাসলেন। “ভিডিও দেখার দরকার নেই। পৃথিবীর কোনো ডেভেলপার আগেই একটা যন্ত্র বানিয়ে রেখেছেন, যেটা ভিডিওর সব কথা লিখে বের করে দেয়। আমরা শুধু সেই যন্ত্রটা এনে তোমার হাতে ধরিয়ে দেব।”

এটাই আসল কৌশল — **নিজে সব বানাতে হয় না**। GitHub আর PyPI-তে অন্য ডেভেলপারদের বানানো অনেক টুল পড়ে আছে। সেই টুলের কোডটা একটা ছোট ডেকোরেটর দিয়ে মুড়ে দিলেই সেটা CrewAI-র টুল হয়ে যায়। ডেকোরেটরটার নাম — `@tool`।

> `@tool` হলো সবচেয়ে সহজ পথ: যেকোনো পাইথন ফাংশন নাও, উপরে ডেকোরেটর বসাও, ভেতরে পরিষ্কার ডকস্ট্রিং লেখো — ব্যস, Agent-এর `tools=[...]`-এ দেওয়ার মতো টুল তৈরি।

#### ধাপ ১ — অন্যের বানানো টুল খুঁজে বের করা

খোঁজার সময় কাজের ধরন ইংরেজিতে লিখে সার্চ করো:

```text
"python library to get youtube transcript github"
"crewai custom tools github"
```

এই সার্চেই পাওয়া যাবে ডেভেলপার **jdepoix**-এর বিশ্ববিখ্যাত ওপেন-সোর্স লাইব্রেরি **`youtube-transcript-api`**। একইভাবে PDF থেকে টেবিল তোলা, WhatsApp অটোমেশন, Daraz স্ক্র্যাপিং — যেকোনো কাজের লাইব্রেরি এভাবেই পাওয়া যায়।

| কোথায় খুঁজবে | কী পাবে | ভালো কি না বোঝার উপায় |
| --- | --- | --- |
| GitHub | সোর্স কোড, উদাহরণ, issue | Star সংখ্যা, শেষ commit, খোলা issue |
| PyPI (pip) | সরাসরি ইনস্টলযোগ্য প্যাকেজ | Weekly download, নতুন ভার্সন |
| Awesome-CrewAI | কমিউনিটির বানানো টুলের তালিকা | ব্যবহারের উদাহরণ আছে কি না |

নেওয়ার আগে তিনটা জিনিস দেখে নাও: **লাইসেন্স** (MIT/Apache হলে নিরাপদ), **শেষ আপডেট** (অনেক পুরোনো হলে সাবধান), আর **কোডটা বিশ্বস্ত কি না** (অচেনা স্ক্রিপ্ট চালাবে না)।

#### ধাপ ২ — লাইব্রেরিটা ইনস্টল করো

```bash
pip install crewai youtube-transcript-api
```

#### ধাপ ৩ — `@tool` দিয়ে অন্যের কোডকে টুল বানাও

```python
import os
from crewai import Agent, Task, Crew
from crewai.tools import tool
from youtube_transcript_api import YouTubeTranscriptApi

# আপনার API key দিন (বাস্তবে .env-এ রাখাই নিরাপদ)
os.environ["OPENAI_API_KEY"] = "your-api-key-here"


@tool("YouTube Transcript Extractor")
def get_youtube_transcript(video_id: str) -> str:
    """
    যেকোনো ইউটিউব ভিডিওর ID (যেমন: 'dQw4w9WgXcQ') ইনপুট নিয়ে
    সেই ভিডিওর সম্পূর্ণ টেক্সট বা সাবটাইটেল বের করে দেয়।
    """
    try:
        fetched = YouTubeTranscriptApi().fetch(video_id)
        return " ".join(snippet.text for snippet in fetched)
    except Exception as e:
        return f"ট্রান্সক্রিপ্ট আনতে সমস্যা হয়েছে: {str(e)}"
```

লক্ষ্য করো — ভেতরের আসল কাজটা (`YouTubeTranscriptApi()...`) অন্য ডেভেলপারের লেখা। আমরা শুধু চারপাশে একটা মোড়ক দিয়েছি:

| অংশ | কাজ |
| --- | --- |
| `@tool("YouTube Transcript Extractor")` | ফাংশনটাকে CrewAI টুলে রূপান্তর করে; নামটাই Agent দেখে |
| `video_id: str` | ইনপুটের ধরন — LLM এখান থেকেই বোঝে কী পাঠাতে হবে |
| ডকস্ট্রিং `"""..."""` | **সবচেয়ে জরুরি** — LLM এই বর্ণনা পড়েই ঠিক করে টুলটা কখন ডাকবে |
| `return ...` | সবসময় এক লাইনের টেক্সট ফেরাও, যাতে Agent পড়তে পারে |

> **দুইটা জরুরি কথা:** পুরোনো টিউটোরিয়ালে `YouTubeTranscriptApi.get_transcript(video_id)` লেখা থাকতে পারে; ১.০ ভার্সন থেকে সেটা সরিয়ে নতুন `YouTubeTranscriptApi().fetch(video_id)` এসেছে — উপরের কোডে নতুন API-ই ব্যবহার করা হয়েছে। আর key কখনো GitHub-এ কমিট কোরো না; বাস্তব প্রজেক্টে `.env`-এ রাখো।

#### ধাপ ৪ — এজেন্ট, টাস্ক আর ক্রু

```python
content_researcher = Agent(
    role='YouTube Content Researcher',
    goal='ইউটিউব ভিডিও থেকে মূল তথ্য সংগ্রহ করা',
    backstory='তুমি একজন দক্ষ গবেষক যে ভিডিওর স্ক্রিপ্ট বিশ্লেষণ করে মূল পয়েন্ট বের করতে পারে।',
    tools=[get_youtube_transcript],
    verbose=True
)

blog_writer = Agent(
    role='Tech Blog Writer',
    goal='সংগৃহীত তথ্য থেকে সহজ বাংলায় একটি আকর্ষণীয় ব্লগ পোস্ট লেখা',
    backstory='তুমি জটিল বিষয়কে সহজ ও সাবলীল বাংলায় পাঠকদের সামনে তুলে ধরতে পারো।',
    verbose=True
)

video_id = "aircAruvnKk"  # 3Blue1Brown-এর Neural Network ভিডিও

extract_task = Task(
    description=f"'{video_id}' এই ইউটিউব ভিডিও ID ব্যবহার করে এর সম্পূর্ণ ট্রান্সক্রিপ্ট বের করো এবং মূল বিষয়গুলো নোট করো।",
    expected_output="ভিডিওর মূল আলোচনার একটি বিস্তারিত সারসংক্ষেপ।",
    agent=content_researcher
)

write_task = Task(
    description="গবেষকের দেওয়া তথ্যের ওপর ভিত্তি করে বাংলায় ৩০০ শব্দের একটি সুন্দর ব্লগ পোস্ট লেখো।",
    expected_output="শিরোনামসহ একটি পূর্ণাঙ্গ বাংলা ব্লগ আর্টিকেল।",
    agent=blog_writer
)

my_crew = Crew(
    agents=[content_researcher, blog_writer],
    tasks=[extract_task, write_task],
    verbose=True
)

result = my_crew.kickoff()
print("\n\n=== চূড়ান্ত ব্লগ পোস্ট ===\n")
print(result)
```

| কে | কাজ |
| --- | --- |
| `content_researcher` | টুলটা হাতে পায়; ভিডিও ID দিয়ে ট্রান্সক্রিপ্ট আনে |
| `blog_writer` | গবেষকের সারসংক্ষেপ থেকে বাংলা আর্টিকেল লেখে |
| `extract_task` → `write_task` | একটার পর একটা চলে; ডিফল্ট sequential-এ আগের আউটপুট পরেরটায় যায় |

> দ্বিতীয় টাস্কে সম্পর্কটা আরও স্পষ্ট করতে চাইলে `context=[extract_task]` যোগ করতে পারো।

#### ধাপ ৫ — চালাও

```bash
python blog_crew.py
```

ভেতরে যা ঘটবে:

```text
Thought: ভিডিওর মূল কথা আগে বের করতে হবে।

Action: YouTube Transcript Extractor
Action Input: {"video_id": "aircAruvnKk"}

Observation: (ভিডিওর পুরো ট্রান্সক্রিপ্ট)

... এরপর blog_writer সেই তথ্য থেকে আর্টিকেল লিখবে ...
```

শেষে `=== চূড়ান্ত ব্লগ পোস্ট ===`-এর নিচে শিরোনামসহ পুরো বাংলা আর্টিকেল দেখবে।

#### মূল সূত্র — যেকোনো টুল চালানোর ৩ ধাপ

1. **GitHub / PyPI-তে খোঁজো** — কাজের ধরন ইংরেজিতে লিখে সার্চ করো (ইমেজ রিসাইজ, PDF থেকে টেবিল, আবহাওয়া)। Star আর download দেখে বোঝো মানুষ কোনটা বেশি ব্যবহার করে।
2. **ডকস্ট্রিং পরিষ্কার লেখো** — `"""..."""`-এর ভেতরের বর্ণনাটাই LLM-এর একমাত্র নির্দেশনা। কী কাজ করে আর কী ইনপুট লাগে, দুটোই স্পষ্ট লেখো।
3. **প্রজেক্ট-ভিত্তিক রিপোজিটরি দেখো** — GitHub-এ `crewai-examples` সার্চ করলে অফিশিয়াল ও কমিউনিটির বাস্তব প্রজেক্ট আর তাদের কাস্টম টুলের সোর্স পাওয়া যায়; Awesome-CrewAI-তেও কমিউনিটির তালিকা আছে।

#### সমস্যা হলে

| সমস্যা | কারণ | সমাধান |
| --- | --- | --- |
| `ImportError: cannot import name 'tool'` | CrewAI পুরোনো | `pip install -U crewai` |
| `AttributeError: get_transcript` | লাইব্রেরির পুরোনো API | `YouTubeTranscriptApi().fetch(video_id)` ব্যবহার করো |
| `Transcripts are disabled` | ভিডিওতে সাবটাইটেল নেই | অন্য ভিডিও নাও, বা auto-generated সাবটাইটেল আছে কি না দেখো |
| `Invalid video id` | URL পুরোটা দেওয়া হয়েছে | URL-এর শেষের ১১ অক্ষরের ID নাও |
| `RequestBlocked` | অনেক রিকোয়েস্ট বা ক্লাউড IP | কিছুক্ষণ থামো, বা প্রক্সি ব্যবহার করো |
| টুল ডাকা হচ্ছে না | ডকস্ট্রিং অস্পষ্ট বা `tools`-এ দেওয়া হয়নি | বর্ণনা স্পষ্ট করো, `tools=[get_youtube_transcript]` নিশ্চিত করো |
| API key error | key সেট হয়নি | `.env`-এ `OPENAI_API_KEY` দাও |

#### এখান থেকে কী শিখলে

- অন্য কারও প্যাকেজ → `@tool` ডেকোরেটর → Agent-এর টুল — মাত্র তিন ধাপ।
- ডকস্ট্রিংই টুলের “ব্যবহারবিধি”; ওটা ভালো লিখলে LLM ঠিক সময়ে টুল ডাকে।
- এই একই পদ্ধতিতে PDF রিডার, WhatsApp অটোমেশন, Daraz স্ক্র্যাপার — যেকোনো পাইথন লাইব্রেরি টুল বানানো যায়।

### LangChain Community-র টুল CrewAI-তে ব্যবহার

#### গল্পের ধারাবাহিকতা

এরপর করিম ভাই আরেকটা বড় “টুলের হাটের” খোঁজ পেলেন — **LangChain Community**। সেখানে সার্চ, ব্রাউজার, ডাটাবেস, GitHub, Slack — নানা কাজের জন্য আগে থেকেই বানানো অনেক টুল রাখা আছে।

কিন্তু প্রথম দিনেই সমস্যা। করিম ভাই একটা সার্চ-টুল এনে সরাসরি রফিককে দিলেন, রফিক বলল — “এই যন্ত্রের প্লাগ তো আমার টেবিলের সকেটে ঢুকছে না।”

কারণ পরিষ্কার — LangChain-এর টুল আর CrewAI-র টুল দেখতে একই রকম হলেও **প্লাগ আলাদা**। CrewAI চায় `BaseTool`, আর LangChain দেয় নিজের `Tool`। তাই মাঝখানে একটা ছোট **অ্যাডাপ্টার** লাগে, যেটা LangChain-এর টুলকে মুড়ে CrewAI-র উপযোগী বানায়।

> **নিয়ম:** LangChain-এর টুল অবজেক্ট সরাসরি `tools=[...]`-এ দিলে প্রায়ই validation error হয় — `Input should be a valid dictionary or instance of BaseTool`। সমাধান: `BaseTool`-এর subclass বানিয়ে ভেতরে LangChain টুলটা বসিয়ে দাও।

CrewAI-র নিজের রেডিমেড টুল চাইলে [Built In Tools](/docs/built-in-tools) দেখো; বাইরের লাইব্রেরির টুলের জন্য এই অংশ।

#### ধাপ ১ — যা যা ইনস্টল করতে হবে

```bash
pip install crewai langchain-community duckduckgo-search
```

- `langchain-community` — বাইরের টুলগুলোর ভাণ্ডার
- `duckduckgo-search` — কোনো API key ছাড়াই চলে, তাই প্রথম টেস্টের জন্য আদর্শ

> LangChain ভার্সন বদলালে ক্লাসের নাম, import path বা প্যাকেজ বদলাতে পারে (যেমন Tavily এখন আলাদা প্যাকেজে থাকে)। কোড লেখার আগে ইনস্টল করা ভার্সনে import-টা একবার যাচাই করে নাও।

#### ধাপ ২ — LangChain টুলকে BaseTool-এ মুড়ে নাও

```python
from crewai.tools import BaseTool
from pydantic import Field
from langchain_community.tools import DuckDuckGoSearchRun


class MySearchTool(BaseTool):
    name: str = "DuckDuckGo Search"
    description: str = "ওয়েব থেকে সাম্প্রতিক তথ্য খুঁজতে ব্যবহার করো। ইনপুট হবে একটা সার্চ কোয়েরি।"
    search: DuckDuckGoSearchRun = Field(default_factory=DuckDuckGoSearchRun)

    def _run(self, query: str) -> str:
        return self.search.run(query)


search_tool = MySearchTool()
```

কী হলো এখানে?

| অংশ | কাজ |
| --- | --- |
| `search: DuckDuckGoSearchRun = Field(default_factory=...)` | LangChain টুলটা ভেতরে বসানো হলো; প্রতিবার নতুন করে বানাতে হয় না |
| `name` / `description` | Agent এই দুইটা পড়েই বুঝে কখন টুলটা ডাকবে — তাই স্পষ্ট লেখা জরুরি |
| `_run(self, query)` | LangChain-এর `.run()`-কে CrewAI-র `_run()`-এর ভেতরে ডেকে দেওয়া — এটাই অ্যাডাপ্টার |

#### ধাপ ৩ — রফিককে টুলটা দাও

```python
researcher = Agent(
    role="বাজার গবেষক",
    goal="প্রতিটা সিজনে নতুন ফ্যাশন ট্রেন্ড খুঁজে বের করা",
    backstory="তুমি রফিক, দরকার হলে DuckDuckGo Search দিয়ে সর্বশেষ তথ্য যাচাই করে নাও।",
    tools=[search_tool],
)
```

চালালে রফিক নিজেই ঠিক করে নেবে কখন সার্চ দরকার:

```text
Thought: এই ট্রেন্ডটা কতটা চলছে, ইন্টারনেটে দেখে নিই।

Action: DuckDuckGo Search
Action Input: {"query": "২০২৬ শীতে উলের ওভারকোট ট্রেন্ড"}

Observation: ...
```

#### বাইরের ৩০টা জনপ্রিয় টুল — এক নজরে

কাজের ধরন অনুযায়ী সাজানো। যে টুলেই হাত দাও, প্যাটার্ন একই — ইনস্টল → `BaseTool`-এ মুড়ে নাও → `tools=[...]`।

**১. সার্চ ও রিসার্চ**

| Tool | কাজ | শর্ত |
| --- | --- | --- |
| `TavilySearchResults` | এজেন্টের জন্য অপ্টিমাইজড সার্চ, সারসংক্ষেপসহ ফল | `TAVILY_API_KEY` |
| `DuckDuckGoSearchRun` | কী ছাড়া ওয়েব সার্চ | `duckduckgo-search` |
| `GoogleSerperRun` | Google সার্চ ফল (Serper API) | `SERPER_API_KEY` |
| `SerpAPIWrapper` | SerpAPI-র র্যাপার — আগে টুল বানিয়ে নিতে হয় | `SERPAPI_API_KEY` |
| `BraveSearch` | Brave সার্চ, প্রাইভেসি-বান্ধব | `BRAVE_SEARCH_API_KEY` |
| `ExaSearchResults` | সেমান্টিক/নিউরাল সার্চ | `EXA_API_KEY` |
| `WikipediaQueryRun` | উইকিপিডিয়া সারাংশ | `wikipedia` প্যাকেজ |
| `ArxivQueryRun` | arXiv গবেষণাপত্র | `arxiv` প্যাকেজ |
| `PubMedQueryRun` | বায়োমেডিকেল গবেষণা | `xmltodict` |
| `YouTubeSearchTool` | YouTube ভিডিও সার্চ | `youtube_search` প্যাকেজ |

**২. ওয়েব স্ক্র্যাপিং ও ব্রাউজার**

| Tool | কাজ | শর্ত |
| --- | --- | --- |
| `PlayWrightBrowserToolkit` | ব্রাউজার খুলে ক্লিক/টাইপ/স্ক্রিনশট — একগুচ্ছ টুল | `playwright install` |
| `RequestsGetTool` | সরাসরি GET রিকোয়েস্ট করে পেজের টেক্সট আনে | `requests` |
| `FireCrawlLoader` | ওয়েবপেজ → পরিষ্কার মার্কডাউন (loader, টুল নয়) | `FIRECRAWL_API_KEY` |
| `ApifyWrapper` | Apify actor দিয়ে স্ক্র্যাপিং | `APIFY_API_TOKEN` |

**৩. কোড ও ডেটা**

| Tool | কাজ | শর্ত |
| --- | --- | --- |
| `PythonREPLTool` | পাইথন কোড চালায় — সাবধান | — |
| `ShellTool` | শেল কমান্ড চালায় — সাবধান | — |
| `SQLDatabaseToolkit` | স্কিমা দেখা + SQL কোয়েরি — একগুচ্ছ টুল | DB URI |
| `PandasDataFrameTool` | ডেটাফ্রেমে ফিল্টার ও হিসাব | `pandas` |
| `WolframAlphaQueryRun` | গণিত ও বাস্তব তথ্য | `WOLFRAM_ALPHA_APPID` |

**৪. ফাইল ও ডকুমেন্ট**

| Tool | কাজ | শর্ত |
| --- | --- | --- |
| `ReadFileTool` | ফাইল পড়া | `root_dir` সীমা |
| `WriteFileTool` | ফাইল লেখা — সাবধান | `root_dir` সীমা |
| `ListDirectoryTool` | ফোল্ডারের ভেতরের তালিকা | — |
| `GoogleDriveTools` | Drive-এ সার্চ/ডাউনলোড/আপলোড | Google OAuth |

**৫. প্রোডাক্টিভিটি ও ডেভেলপার**

| Tool | কাজ | শর্ত |
| --- | --- | --- |
| `GmailToolkit` | মেইল পড়া, ড্রাফট লেখা, পাঠানো | `credentials.json` |
| `SlackToolkit` | মেসেজ পাঠানো, চ্যানেল দেখা | `SLACK_BOT_TOKEN` |
| `GitHubToolkit` | issue, PR ও repo নিয়ে কাজ | GitHub token |
| `JiraToolkit` | issue তৈরি ও খোঁজা | `JIRA_*` env |
| `GoogleCalendarTools` | ইভেন্ট তৈরি ও দেখা | Google OAuth |

**৬. ফিন্যান্স ও মিডিয়া**

| Tool | কাজ | শর্ত |
| --- | --- | --- |
| `YahooFinanceNewsTool` | শেয়ার-বাজারের খবর | `yfinance` |
| `DallEAPIWrapper` / `OpenWeatherMap` | ছবি তৈরি / আবহাওয়ার তথ্য | `OPENAI_API_KEY` / `OPENWEATHERMAP_API_KEY` |

দুইটা শব্দ মনে রাখো:

- **Toolkit** মানে একটা টুল নয় — একগুচ্ছ টুল। `get_tools()` দিয়ে লিস্ট নিয়ে `tools=[...]`-এ দাও।
- **Wrapper** বা **Loader** সাধারণত টুল নয় — উপরের `MySearchTool`-এর মতো `BaseTool`-এ মুড়ে নিতে হয়।

#### API key কোথায় রাখবে

উপরের অনেক টুলের key লাগে। সেগুলো কোডে নয়, `.env`-এ রাখো:

```bash
# .env
SERPER_API_KEY=xxxx
TAVILY_API_KEY=tvly-xxxx
SLACK_BOT_TOKEN=xoxb-xxxx
```

```python
from dotenv import load_dotenv

load_dotenv()
```

`.env` যেন `.gitignore`-এ থাকে — GitHub-এ চলে না যায়।

#### নিরাপত্তা — চারটা জায়গায় বিশেষ সাবধান

- `PythonREPLTool`, `ShellTool` — এজেন্ট নিজেই কোড বা কমান্ড চালাতে পারে। শুধু বিশ্বস্ত কাজে, আলাদা কনটেইনার বা ভার্চুয়াল মেশিনে চালাও।
- `SQLDatabaseToolkit` — ডাটাবেস ইউজারকে read-only রাখো; `DROP`/`DELETE`-এর অধিকার দিও না।
- `ReadFileTool`, `WriteFileTool`, `ListDirectoryTool` — `root_dir` দিয়ে নির্দিষ্ট ফোল্ডারে সীমাবদ্ধ রাখো।
- ব্রাউজার ও OAuth টুল — শুধু নিজের বা অনুমোদিত অ্যাকাউন্টে চালাও।

#### সমস্যা হলে

| সমস্যা | কারণ | সমাধান |
| --- | --- | --- |
| `ModuleNotFoundError: langchain_community` | প্যাকেজ ইনস্টল হয়নি | `pip install langchain-community` |
| `Input should be a valid dictionary or instance of BaseTool` | LangChain টুল সরাসরি দেওয়া হয়েছে | `BaseTool`-এ মুড়ে দাও |
| `TAVILY_API_KEY` বা অন্য key missing | key সেট করা নেই | `.env`-এ key বসিয়ে `load_dotenv()` |
| `Executable doesn't exist` (Playwright) | ব্রাউজার ডাউনলোড হয়নি | `playwright install` |
| import error, ক্লাস পাওয়া যাচ্ছে না | LangChain ভার্সনে নাম/প্যাকেজ বদলেছে | ইনস্টল করা ভার্সনের ডক দেখে import ঠিক করো |
| `duckduckgo-search` deprecation warning | নতুন `ddgs` প্যাকেজ এসেছে | warning উপেক্ষা করো বা নতুন প্যাকেজে যাও |

#### চেকলিস্ট

- [ ] `langchain-community` আর দরকারি টুল-প্যাকেজ ইনস্টল করেছি
- [ ] যে টুলে key লাগে, সেগুলো `.env`-এ রেখেছি
- [ ] LangChain টুলকে `BaseTool` subclass-এ মুড়েছি, `name`/`description` স্পষ্ট লিখেছি
- [ ] `Field(default_factory=...)` দিয়ে টুল ইনজেক্ট করেছি
- [ ] Agent-এ `tools=[...]` দিয়েছি
- [ ] একবার চালিয়ে দেখেছি Agent সত্যিই টুলটা ডাকছে

### পরের ধাপ

- [Knowledge](/docs/core-concepts/knowledge) — দ্বিতীয় সক্ষমতা: স্থায়ী রেফারেন্স-জ্ঞান
- [Built In Tools](/docs/built-in-tools) — আলাদা সেকশন: রেডিমেড টুলের ভাণ্ডার
- [Agent Capabilities](/docs/core-concepts/agent-capabilities) — পাঁচটা সক্ষমতার তালিকায় ফিরে যেতে
