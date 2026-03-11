# Digital Twin

An open-source AI portfolio that lets visitors chat with a 3D talking avatar version of you. Built with Next.js, Three.js, and real-time TTS lip-sync.

Instead of a static resume, give recruiters and collaborators an interactive conversation with your AI clone — powered by your own knowledge base, voice, and 3D avatar.

**[Live Demo](https://me-clone-v2.vercel.app)** | **[Original Project](https://github.com/xxist/me-clone)** by Richard Best

---

## Features

- **3D Talking Avatar** — Ready Player Me avatar with 67 morph targets powered by [TalkingHead.js](https://github.com/nicktechnitis/talkinghead)
- **Real-Time Lip Sync** — Streaming TTS audio drives avatar mouth movements frame-by-frame
- **LLM Chat** — Any OpenAI-compatible provider (OpenRouter, OpenAI, Anthropic, etc.)
- **Voice Cloning** — Use Cartesia Sonic or ElevenLabs to clone your actual voice
- **Job Description Analyzer** — Visitors paste a JD and get a structured fit analysis with scores
- **Streaming Pipeline** — LLM → sentence parser → TTS → viseme pipeline for zero-wait conversations
- **Voice Input** — Speech-to-text via Web Speech API
- **Multi-Language** — i18n-ready with language selector
- **Responsive** — Desktop side-by-side, mobile stacked layout
- **iframe Embeddable** — Drop into Framer, Webflow, or any site
- **Analytics Dashboard** — Optional Supabase-powered session tracking at `/insights`
- **Visitor Notifications** — Get emailed when someone chats (via Resend)

---

## Quick Start

### 1. Clone & Install

```bash
git clone https://github.com/xxist/digital-twin.git
cd digital-twin
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env.local
```

Edit `.env.local` with your API keys (see [Environment Variables](#environment-variables)).

### 3. Run Setup Wizard

```bash
npm run setup
```

The interactive setup wizard will:
- Ask for your name, title, links, and resume content
- Auto-generate your `lib/knowledge/persona.ts` knowledge base using AI
- Update UI components with your name, initials, and social links
- Configure skill tags and contact info

### 4. Start Dev Server

```bash
npm run dev
```

Visit `http://localhost:3000`

---

## Personalization Guide

### Knowledge Base (`lib/knowledge/persona.ts`)

This is the brain of your digital twin. It contains everything the AI knows about you:

| Section | What to Edit |
|---------|-------------|
| `BASE_PERSONA` | Voice, personality, greeting behavior (mostly keep as-is) |
| `CAREER_HISTORY` | Your work timeline with details and metrics |
| `PROJECTS` | Portfolio projects with links, tags, stack, and descriptions |
| `EDUCATION` | Degrees, certifications, skills, personality profile |
| `RECRUITER_QA` | Pre-calibrated answers for common interview questions |
| `FUN_PERSONALITY` | Easter eggs, fun facts, personal touches |
| `JD_ANALYSIS_PROMPT` | Scoring guidelines for the job description analyzer |

**Tip:** Run `npm run setup` to auto-generate this file from your resume.

### 3D Avatar

1. Create a free avatar at [readyplayer.me](https://readyplayer.me)
2. Download the GLB file with **ARKit blendshapes** enabled
3. Replace `public/models/avatar.glb` with your file
4. The included avatars work out of the box for testing

### Voice Cloning

**Cartesia (recommended):**
1. Sign up at [cartesia.ai](https://cartesia.ai)
2. Clone your voice with a ~30 second recording
3. Copy your Voice ID to `CARTESIA_VOICE_ID` in `.env.local`

**ElevenLabs (alternative):**
1. Sign up at [elevenlabs.io](https://elevenlabs.io)
2. Create a voice clone
3. Set `NEXT_PUBLIC_TTS_PROVIDER=elevenlabs` in `.env.local`

### UI Customization

These files contain placeholder content — update them with your info:

| File | What to Change |
|------|---------------|
| `components/layout/hero-section.tsx` | Your name, title, skill tags |
| `components/layout/header.tsx` | Initials, portfolio URL, social links |
| `components/layout/footer.tsx` | Name, social links |
| `components/chat/example-questions.tsx` | Suggested conversation starters |
| `components/shared/splash-screen.tsx` | Loading screen initials |
| `app/layout.tsx` | SEO metadata, structured data |
| `app/opengraph-image.tsx` | OG image with your name and title |
| `lib/constants.ts` | Project links (rendered as cards in chat) |

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `LLM_API_KEY` | **Yes** | API key for your LLM provider |
| `LLM_BASE_URL` | No | Provider URL (default: OpenRouter) |
| `LLM_MODEL` | No | Model ID (default: `anthropic/claude-sonnet-4`) |
| `CARTESIA_API_KEY` | For voice | Cartesia TTS API key |
| `CARTESIA_VOICE_ID` | For voice | Your cloned voice ID |
| `ELEVENLABS_API_KEY` | Alt voice | ElevenLabs API key |
| `ELEVENLABS_VOICE_ID` | Alt voice | ElevenLabs voice ID |
| `NEXT_PUBLIC_ENABLE_VOICE` | No | Enable TTS (default: `true`) |
| `NEXT_PUBLIC_ENABLE_AVATAR` | No | Enable 3D avatar (default: `true`) |
| `NEXT_PUBLIC_TTS_PROVIDER` | No | `cartesia` or `elevenlabs` |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional | Supabase anon key |
| `SUPABASE_SERVICE_KEY` | Optional | Supabase service key |
| `ANALYTICS_PASSWORD` | Optional | Password for `/insights` dashboard |
| `NEXT_PUBLIC_CAL_LINK` | Optional | Calendly/Cal.com booking URL |
| `RESEND_API_KEY` | Optional | Resend API key for visitor notifications |
| `NOTIFY_EMAIL` | Optional | Your email for visitor alerts |

---

## Deployment

### Vercel (recommended)

```bash
npm i -g vercel
vercel --prod
```

Add your environment variables in the Vercel dashboard under **Settings → Environment Variables**.

### One-Click Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/xxist/digital-twin)

### iframe Embedding

The app ships with permissive frame headers, so you can embed it in Framer, Webflow, or any site:

```html
<iframe src="https://your-deployment.vercel.app" width="100%" height="100%" style="border:none;"></iframe>
```

---

## Architecture

```
User types message
       │
       ▼
  Chat API (streaming SSE)
       │
       ▼
  LLM generates response tokens
       │
       ▼
  Sentence buffer (collects complete sentences)
       │
       ▼
  TTS API (Cartesia / ElevenLabs)
       │
       ▼
  Audio + Viseme timing data
       │
       ▼
  TalkingHead.js (Three.js avatar)
       │
       ▼
  Avatar speaks with real-time lip-sync
```

### Project Structure

```
app/                    # Next.js App Router
├── api/                # API routes (chat, tts, analyze-jd, session, etc.)
├── layout.tsx          # Root layout with metadata
├── page.tsx            # Home page
└── opengraph-image.tsx # Dynamic OG image

components/
├── avatar/             # 3D TalkingHead avatar + controls
├── chat/               # Chat panel, input, messages, voice input
├── jd-analyzer/        # Job description analysis modal + score cards
├── layout/             # Header, hero section, footer
├── shared/             # Error boundary, splash screen, i18n
└── ui/                 # shadcn/ui primitives

hooks/                  # Custom React hooks
lib/                    # Utilities, knowledge base, TTS providers
├── knowledge/
│   └── persona.ts      # ← YOUR KNOWLEDGE BASE (edit this!)
types/                  # TypeScript definitions
public/models/          # 3D avatar GLB files
```

---

## Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org) (App Router) + TypeScript
- **3D Avatar:** [TalkingHead.js](https://github.com/nicktechnitis/talkinghead) + [Three.js](https://threejs.org)
- **Avatar Models:** [Ready Player Me](https://readyplayer.me)
- **TTS:** [Cartesia Sonic](https://cartesia.ai) / [ElevenLabs](https://elevenlabs.io)
- **LLM:** Any OpenAI-compatible API via [OpenRouter](https://openrouter.ai)
- **Styling:** [Tailwind CSS v4](https://tailwindcss.com) + [shadcn/ui](https://ui.shadcn.com)
- **Analytics:** [Supabase](https://supabase.com) (optional)
- **Notifications:** [Resend](https://resend.com) (optional)
- **Deployment:** [Vercel](https://vercel.com)

## Optional Features

### Supabase Analytics
Track sessions, messages, and JD analyses. See `lib/supabase-schema.sql` for the database schema.

### Email Notifications
Get notified when visitors chat. Set `RESEND_API_KEY` and `NOTIFY_EMAIL`.

### Calendar Booking
Show a "Book a Call" CTA in chat. Set `NEXT_PUBLIC_CAL_LINK` to your booking URL.

---

## Credits

- [TalkingHead.js](https://github.com/nicktechnitis/talkinghead) by @nicktechnitis
- [Ready Player Me](https://readyplayer.me)
- [Cartesia](https://cartesia.ai)
- [OpenRouter](https://openrouter.ai)
- Original project by [Richard Best](https://bestbuilds.io)

## License

MIT — see [LICENSE](LICENSE) for details.

Fork it. Make it yours. Ship it.
