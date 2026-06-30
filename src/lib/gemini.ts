import type { Category, Hotspot, Severity } from "../types";
export type { Hotspot } from "../types";

// NOTE: For the hackathon demo this calls Gemini directly from the browser.
// Phase 2 moves these calls server-side into a Genkit flow (Firebase Functions)
// so the key isn't shipped to clients.
const KEY = import.meta.env.VITE_GEMINI_API_KEY as string | undefined;
const ENDPOINT = (m: string) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent?key=${KEY}`;

// Each model has its own free-tier daily quota, so we fall back across models on
// 429 (quota) / 503 (overloaded). This makes the live demo far more resilient.
const MODELS_GEN = ["gemini-2.5-flash-lite", "gemini-2.0-flash", "gemini-2.5-flash"];
const MODELS_GROUND = ["gemini-2.5-flash-lite", "gemini-2.5-flash", "gemini-2.0-flash"]; // all support google_search

export const geminiEnabled = () => Boolean(KEY);

/** POST a request body, trying models in order; skips a model on 429/503. Returns parsed JSON or null. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function generate(body: unknown, models: string[] = MODELS_GEN): Promise<any | null> {
  if (!KEY) return null;
  for (const m of models) {
    try {
      const res = await fetch(ENDPOINT(m), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.status === 429 || res.status === 503) continue; // quota/overloaded → next model
      if (!res.ok) continue;
      return await res.json();
    } catch {
      continue;
    }
  }
  return null;
}

/** Extract the first text part from a generateContent response. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function firstText(data: any): string | undefined {
  return data?.candidates?.[0]?.content?.parts?.[0]?.text;
}

export interface Classification {
  category: Category;
  severity: Severity;
  summary: string;
}

const TRIAGE_SYSTEM = `You are the Triage Agent for Plotter, a hyperlocal civic-issue platform.
Classify a citizen's report of a community problem from text, image, or video.
Rules:
- category MUST be exactly one of: Pothole, Water Leakage, Streetlight, Waste Management, Drainage, Other.
- severity MUST be exactly one of: Low, Medium, High, Critical.
- Escalate severity when there is danger to people, safety keywords (school, accident, dark, women),
  continuous damage, or flooding.
