#!/usr/bin/env python3
"""Search and AI-search metadata for every page of www.codeply.app.

    python3 tools/seo.py

Run it after editing a page or its FAQ, and commit the result. It:

- sets each page's <title>, meta description, og:title and og:description from PAGES below,
  so every page names both Yune and Codeply (the old name people still search for);
- writes a managed block before </head> (between <!-- seo:start --> and <!-- seo:end -->):
  robots and keywords meta, the missing Open Graph and Twitter tags, a link to llms.txt,
  and JSON-LD (Organization, WebSite, the page, its product, breadcrumbs, and an FAQPage
  built from the page's visible <details> questions, so the two always match);
- rebuilds sitemap.xml with each page's last change from git.

It only needs Python 3. Edit PAGES and PRODUCTS here, never the managed block by hand.
"""
import datetime
import html
import json
import pathlib
import re
import subprocess

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://www.codeply.app"
OG_CARD = f"{SITE}/assets/og-card.png"
LANTERN_CARD = f"{SITE}/assets/products/lantern/share.png"
BRAND_KEYWORDS = ["Yune", "Codeply", "Yune AI", "Codeply AI", "Codeply is now Yune"]

ORG = {
    "@type": "Organization",
    "@id": f"{SITE}/#org",
    "name": "Yune",
    "alternateName": ["Codeply", "Codeply AI", "Yune AI"],
    "url": f"{SITE}/",
    "logo": {"@type": "ImageObject", "url": f"{SITE}/assets/logo-512.png", "width": 512, "height": 512},
    "description": "Yune, formerly Codeply, makes a personal AI companion for email, planning and code: the Yune app, Yune Code and the Lantern browser.",
    "parentOrganization": {"@type": "Organization", "name": "Eris Labs"},
}
WEBSITE = {
    "@type": "WebSite",
    "@id": f"{SITE}/#website",
    "url": f"{SITE}/",
    "name": "Yune",
    "alternateName": ["Codeply", "codeply.app"],
    "inLanguage": "en",
    "publisher": {"@id": f"{SITE}/#org"},
}
FREE = {"@type": "Offer", "price": "0", "priceCurrency": "USD", "description": "Free to start"}

