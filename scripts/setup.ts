#!/usr/bin/env npx tsx
// =============================================================================
// Digital Twin — Interactive Setup Script
// =============================================================================
// Run with: npm run setup
//
// This script helps you personalize your Digital Twin by:
// 1. Scraping your portfolio/website for content
// 2. Parsing your LinkedIn profile (from a PDF export)
// 3. Reading your resume (PDF or text)
// 4. Generating a personalized persona.ts knowledge base using AI
//
// Prerequisites: LLM_API_KEY must be set in .env.local
// =============================================================================

import * as fs from "fs";
import * as path from "path";
import * as readline from "readline";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function ask(question: string): Promise<string> {
  return new Promise((resolve) => rl.question(question, resolve));
}

function printHeader() {
  console.log(`
╔═══════════════════════════════════════════════════════════════╗
║                   🤖 Digital Twin Setup                      ║
║                                                               ║
║  This wizard will help you create your AI knowledge base.     ║
║  It will gather information about you and generate the        ║
║  persona file that powers your digital twin.                  ║
╚═══════════════════════════════════════════════════════════════╝
  `);
}

function printSection(title: string) {
  console.log(`\n${"─".repeat(60)}`);
  console.log(`  ${title}`);
  console.log(`${"─".repeat(60)}\n`);
}

async function gatherInfo() {
  const info: Record<string, string> = {};

  printSection("1/6 — Basic Information");
  info.name = await ask("  Your full name: ");
  info.title = await ask("  Your professional title (e.g., Sr. Product Designer): ");
  info.location = await ask("  Your location (e.g., Austin, TX): ");
  info.email = await ask("  Your email (for contact links): ");

  printSection("2/6 — Online Presence");
  info.portfolio = await ask("  Portfolio URL (or press Enter to skip): ");
  info.linkedin = await ask("  LinkedIn URL (or press Enter to skip): ");
  info.github = await ask("  GitHub URL (or press Enter to skip): ");
  info.calendly = await ask("  Booking link — Calendly/Cal.com (or press Enter to skip): ");

  printSection("3/6 — Resume / CV");
  console.log("  Paste your resume content below. When done, type 'DONE' on a new line.\n");
  const resumeLines: string[] = [];
  const resumeRl = readline.createInterface({ input: process.stdin, output: process.stdout });
  info.resume = await new Promise<string>((resolve) => {
    const lines: string[] = [];
    const handler = (line: string) => {
      if (line.trim() === "DONE") {
        resumeRl.removeListener("line", handler);
        resolve(lines.join("\n"));
      } else {
        lines.push(line);
      }
    };
    resumeRl.on("line", handler);
  });

  printSection("4/6 — Skills & Tags");
  info.skills = await ask("  Your top skills (comma-separated, e.g., React, TypeScript, Figma, UX Research): ");

  printSection("5/6 — Personality & Voice");
  info.personality = await ask("  Describe your communication style in one sentence\n  (e.g., 'Direct and technical with dry humor'): ");
  info.funFact = await ask("  A fun fact or easter egg about you (optional): ");

  printSection("6/6 — Salary & Preferences (optional — press Enter to skip)");
  info.salary = await ask("  Salary range (e.g., '$140K-$180K'): ");
  info.rolePreference = await ask("  What kind of roles are you looking for?\n  ");

  return info;
}

function generatePrompt(info: Record<string, string>): string {
  return `You are a technical writer creating a TypeScript knowledge base file for an AI digital twin portfolio app.

Given the following information about a person, generate a complete persona.ts file that follows the EXACT export structure shown below. The file must export these named constants:
- BASE_PERSONA (string template literal)
- CAREER_HISTORY (string template literal)
- PROJECTS (string template literal)
- EDUCATION (string template literal)
- RECRUITER_QA (string template literal)
- FUN_PERSONALITY (string template literal)
- SYSTEM_PROMPT (assembled from above)
- JD_ANALYSIS_PROMPT (string template literal)

IMPORTANT RULES:
1. Keep the same Output Rules, Voice & Personality structure, Greeting & Context Gathering, and Behavioral Rules from the template — just personalize the content
2. Write in first person for the AI to speak as this person
3. Be specific — use real project names, metrics, and technologies from their resume
4. Keep responses concise — remember everything is spoken by a TTS avatar
5. The JD_ANALYSIS_PROMPT should use "personalTake" (not "richardsTake") in the JSON schema
6. Include 5-8 Recruiter FAQ questions with calibrated answers
7. Include 2-3 personality easter eggs

Here is the person's information:

NAME: ${info.name}
TITLE: ${info.title}
LOCATION: ${info.location}
EMAIL: ${info.email}
PORTFOLIO: ${info.portfolio || "Not provided"}
LINKEDIN: ${info.linkedin || "Not provided"}
GITHUB: ${info.github || "Not provided"}
SKILLS: ${info.skills}
COMMUNICATION STYLE: ${info.personality}
FUN FACT: ${info.funFact || "Not provided"}
SALARY RANGE: ${info.salary || "Not provided"}
ROLE PREFERENCE: ${info.rolePreference || "Not provided"}

RESUME:
${info.resume}

Generate the complete TypeScript file. Output ONLY the TypeScript code, no markdown fencing.`;
}