- summary: one concise sentence (max 14 words), neutral and factual.
Respond ONLY with JSON: {"category": ..., "severity": ..., "summary": ...}`;

// Few-shot examples (multi-shot prompting) to anchor category + severity judgments.
const TRIAGE_FEWSHOT = [
  {
    user: 'Citizen description: "Tiny crack on the footpath, barely noticeable"',
    model: '{"category":"Pothole","severity":"Low","summary":"Minor footpath crack, low risk."}',
  },
  {
    user: 'Citizen description: "Sewage overflowing onto the street near the school, kids wading through it"',
    model: '{"category":"Drainage","severity":"Critical","summary":"Sewage overflow by a school endangering children."}',
  },
  {
    user: 'Citizen description: "Streetlights off all week, the lane is pitch dark at night"',
    model: '{"category":"Streetlight","severity":"High","summary":"Week-long streetlight outage creating unsafe darkness."}',
  },
];

/**
 * Real Gemini multimodal classification with few-shot prompting. `imageBase64` is raw base64.
 * Works for photos and short videos (set mimeType e.g. "video/mp4").
 * Returns null on any failure so callers can fall back to the offline heuristic.
 */
export async function classifyReport(
  description: string,
  imageBase64?: string,
  mimeType = "image/jpeg"
): Promise<Classification | null> {
  if (!KEY) return null;

  const parts: Record<string, unknown>[] = [];
  if (imageBase64) parts.push({ inline_data: { mime_type: mimeType, data: imageBase64 } });
  const isVideo = mimeType.startsWith("video");
  parts.push({
    text: description?.trim()
      ? `Citizen description: "${description.trim()}"`
      : `The citizen submitted only a ${isVideo ? "video" : "photo"}. Classify from the media.`,
  });

  // Build few-shot conversation, then the real (possibly multimodal) turn.
  const contents = [
    ...TRIAGE_FEWSHOT.flatMap((ex) => [
      { role: "user", parts: [{ text: ex.user }] },
      { role: "model", parts: [{ text: ex.model }] },
    ]),
    { role: "user", parts },
  ];

  try {
    const data = await generate({
      system_instruction: { parts: [{ text: TRIAGE_SYSTEM }] },
      contents,
      generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
    });
    const text = firstText(data);
    if (!text) return null;
    const parsed = JSON.parse(text) as Classification;
    if (!parsed.category || !parsed.severity) return null;
    return parsed;
  } catch {
    return null;
  }
}

export interface GroundResult {
  text: string;
  sources: { title: string; uri: string }[];
  queries: string[];
}

/**
 * Verification Agent grounding: uses Grounding with Google Search to identify the
 * real municipal authority responsible for an issue, with citations. Returns null on failure.
 */
export async function groundVerification(
  category: Category,
  address: string
): Promise<GroundResult | null> {
  if (!KEY) return null;
  const prompt =
    `A citizen reported a "${category}" issue at "${address}, Bengaluru, India". ` +
    `In ONE concise sentence, name the exact municipal department/authority responsible for resolving it ` +
    `and the official complaint channel if known.`;

  try {
    const data = await generate(
      {
        contents: [{ parts: [{ text: prompt }] }],
        tools: [{ google_search: {} }],
        generationConfig: { temperature: 0.2 },
      },
      MODELS_GROUND
    );
    const cand = data?.candidates?.[0];
    const text: string | undefined = cand?.content?.parts?.[0]?.text;
    if (!text) return null;

    const gm = cand?.groundingMetadata ?? {};
    const seen = new Set<string>();
    const sources: { title: string; uri: string }[] = [];
    for (const ch of gm.groundingChunks ?? []) {
      const w = ch?.web;
      if (w?.title && !seen.has(w.title)) {
        seen.add(w.title);
        sources.push({ title: w.title, uri: w.uri ?? "" });
      }
    }
    return { text: text.trim(), sources: sources.slice(0, 4), queries: gm.webSearchQueries ?? [] };
  } catch {
    return null;
  }
}

export interface ResolutionVerdict {
  resolved: boolean;
  confidence: number; // 0..1
  note: string;
}

/**
 * Resolution Agent: Gemini looks at an "after" photo and judges whether the
 * reported issue appears fixed. `afterBase64` is raw base64 (no data: prefix).
 */
export async function verifyResolution(
  category: Category,
  description: string,
  afterBase64: string,
  mimeType = "image/jpeg"
): Promise<ResolutionVerdict | null> {
  if (!KEY) return null;

  const system = `You are the Resolution Agent for Plotter. A citizen submitted an "after" photo as proof
that a civic issue was fixed. Judge ONLY from the photo whether the issue appears resolved.
Be strict: if the photo is unclear or the problem is still visible, resolved=false.
Respond ONLY with JSON: {"resolved": boolean, "confidence": number (0-1), "note": one short sentence}.`;

  try {
    const data = await generate({
      system_instruction: { parts: [{ text: system }] },
      contents: [
        {
          parts: [
            { inline_data: { mime_type: mimeType, data: afterBase64 } },
            { text: `Original issue — category: "${category}". Description: "${description}". Is it fixed in this photo?` },
          ],
        },
      ],
      generationConfig: { temperature: 0.2, responseMimeType: "application/json" },
    });
    const text = firstText(data);
    if (!text) return null;
    const v = JSON.parse(text) as ResolutionVerdict;
    if (typeof v.resolved !== "boolean") return null;
    return v;
  } catch {
    return null;
  }
}

/**
 * Dispatch Agent: Gemini drafts the actual formal complaint letter sent to the department.
 */
export async function draftComplaint(args: {
  id: string;
  category: Category;
  severity: Severity;
  description: string;
  address: string;
  department: string;
}): Promise<string | null> {
  if (!KEY) return null;
  const system = `You are the Dispatch Agent for Plotter. Write a concise, formal civic complaint
addressed to the relevant municipal department (BBMP, Ward 151, Koramangala, Bengaluru).
Keep it under 110 words, polite and factual. Include the issue, location, severity, reference id,
and a request to resolve within the SLA. Plain text only — no markdown, no placeholders.`;
  const prompt = `Reference: ${args.id}
Category: ${args.category} | Severity: ${args.severity}
Location: ${args.address}
Department: ${args.department}
Citizen description: ${args.description}`;

  try {
    const data = await generate({
      system_instruction: { parts: [{ text: system }] },
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.3 },
    });
    return firstText(data)?.trim() ?? null;
  } catch {
    return null;
  }
}

/**
 * Insights Agent: Gemini analyzes recent reports to predict civic hotspots.
 */
export async function generateHotspots(
  reports: { category: Category; address: string; severity: Severity }[]
): Promise<Hotspot[] | null> {
  if (!KEY || reports.length === 0) return null;
  const system = `You are the Insights Agent for Plotter. Given recent civic reports, predict up to 3