PRODUCTS = {
    "app": {
        "@type": "SoftwareApplication",
        "@id": f"{SITE}/app#software",
        "name": "Yune",
        "alternateName": ["Yune app", "Codeply", "Codeply Craft", "Codeply app"],
        "description": "Yune, formerly Codeply, is a personal AI companion app for Windows and macOS. Chat mode handles your inbox, calendar, research and errands; Code mode builds, fixes and ships projects and checks them in a real browser. Anything that sends, books, pays or changes something waits for your yes.",
        "url": f"{SITE}/app",
        "applicationCategory": "BusinessApplication",
        "applicationSubCategory": "AI assistant",
        "operatingSystem": "Windows, macOS (Apple silicon and Intel)",
        "softwareVersion": "3.0.0",
        "downloadUrl": f"{SITE}/download",
        "releaseNotes": f"{SITE}/changelog",
        "softwareHelp": {"@type": "CreativeWork", "url": f"{SITE}/docs"},
        "image": OG_CARD,
        "offers": FREE,
        "featureList": [
            "Chat mode for email, calendar, research and errands",
            "Code mode that edits projects, runs tests and checks the result in a real browser",
            "A team of AI agents (teammates) led by Yune, each with its own skills and memory",
            "Memory of your preferences that you can review, change or delete",
            "Scheduled tasks such as morning briefs, weekly reports and reminders",
            "Tasks keep running in the cloud with your computer off",
            "Bring your own models: OpenAI, Claude, Gemini, OpenRouter, Groq, DeepSeek or local Ollama",
            "Alt+C (Option+C on Mac) opens Yune from any app",
            "Publish projects to your own Vercel account",
        ],
        "sameAs": ["https://github.com/AwaisSDev/Codeply-Craft"],
        "publisher": {"@id": f"{SITE}/#org"},
    },
    "code": {
        "@type": "SoftwareApplication",
        "@id": f"{SITE}/code#software",
        "name": "Yune Code",
        "alternateName": ["Codeply CLI", "codeply", "Codeply Code"],
        "description": "Yune Code, formerly the Codeply CLI, is an AI coding agent for the terminal. Give it a task in plain English: it reads your code, edits it, runs commands and checks its work. Same account as the Yune app.",
        "url": f"{SITE}/code",
        "applicationCategory": "DeveloperApplication",
        "applicationSubCategory": "AI coding agent",
        "operatingSystem": "Windows, macOS, Linux, WSL",
        "softwareRequirements": "Node.js 18 or newer with npm",
        "installUrl": f"{SITE}/code",
        "softwareHelp": {"@type": "CreativeWork", "url": f"{SITE}/docs"},
        "image": OG_CARD,
        "offers": FREE,
        "featureList": [
            "Build, Plan and Ask modes",
            "Edits and commands ask first; Shift+Tab toggles approvals",
            "codeply apply makes a single checked edit to one file",
            "Local or cloud Ollama models with codeply provider ollama",
            "Same account and memory as the Yune app (codeply login)",
        ],
        "publisher": {"@id": f"{SITE}/#org"},
    },
    "lantern": {
        "@type": "SoftwareApplication",
        "@id": f"{SITE}/lantern#software",
        "name": "Lantern",
        "alternateName": ["Lantern by Yune", "Lantern browser", "Codeply Lantern"],
        "description": "Lantern is the AI agent browser from Yune (formerly Codeply), built on Chromium. Its agents work in your real tabs, signed in as you, show every step, and wait for your OK before anything that pays, books, sends, posts or deletes.",
        "url": f"{SITE}/lantern",
        "applicationCategory": "BrowserApplication",
        "applicationSubCategory": "AI agent browser",
        "operatingSystem": "Windows, macOS (Apple silicon), Linux",
        "downloadUrl": f"{SITE}/lantern-download",
        "image": LANTERN_CARD,
        "offers": FREE,
        "featureList": [
            "AI agents work in your real browser tabs, signed in as you",
            "Paying, booking, sending, posting and deleting wait for your OK",
            "Passwords in a vault encrypted with XChaCha20-Poly1305; they never reach the model",
            "Runs on the Codeply harness, the built-in engine with your Anthropic key, Claude Code, OpenCode or your own command",
            "An MCP server so outside agents can use its tabs with the same approvals",
            "Imports bookmarks, cookies and passwords from Chrome, Edge, Brave, Arc and Firefox",
        ],
        "sameAs": ["https://github.com/AwaisSDev/lantern"],
        "publisher": {"@id": f"{SITE}/#org"},
    },
    "web": {
        "@type": "WebApplication",
        "@id": f"{SITE}/chat#software",
        "name": "Yune web app",
        "alternateName": ["Codeply web app", "Codeply chat"],
        "description": "Chat with Yune in your browser, search the web, and start work on your PC or in the cloud. Same account as the Yune app.",
        "url": f"{SITE}/chat",
        "applicationCategory": "BusinessApplication",
        "operatingSystem": "Any (web browser)",
        "browserRequirements": "Requires JavaScript",
        "offers": FREE,
        "publisher": {"@id": f"{SITE}/#org"},
    },
}

