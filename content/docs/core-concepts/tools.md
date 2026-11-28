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

### LangChain Community-র টুল CrewAI-তে ব্যবহার

#### গল্পের ধারাবাহিকতা

ব্যবসা আরও বড় হলো। করিম ভাই শুনলেন, বাইরে একটা বড় “টুলের হাট” আছে — **LangChain Community**। সেখানে সার্চ, ব্রাউজার, ডাটাবেস, GitHub, Slack — নানা কাজের জন্য আগে থেকেই বানানো অনেক টুল রাখা আছে। নিজে নতুন যন্ত্র বানানোর দরকার নেই, শুধু এনে রফিকের হাতে ধরিয়ে দিলেই হবে।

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
