# Yune (formerly Codeply)

**Yune**, previously called **Codeply**, is a personal AI companion. It remembers what you like, notices what's coming up and gets things done: email, plans, bookings and code. Anything that sends, books, pays or changes something waits for your yes. Free to start.

This repository is the website at **[www.codeply.app](https://www.codeply.app)**.

| Product | What it is | Old Codeply name |
|---|---|---|
| [Yune](https://www.codeply.app/app) | The app for Windows and macOS: Chat mode for your day, Code mode for your projects | Codeply Craft |
| [Yune Code](https://www.codeply.app/code) | The AI coding agent in your terminal (Windows, macOS, Linux, WSL). The command is `codeply` | Codeply CLI |
| [Lantern](https://www.codeply.app/lantern) | A browser with Yune's agents working in your real tabs. Coming soon | |
| [The team](https://www.codeply.app/team) | AI teammates that Yune brings in when a job needs one | Codeply Wisp, Crew |
| [Web app](https://www.codeply.app/chat) | Chat with Yune in your browser | Codeply web app |

Get it at [www.codeply.app/download](https://www.codeply.app/download). Install Yune Code:

```bash
curl -fsSL https://codeply.app/install.sh | sh      # macOS, Linux, WSL
```

```powershell
irm https://codeply.app/install.ps1 | iex           # Windows
```

## The website

Static HTML on Vercel, with serverless functions in `api/` (Supabase for data, Whop for checkout).

- `*.html`: the pages. `vercel.json` maps clean URLs (`/app`, `/lantern`, ...) to them, redirects old Codeply and `/yune/...` addresses, and serves `404.html` for anything else.
- `chat.html` and `chat/`: the web app, built by the codeply-craft repo (`scripts/build-web.js`). Change it there; its metadata here is kept in step by `tools/seo.py`.
- `assets/`: styles, scripts, fonts, logos and product art.
- `api/`, `lib/`: serverless functions and their helpers. `lib/` is not served.
- `install.sh`, `install.ps1`: the Yune Code installers.

## Search and AI search

The canonical address is **https://www.codeply.app** (`codeply.app` and `codeply.vercel.app` redirect to it). Every page names both Yune and Codeply, so people who still search for Codeply find Yune.

- `tools/seo.py` sets every page's title, description, Open Graph and Twitter tags, keywords and JSON-LD (Organization, WebSite, the products as SoftwareApplication, breadcrumbs, and an FAQPage built from each page's visible questions), and rebuilds `sitemap.xml` with each page's last change. Edit the `PAGES` and `PRODUCTS` tables in it, never the `<!-- seo:start -->` block in a page. Run it after any page change and commit the result:

  ```bash
  python3 tools/seo.py
  ```

- `robots.txt`: open to search engines, AI search and assistants (ChatGPT, Claude, Perplexity, ...) and AI training crawlers by name. Closed: `/api/`, `/admin-analytics`, `/lib/` and people's chat links (`/chat/<id>`). The scripts under `/chat/` stay open so Google can render `/chat`.
- `llms.txt`, `llms-full.txt`: what Yune is, for AI agents, including the old Codeply names. Update them when products or releases change.
- `.well-known/security.txt` (renew `Expires` before the end of 2027).
- `<32 hex>.txt`: the IndexNow key. After a deploy that changes content, `sh tools/indexnow.sh` asks Bing (which also feeds ChatGPT search and Copilot), Yandex, Seznam and Naver to re-crawl.
- `vercel.json` also adds security headers, `noindex` for the API and admin, and returns 404 for files that aren't part of the site (`*.sql`, `lib/`, `tools/`, `README.md`, `package.json`).

## License

This project is open source and available under the MIT License.

## Contact

[mawais9171@gmail.com](mailto:mawais9171@gmail.com) · [Issues](https://github.com/AwaisSDev/Codeply/issues)

© 2026 Yune, a product of Eris Labs.