# file, path, title, description, page @type, products on the page, breadcrumb name, extra keywords, image, sitemap priority
PAGES = [
    ("index.html", "/", "Yune (formerly Codeply): your AI companion, already on it",
     "Yune, formerly Codeply, is your personal AI companion. It remembers what you like, notices what’s coming up and gets things done, from bookings and email to code.",
     "WebPage", ["app", "code", "lantern", "web"], None,
     ["AI companion", "personal AI assistant", "AI agent", "AI email assistant", "AI coding agent", "AI that does things"], OG_CARD, "1.0"),
    ("app.html", "/app", "Yune app (formerly Codeply Craft): chat and code in one app",
     "The Yune app, formerly Codeply Craft, for Windows and macOS. Ask in plain words: Yune sorts your inbox, plans your week and builds your projects, then checks its work.",
     "WebPage", ["app"], "Yune app",
     ["Codeply Craft", "Codeply app", "AI assistant for Windows", "AI assistant for Mac", "AI app for email and code"], OG_CARD, "0.9"),
    ("code.html", "/code", "Yune Code (Codeply CLI): the AI coding agent in your terminal",
     "Yune Code, formerly the Codeply CLI, is the AI coding agent in your terminal. Give it a task in plain English: it reads your code, edits it, runs commands and checks its work.",
     "WebPage", ["code"], "Yune Code",
     ["Codeply CLI", "codeply command", "AI coding agent", "terminal AI agent", "AI coding CLI"], OG_CARD, "0.9"),
    ("lantern.html", "/lantern", "Lantern by Yune: your browser, with a team of agents inside",
     "Lantern is the AI agent browser from Yune, formerly Codeply. Its agents work in your real tabs, signed in as you, and wait for your OK before anything that pays, books or sends.",
     "WebPage", ["lantern"], "Lantern",
     ["Lantern browser", "AI browser", "AI agent browser", "agentic browser", "browser agent"], LANTERN_CARD, "0.9"),
    ("download.html", "/download", "Download Yune (Codeply) for Windows and macOS",
     "Download the Yune app, formerly Codeply, for Windows and macOS, and Yune Code for your terminal on Windows, macOS and Linux. Free to start.",
     "WebPage", ["app", "code"], "Download",
     ["download Yune", "download Codeply", "Codeply download", "Yune for Windows", "Yune for Mac"], OG_CARD, "0.9"),
    ("team.html", "/team", "The team: one agent leads, the team helps · Yune (Codeply)",
     "Ask Yune, formerly Codeply, once. It does the work and brings in a teammate when a job needs one. Start with the built-in team, add more from the library, or make your own.",
     "WebPage", [], "The team",
     ["AI agents team", "AI teammates", "multi-agent assistant", "Codeply Wisp", "Codeply Crew"], OG_CARD, "0.8"),
    ("docs.html", "/docs", "Yune docs (Codeply): getting started with Yune and Yune Code",
     "Everything you need to go from installer to your first change with Yune and Yune Code, formerly Codeply and the Codeply CLI.",
     "TechArticle", [], "Docs",
     ["Yune documentation", "Codeply docs", "Codeply documentation", "Yune Code install", "codeply login"], OG_CARD, "0.8"),
    ("changelog.html", "/changelog", "What’s new in Yune (formerly Codeply): changelog",
     "Everything shipped in Yune and Yune Code, formerly Codeply and the Codeply CLI, newest first.",
     "CollectionPage", [], "Changelog",
     ["Yune changelog", "Codeply changelog", "Yune 3.0", "Codeply release notes"], OG_CARD, "0.7"),
    ("about.html", "/about", "About Yune (formerly Codeply): AI that’s around you",
     "Yune works where you are, keeps going when you leave, and asks when it needs you. Who builds it, and why. Yune was previously called Codeply.",
     "AboutPage", [], "About",
     ["about Yune", "about Codeply", "Eris Labs"], OG_CARD, "0.6"),
    ("blog.html", "/blog", "Notes from Yune (Codeply): the blog",
     "What we’re building at Yune, formerly Codeply, and why.",
     "Blog", [], "Blog",
     ["Yune blog", "Codeply blog"], OG_CARD, "0.5"),
    ("careers.html", "/careers", "Careers at Yune (Codeply)",
     "Yune, formerly Codeply, is a small team. There are no open roles right now.",
     "WebPage", [], "Careers",
     ["Yune careers", "Codeply jobs"], OG_CARD, "0.4"),
    ("chat.html", "/chat", "Yune web app (Codeply): chat with Yune in your browser",
     "Yune in your browser, formerly the Codeply web app: chat with Yune, search the web, and start work on your PC or in the cloud. Same account as the Yune app.",
     "WebPage", ["web"], "Web app",
     ["Yune web app", "Codeply web app", "Codeply chat", "AI chat in browser"], OG_CARD, "0.6"),
    ("lantern-download.html", "/lantern-download", "Lantern is coming soon · Yune (Codeply)",
     "Lantern, the AI agent browser from Yune (formerly Codeply), is coming soon to Windows, macOS and Linux. Try the interactive browser demo today.",
     "WebPage", ["lantern"], "Lantern download",
     ["Lantern download", "Lantern browser download"], LANTERN_CARD, "0.5"),
    ("privacy.html", "/privacy", "Privacy Policy · Yune (Codeply)",
     "What Yune, formerly Codeply, collects, why, and who it is shared with.",
     "WebPage", [], "Privacy Policy", ["Yune privacy", "Codeply privacy policy"], OG_CARD, "0.3"),
    ("terms.html", "/terms", "Terms of Service · Yune (Codeply)",
     "The terms for using Yune, formerly Codeply.",
     "WebPage", [], "Terms of Service", ["Yune terms", "Codeply terms of service"], OG_CARD, "0.3"),
    ("eula.html", "/eula", "End User License Agreement · Yune (Codeply)",
     "The licence for the Yune desktop app, formerly Codeply Craft.",
     "WebPage", [], "EULA", ["Yune EULA", "Codeply EULA"], OG_CARD, "0.3"),
]
NOT_FOUND = "404.html"
SITEMAP_IMAGES = {
    "/": [OG_CARD],
    "/lantern": [f"{SITE}/assets/products/lantern/hero-2400.webp", f"{SITE}/assets/products/lantern/agent-2400.webp", LANTERN_CARD],
}