"hotspots" — areas likely to see recurring or worsening problems. Base risk on clustering, severity,
and category patterns. category MUST be one of: Pothole, Water Leakage, Streetlight, Waste Management,
Drainage, Other. risk MUST be one of: Low, Medium, High.
Respond ONLY with a JSON array: [{"area": string, "risk": ..., "reason": one short sentence, "category": ...}].`;
  const list = reports
    .map((r) => `- ${r.category} (${r.severity}) at ${r.address}`)
    .join("\n");

  try {
    const data = await generate({
      system_instruction: { parts: [{ text: system }] },
      contents: [{ parts: [{ text: `Recent reports:\n${list}` }] }],
      generationConfig: { temperature: 0.3, responseMimeType: "application/json" },
    });
    const text = firstText(data);
    if (!text) return null;
    const arr = JSON.parse(text) as Hotspot[];
    return Array.isArray(arr) ? arr.slice(0, 3) : null;
  } catch {
    return null;
  }
}

// ---------- Conversational intake agent ----------
export interface IntakeTurn {
  role: "user" | "model";
  text: string;
}
export interface IntakeResult {
  done: boolean;
  question: string;
  report?: { category: Category; severity: Severity; summary: string; address: string };
}

const INTAKE_SYSTEM = `You are the Intake Agent for Plotter, a civic-issue reporting assistant.
Have a short, friendly conversation to collect a citizen's report. You need three things:
(1) what the problem is, (2) a location/landmark, (3) any safety or urgency detail.
Ask ONE concise question at a time. Do not ask for info already given. Be warm and brief.
Respond ONLY with JSON:
{"done": boolean, "question": string, "report": {"category": one of [Pothole,Water Leakage,Streetlight,Waste Management,Drainage,Other], "severity": one of [Low,Medium,High,Critical], "summary": string, "address": string} | null}
Set done=true and fill "report" ONLY once you have the problem + a location. Until then done=false,
"question" holds your next question, and "report" is null.`;

export async function chatIntake(history: IntakeTurn[]): Promise<IntakeResult | null> {
  if (!KEY) return null;
  try {
    const data = await generate({
      system_instruction: { parts: [{ text: INTAKE_SYSTEM }] },
      contents: history.map((t) => ({ role: t.role, parts: [{ text: t.text }] })),
      generationConfig: { temperature: 0.3, responseMimeType: "application/json" },
    });
    const text = firstText(data);
    if (!text) return null;
    const parsed = JSON.parse(text) as IntakeResult;
    if (typeof parsed.done !== "boolean") return null;
    return parsed;
  } catch {
    return null;
  }
}

// ---------- Escalation agent ----------
export interface Escalation {
  post: string;
  rights: string;
}

/** Drafts a public escalation post + a citizen-rights summary when an SLA is breached. */
export async function draftEscalation(args: {
  id: string;
  category: Category;
  severity: Severity;
  description: string;
  address: string;
  department: string;
}): Promise<Escalation | null> {
  if (!KEY) return null;
  const system = `You are the Escalation Agent for Plotter. A civic complaint has missed its resolution SLA.
Produce two things to hold authorities accountable:
1) "post": a concise, civil public/social post (max 280 chars) tagging the responsible department,
   stating the issue, location, reference id, and that the SLA was missed. 1-2 tags max, no spam.
2) "rights": 2-3 short sentences telling the citizen their escalation options and rights (e.g. grievance
   portals, RTI, escalation to higher authority) for this kind of civic issue in India.
Respond ONLY with JSON: {"post": string, "rights": string}.`;
  const prompt = `Reference ${args.id} | ${args.category} (${args.severity}) at ${args.address} | Dept: ${args.department} | ${args.description}`;
  try {
    const data = await generate({
      system_instruction: { parts: [{ text: system }] },
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.4, responseMimeType: "application/json" },
    });
    const text = firstText(data);
    if (!text) return null;
    const e = JSON.parse(text) as Escalation;
    if (!e.post) return null;
    return e;
  } catch {
    return null;
  }
}