async function generatePersona(info: Record<string, string>) {
  // Check for API key
  const envPath = path.join(process.cwd(), ".env.local");
  let apiKey = process.env.LLM_API_KEY;

  if (!apiKey && fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, "utf-8");
    const match = envContent.match(/LLM_API_KEY=(.+)/);
    if (match) apiKey = match[1].trim();
  }

  if (!apiKey) {
    console.log("\n  ⚠️  LLM_API_KEY not found in .env.local");
    console.log("  To auto-generate your persona, add your API key first:");
    console.log("  1. Copy .env.example to .env.local");
    console.log("  2. Add your LLM_API_KEY");
    console.log("  3. Run 'npm run setup' again\n");
    console.log("  For now, saving your raw info so you can manually edit persona.ts\n");
    return null;
  }

  const baseUrl = process.env.LLM_BASE_URL || "https://openrouter.ai/api/v1";
  const model = process.env.LLM_MODEL || "anthropic/claude-sonnet-4";

  console.log(`\n  Generating your knowledge base with ${model}...`);
  console.log("  This may take 30-60 seconds.\n");

  try {
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: "user", content: generatePrompt(info) },
        ],
        temperature: 0.7,
        max_tokens: 8000,
      }),
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error("No content in API response");
    }

    // Strip any markdown fencing
    let code = content.trim();
    if (code.startsWith("```")) {
      code = code.replace(/^```(?:typescript|ts)?\n?/, "").replace(/\n?```$/, "");
    }

    return code;
  } catch (err) {
    console.error(`  ❌ Generation failed: ${err instanceof Error ? err.message : err}`);
    return null;
  }
}

function updateUIFiles(info: Record<string, string>) {
  const updates: Array<{ file: string; replacements: Array<[string, string]> }> = [
    {
      file: "components/layout/hero-section.tsx",
      replacements: [
        ["YOUR\\n              <br />\\n              NAME", `${info.name.split(" ")[0]?.toUpperCase() || "YOUR"}\\n              <br />\\n              ${info.name.split(" ").slice(1).join(" ").toUpperCase() || "NAME"}`],
        ["Your Title Here", info.title],
      ],
    },
    {
      file: "components/layout/header.tsx",
      replacements: [
        ["hello@example.com", info.email],
        ...(info.linkedin ? [["href=\"#\"\n            target=\"_blank\"\n            rel=\"noopener noreferrer\"\n            className=\"flex h-11 w-11", `href="${info.linkedin}"\n            target="_blank"\n            rel="noopener noreferrer"\n            className="flex h-11 w-11`] as [string, string]] : []),
      ],
    },
    {
      file: "components/layout/footer.tsx",
      replacements: [
        ["Your Name", info.name],
        ["hello@example.com", info.email],
      ],
    },
    {
      file: "app/layout.tsx",
      replacements: [
        ["Your Name", info.name],
        ["Your Title", info.title],
      ],
    },
  ];

  console.log("  Updating UI components with your info...");

  for (const { file, replacements } of updates) {
    const filePath = path.join(process.cwd(), file);
    if (!fs.existsSync(filePath)) continue;

    let content = fs.readFileSync(filePath, "utf-8");
    for (const [search, replace] of replacements) {
      content = content.replace(search, replace);
    }
    fs.writeFileSync(filePath, content);
    console.log(`    ✓ ${file}`);
  }

  // Update .env.local with calendar link if provided
  if (info.calendly) {
    const envPath = path.join(process.cwd(), ".env.local");
    if (fs.existsSync(envPath)) {
      let envContent = fs.readFileSync(envPath, "utf-8");
      envContent = envContent.replace(
        /NEXT_PUBLIC_CAL_LINK=.*/,
        `NEXT_PUBLIC_CAL_LINK=${info.calendly}`
      );
      fs.writeFileSync(envPath, envContent);
      console.log("    ✓ .env.local (calendar link)");
    }
  }
}

async function main() {
  printHeader();

  const info = await gatherInfo();

  printSection("Generating Your Digital Twin");

  // Try to generate persona with AI
  const generatedCode = await generatePersona(info);

  if (generatedCode) {
    const personaPath = path.join(process.cwd(), "lib/knowledge/persona.ts");
    fs.writeFileSync(personaPath, generatedCode);
    console.log("  ✅ Generated lib/knowledge/persona.ts");
  } else {
    // Save raw info for manual editing
    const infoPath = path.join(process.cwd(), "setup-info.json");
    fs.writeFileSync(infoPath, JSON.stringify(info, null, 2));
    console.log(`  📝 Saved your info to setup-info.json`);
    console.log("  Edit lib/knowledge/persona.ts manually using the template.\n");
  }

  // Update UI files regardless
  updateUIFiles(info);

  // Update skills in hero section
  if (info.skills) {
    const skills = info.skills.split(",").map((s) => s.trim()).slice(0, 6);
    const heroPath = path.join(process.cwd(), "components/layout/hero-section.tsx");
    if (fs.existsSync(heroPath)) {
      let hero = fs.readFileSync(heroPath, "utf-8");
      const skillsArray = skills.map((s) => `                    "${s}",`).join("\n");
      hero = hero.replace(
        /                    "Product Design",[\s\S]*?"AI\/ML",/,
        skillsArray
      );
      fs.writeFileSync(heroPath, hero);
      console.log("    ✓ hero-section.tsx (skill tags)");
    }
  }

  printSection("Setup Complete!");
  console.log("  Next steps:");
  console.log("  1. Review lib/knowledge/persona.ts — edit any details");
  console.log("  2. Add your Ready Player Me avatar to public/models/avatar.glb");
  console.log("  3. Set up your TTS voice (Cartesia or ElevenLabs)");
  console.log("  4. Run 'npm run dev' to preview");
  console.log("  5. Deploy to Vercel: 'vercel --prod'\n");

  rl.close();
}

main().catch((err) => {
  console.error("Setup error:", err);
  rl.close();
  process.exit(1);
});