def last_changed(rel: str) -> str:
    dirty = subprocess.run(["git", "status", "--porcelain", "--", rel], cwd=ROOT, capture_output=True, text=True).stdout.strip()
    if not dirty:
        out = subprocess.run(["git", "log", "-1", "--format=%cs", "--", rel], cwd=ROOT, capture_output=True, text=True).stdout.strip()
        if out:
            return out
    return datetime.date.today().isoformat()


def text_of(fragment: str) -> str:
    fragment = re.sub(r"<(script|style|svg)\b.*?</\1>", "", fragment, flags=re.S)
    fragment = re.sub(r"</?(p|br|li|ul|ol|div|h\d)\b[^>]*>", " ", fragment)
    fragment = re.sub(r"<[^>]+>", "", fragment)
    return re.sub(r"\s+", " ", html.unescape(fragment)).strip()


def faq_items(page: str):
    body = re.sub(r"<(nav|header)\b.*?</\1>", "", page, flags=re.S)
    items = []
    for block in re.findall(r"<details\b[^>]*>(.*?)</details>", body, re.S):
        q = re.search(r"<summary\b[^>]*>(.*?)</summary>", block, re.S)
        if not q:
            continue
        question, answer = text_of(q.group(1)), text_of(block[q.end():])
        if question.endswith("?") and answer:
            items.append((question, answer))
    return items


def set_attr_tag(page: str, pattern: str, value: str) -> str:
    """Set content="..." on the first tag matching pattern (a regex for the tag's opening)."""
    esc = html.escape(value, quote=True)
    return re.sub(rf'({pattern}[^>]*?content=")[^"]*(")', lambda m: m.group(1) + esc + m.group(2), page, count=1)


def has(page: str, pattern: str) -> bool:
    outside = re.sub(r"<!-- seo:start.*?<!-- seo:end -->", "", page, flags=re.S)
    return re.search(pattern, outside) is not None


