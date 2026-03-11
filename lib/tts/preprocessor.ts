/**
 * Preprocess text for TTS to handle acronyms, ordinals, and
 * project names that don't pronounce well as-is.
 */

const ACRONYM_MAP: Record<string, string> = {
  "DSK0": "D S K Zero",
  "CE3": "C E Three",
  "CE3.io": "C E Three dot I O",
  "UI": "U I",
  "UX": "U X",
  "UI/UX": "U I U X",
  "AI": "A I",
  "NFT": "N F T",
  "NFTs": "N F Ts",
  "DApp": "D App",
  "DApps": "D Apps",
  "MBA": "M B A",
  "MICA": "Micah",
  "ENTP": "E N T P",
  "RAG": "rag",
  "LLM": "L L M",
  "LLMs": "L L Ms",
  "API": "A P I",
  "APIs": "A P Is",
  "SDK": "S D K",
  "CLI": "C L I",
  "TTS": "T T S",
  "MCP": "M C P",
  "CI/CD": "C I C D",
  "CDN": "C D N",
  "CSS": "C S S",
  "HTML": "H T M L",
  "JS": "J S",
  "TS": "T S",
  "SQL": "sequel",
  "NoSQL": "no sequel",
  "KMOJI": "K Moji",
  "WCAG": "W Cag",
  "MAU": "M A U",
  "MAUs": "M A Us",
  "DAO": "D A O",
  "DAOs": "D A Os",
  "ERC": "E R C",
  "L3": "L Three",
  "Web3": "Web Three",
  "3D": "three D",
  "GPT": "G P T",
  "zkSync": "Z K Sync",
  "ElizaOS": "Eliza O S",
  "Neo4j": "Neo four J",
  "OAuth": "O Auth",
  "OAuth2": "O Auth Two",
  "WebGL": "Web G L",
  "npm": "N P M",
  "npx": "N P X",
  "CRUD": "crud",
  "REST": "rest",
  "SaaS": "sass",
  "CTO": "C T O",
  "CEO": "C E O",
  "ROI": "R O I",
  "P.L.A.Y.E.R": "Player",
  "PLAYER 1ST": "Player First",
  "TS-SCI": "T S S C I",
};

const ORDINAL_MAP: Record<string, string> = {
  "1st": "first",
  "2nd": "second",
  "3rd": "third",
  "4th": "fourth",
  "5th": "fifth",
  "6th": "sixth",
  "7th": "seventh",
  "8th": "eighth",
  "9th": "ninth",
  "10th": "tenth",
};

/**
 * Expand numbers with suffixes (e.g., "200K" → "200 thousand", "10M" → "10 million")
 */
function expandMetricNumbers(text: string): string {
  return text
    .replace(/(\d+)\+/g, "$1 plus")
    .replace(/(\d+)K\b/gi, "$1 thousand")
    .replace(/(\d+)M\b/gi, "$1 million")
    .replace(/(\d+)B\b/gi, "$1 billion");
}

/**
 * Remove markdown formatting that doesn't belong in speech
 */
function stripMarkdown(text: string): string {
  return text
    .replace(/\*\*(.*?)\*\*/g, "$1")     // bold
    .replace(/\*(.*?)\*/g, "$1")          // italic
    .replace(/`(.*?)`/g, "$1")            // inline code
    .replace(/#{1,6}\s/g, "")             // headings
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // links → just text
    .replace(/\n{2,}/g, ". ")             // double newlines → pause
    .replace(/\n/g, " ")                  // single newlines → space
    .replace(/—/g, ", ")                  // em dash → comma pause
    .replace(/–/g, ", ");                 // en dash → comma pause
}

/**
 * Main preprocessor: converts text to TTS-friendly form
 */
export function preprocessForTTS(text: string): string {
  let result = text;

  // Strip markdown
  result = stripMarkdown(result);

  // Replace acronyms (longest match first to avoid partial replacements)
  const sorted = Object.entries(ACRONYM_MAP).sort(
    (a, b) => b[0].length - a[0].length
  );
  for (const [acronym, spoken] of sorted) {
    // Word-boundary aware replacement
    const escaped = acronym.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    result = result.replace(new RegExp(`\\b${escaped}\\b`, "g"), spoken);
  }

  // Replace ordinals
  for (const [ordinal, spoken] of Object.entries(ORDINAL_MAP)) {
    result = result.replace(new RegExp(`\\b${ordinal}\\b`, "gi"), spoken);
  }

  // Expand metric numbers (200K → 200 thousand)
  result = expandMetricNumbers(result);

  // URLs → skip them (just say "link")
  result = result.replace(/https?:\/\/[^\s]+/g, "link");

  // Clean up multiple spaces
  result = result.replace(/\s{2,}/g, " ").trim();

  return result;
}