def build_page(cfg) -> None:
    file, path, title, desc, ptype, products, crumb, keywords, image, _ = cfg
    p = ROOT / file
    page = p.read_text(encoding="utf-8")
    url = f"{SITE}{path}"

    # Title, description and the Open Graph pair, in place.
    page = re.sub(r"<title>.*?</title>", lambda m: f"<title>{html.escape(title, quote=False)}</title>", page, count=1, flags=re.S)
    page = set_attr_tag(page, r'<meta name="description"', desc)
    page = set_attr_tag(page, r'<meta property="og:title"', title)
    page = set_attr_tag(page, r'<meta property="og:description"', desc)
    page = set_attr_tag(page, r'<meta property="og:site_name"', "Yune")
    page = re.sub(r'\s*<meta name="robots"[^>]*>', "", page)  # the block sets it

    indent = "  " if re.search(r"\n  <meta charset", page) else ""
    tags = [
        '<meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1">',
        f'<meta name="keywords" content="{html.escape(", ".join(BRAND_KEYWORDS + keywords))}">',
        '<meta name="application-name" content="Yune">',
        f'<link rel="describedby" type="text/markdown" href="{SITE}/llms.txt">',
    ]
    if not has(page, r'rel="manifest"'):
        tags += ['<link rel="icon" href="/favicons/favicon.ico" sizes="32x32">',
                 '<link rel="icon" type="image/png" href="/favicons/favicon-32x32.png" sizes="32x32">',
                 '<link rel="apple-touch-icon" href="/favicons/apple-touch-icon.png">',
                 '<link rel="manifest" href="/favicons/site.webmanifest">']
    if not has(page, r'property="og:url"'):
        tags.append(f'<meta property="og:url" content="{url}">')
    if not has(page, r'property="og:image"'):
        tags.append(f'<meta property="og:image" content="{image}">')
    if not has(page, r'property="og:image:width"'):
        tags += ['<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">']
    alt = "Lantern by Yune. Your tabs, handled." if image == LANTERN_CARD else "Yune, formerly Codeply: your AI companion"
    if not has(page, r'property="og:image:alt"'):
        tags.append(f'<meta property="og:image:alt" content="{html.escape(alt)}">')
    tags += [
        '<meta property="og:locale" content="en_US">',
        f'<meta name="twitter:title" content="{html.escape(title)}">',
        f'<meta name="twitter:description" content="{html.escape(desc)}">',
        f'<meta name="twitter:image" content="{image}">',
        f'<meta name="twitter:image:alt" content="{html.escape(alt)}">',
    ]
    if not has(page, r'name="twitter:card"'):
        tags.append('<meta name="twitter:card" content="summary_large_image">')

    graph = [ORG, WEBSITE]
    node = {
        "@type": ptype,
        "@id": f"{url}#webpage",
        "url": url,
        "name": title,
        "description": desc,
        "inLanguage": "en",
        "isPartOf": {"@id": f"{SITE}/#website"},
        "publisher": {"@id": f"{SITE}/#org"},
        "dateModified": last_changed(file),
        "image": image,
    }
    if ptype == "TechArticle":
        node["headline"] = title
        node["author"] = {"@id": f"{SITE}/#org"}
    if ptype == "Blog":
        m = re.search(r'<article\b[^>]*id="([^"]+)"[^>]*>.*?<h[12][^>]*>(.*?)</h[12]>', page, re.S)
        if m:
            node["blogPost"] = [{"@type": "BlogPosting", "headline": text_of(m.group(2)), "url": f"{url}#{m.group(1)}",
                                 "author": {"@id": f"{SITE}/#org"}, "publisher": {"@id": f"{SITE}/#org"},
                                 "image": image, "dateModified": last_changed(file)}]
    if products:
        node["about"] = [{"@id": PRODUCTS[k]["@id"]} for k in products]
        if len(products) == 1:
            node["mainEntity"] = {"@id": PRODUCTS[products[0]]["@id"]}
        graph += [PRODUCTS[k] for k in products]
    else:
        node["about"] = {"@id": f"{SITE}/#org"}
    graph.append(node)
    if crumb:
        graph.append({"@type": "BreadcrumbList", "@id": f"{url}#breadcrumb", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Yune", "item": f"{SITE}/"},
            {"@type": "ListItem", "position": 2, "name": crumb, "item": url},
        ]})
        node["breadcrumb"] = {"@id": f"{url}#breadcrumb"}
    faq = faq_items(page)
    if faq:
        graph.append({"@type": "FAQPage", "@id": f"{url}#faq", "isPartOf": {"@id": f"{url}#webpage"}, "mainEntity": [
            {"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]})

    ld = json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, indent=1).replace("</", "<\\/")
    block = "\n".join([f"{indent}<!-- seo:start: generated by tools/seo.py, do not edit by hand -->"]
                      + [indent + t for t in tags]
                      + [f'{indent}<script type="application/ld+json">', ld, f"{indent}</script>", f"{indent}<!-- seo:end -->"])
    if "<!-- seo:start" in page:
        page = re.sub(r"[ \t]*<!-- seo:start.*?<!-- seo:end -->", lambda m: block, page, count=1, flags=re.S)
    else:
        page = page.replace("</head>", block + "\n</head>", 1)
    p.write_text(page, encoding="utf-8")
    print(f"{file:22} {len(faq):2} FAQ  {', '.join(n['@type'] for n in graph)}")


def build_404() -> None:
    p = ROOT / NOT_FOUND
    page = p.read_text(encoding="utf-8")
    # A 404 is served at every missing address: no canonical, no og:url, never indexed.
    page = re.sub(r'\s*<link rel="canonical"[^>]*>', "", page)
    page = re.sub(r'\s*<meta property="og:url"[^>]*>', "", page)
    page = re.sub(r'<meta name="robots"[^>]*>', '<meta name="robots" content="noindex, follow">', page)
    p.write_text(page, encoding="utf-8")


def build_sitemap() -> None:
    rows = []
    for file, path, *_rest in PAGES:
        prio = _rest[-1]
        imgs = "".join(f"\n    <image:image><image:loc>{u}</image:loc></image:image>" for u in SITEMAP_IMAGES.get(path, []))
        rows.append(f"  <url>\n    <loc>{SITE}{path}</loc>\n    <lastmod>{last_changed(file)}</lastmod>\n    <priority>{prio}</priority>{imgs}\n  </url>")
    xml = ('<?xml version="1.0" encoding="UTF-8"?>\n<!-- Generated by tools/seo.py -->\n'
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'
           + "\n".join(rows) + "\n</urlset>\n")
    (ROOT / "sitemap.xml").write_text(xml, encoding="utf-8")


if __name__ == "__main__":
    for cfg in PAGES:
        build_page(cfg)
    build_404()
    build_sitemap()
    print("sitemap.xml:", len(PAGES), "pages")
