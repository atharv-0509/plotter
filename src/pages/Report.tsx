import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Camera, ImagePlus, MessagesSquare, Mic, Sparkles, Zap } from "lucide-react";
import { useIssues } from "../store";
import { useAuth } from "../lib/auth";
import { useSpeech } from "../lib/useSpeech";
import AgentTimeline from "../components/AgentTimeline";
import ChatIntake from "../components/ChatIntake";
import type { AgentStep } from "../types";
import { MAP_CENTER } from "../data/mock";

type Phase = "form" | "processing";

const QUICK = ["Pothole", "Streetlight", "Water leak", "Garbage", "Drainage"];

const LANGS = [
  { code: "en-IN", label: "English" },
  { code: "hi-IN", label: "हिन्दी" },
  { code: "kn-IN", label: "ಕನ್ನಡ" },
  { code: "ta-IN", label: "தமிழ்" },
  { code: "te-IN", label: "తెలుగు" },
  { code: "mr-IN", label: "मराठी" },
  { code: "bn-IN", label: "বাংলা" },
];

export default function Report() {
  const { submitReport, getIssue } = useIssues();
  const { reporterName } = useAuth();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  const [phase, setPhase] = useState<Phase>("form");
  const [desc, setDesc] = useState("");
  const [imageUrl, setImageUrl] = useState<string | undefined>();
  const [imageBase64, setImageBase64] = useState<string | undefined>();
  const [mimeType, setMimeType] = useState<string | undefined>();
  const [address, setAddress] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | undefined>();
  const [locLoading, setLocLoading] = useState(false);
  const [lang, setLang] = useState("en-IN");
  const [steps, setSteps] = useState<AgentStep[]>([]);
  const [newId, setNewId] = useState<string>();
  const [mode, setMode] = useState<"form" | "chat">("form");

  const { supported: voiceSupported, listening, toggle: toggleVoice } = useSpeech((t) =>
    setDesc((d) => (d ? d + " " : "") + t)
  );

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (!f) return;
    setImageUrl(URL.createObjectURL(f));
    setMimeType(f.type || "image/jpeg");
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setImageBase64(result.split(",")[1]); // strip the data: prefix for Gemini
    };
    reader.readAsDataURL(f);
  }

  function useLocation() {
    if (!navigator.geolocation) {
      setAddress("Koramangala, Bengaluru");
      return;
    }
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setCoords({ lat: latitude, lng: longitude });
        try {
          // Free OpenStreetMap reverse geocoding (no key needed).
          const r = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`,
            { headers: { Accept: "application/json" } }
          );
          const d = await r.json();
          setAddress(d.display_name || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
        } catch {
          setAddress(`${latitude.toFixed(5)}, ${longitude.toFixed(5)}`);
        }
        setLocLoading(false);
      },
      () => {
        setAddress("Location permission denied");
        setLocLoading(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  function submit(override?: { description?: string; address?: string }) {
    const isChat = !!override;
    const id = submitReport(
      {
        description: override?.description ?? desc,
        imageUrl: isChat ? undefined : imageUrl,
        imageBase64: isChat ? undefined : imageBase64,
        mimeType: isChat ? undefined : mimeType,
        lat: coords?.lat ?? MAP_CENTER.lat + (Math.random() - 0.5) * 0.01,
        lng: coords?.lng ?? MAP_CENTER.lng + (Math.random() - 0.5) * 0.01,
        address: override?.address ?? (address || "Koramangala, Bengaluru"),
        reportedBy: reporterName,
      },
      (step) => setSteps((s) => [...s, step])
    );
    setNewId(id);
    setSteps([]);
    setPhase("processing");
  }

  const issue = newId ? getIssue(newId) : undefined;
  const done = steps.length >= 4;

  if (phase === "processing") {
    return (
      <div className="space-y-4">
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="relative">
              <img src="/logo.svg" alt="Plotter" className="h-11 w-11" />
              {!done && (
                <span className="absolute -right-1 -top-1 h-3.5 w-3.5 animate-pulseDot rounded-full bg-emerald-400 ring-2 ring-white" />
              )}
            </div>
            <div>
              <div className="text-sm font-bold text-ink">
                {done ? "Report filed by agents ✅" : "Agents are working on your report…"}
              </div>
              <div className="text-xs text-muted">
                Report <span className="font-semibold">{newId}</span> ·{" "}
                {issue?.category ?? "classifying"} · {issue?.severity ?? "—"}
              </div>
            </div>
          </div>

          {imageUrl &&
            (mimeType?.startsWith("video") ? (
              <video src={imageUrl} controls className="mt-3 h-40 w-full rounded-xl object-cover ring-1 ring-black/5" />
            ) : (
              <img src={imageUrl} alt="" className="mt-3 h-40 w-full rounded-xl object-cover ring-1 ring-black/5" />
            ))}

          <div className="mt-4">
            {steps.length === 0 ? (
              <div className="flex items-center gap-2 text-sm text-muted">
                <span className="h-2 w-2 animate-pulseDot rounded-full bg-brand-500" />
                Triage Agent is analyzing your report with Gemini…
              </div>
            ) : (
              <AgentTimeline steps={steps} />
            )}
          </div>
        </div>

        {done && (
          <div className="grid grid-cols-2 gap-3">
            <button className="btn-ghost" onClick={() => { setPhase("form"); setDesc(""); setImageUrl(undefined); setImageBase64(undefined); setMimeType(undefined); setAddress(""); setCoords(undefined); }}>
              Report another
            </button>
            <button className="btn-primary" onClick={() => navigate(`/track/${newId}`)}>
              Track this issue →
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-bold tracking-tight text-ink">Report an issue</h1>
        <p className="text-sm text-muted">
          Snap a photo, or just chat — our agents classify it, file it, and track it for you.
        </p>
      </div>

      {/* Mode toggle */}
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-gray-100 p-1">
        <button
          onClick={() => setMode("form")}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition ${
            mode === "form" ? "bg-white text-ink shadow-card" : "text-muted"
          }`}
        >
          <Zap className="h-4 w-4" /> Quick form
        </button>
        <button
          onClick={() => setMode("chat")}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-semibold transition ${
            mode === "chat" ? "bg-white text-ink shadow-card" : "text-muted"
          }`}
        >
          <MessagesSquare className="h-4 w-4" /> Chat
        </button>
      </div>

      {mode === "chat" ? (
        <ChatIntake onComplete={(r) => submit(r)} />
      ) : (
        <>
      {/* Photo */}
      <div className="card">
        <input ref={fileRef} type="file" accept="image/*,video/*" hidden onChange={onFile} />
        {imageUrl ? (
          <div className="relative">
            {mimeType?.startsWith("video") ? (
              <video src={imageUrl} controls className="h-48 w-full rounded-xl object-cover ring-1 ring-black/5" />
            ) : (
              <img src={imageUrl} alt="" className="h-48 w-full rounded-xl object-cover ring-1 ring-black/5" />
            )}
            <button
              onClick={() => fileRef.current?.click()}
              className="absolute bottom-2 right-2 flex items-center gap-1 rounded-lg bg-black/60 px-3 py-1.5 text-xs font-semibold text-white"
            >
              <Camera className="h-3.5 w-3.5" /> Retake
            </button>
          </div>
        ) : (
          <button
            onClick={() => fileRef.current?.click()}
            className="flex h-44 w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-brand-200 bg-brand-50/40 text-brand-700"
          >
            <ImagePlus className="h-9 w-9" />
            <span className="text-sm font-semibold">Tap to add a photo / video</span>
            <span className="text-xs text-muted">Gemini reads the image to auto-categorize</span>
          </button>
        )}
      </div>

      {/* Description */}
      <div className="card space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-sm font-semibold text-ink">What's the problem?</label>
          {voiceSupported && (
            <div className="flex items-center gap-2">
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                className="rounded-lg bg-gray-50 px-2 py-1 text-xs font-semibold text-muted outline-none ring-1 ring-black/5"
                title="Speak in your language"
              >
                {LANGS.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
              <button
                onClick={() => toggleVoice(lang)}
                className={`grid h-8 w-8 place-items-center rounded-full ring-1 ring-black/5 ${
                  listening ? "animate-pulseDot bg-red-500 text-white" : "bg-brand-50 text-brand-700"
                }`}
                title={listening ? "Listening… tap to stop" : "Tap to speak"}
              >
                <Mic className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
        <textarea
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          rows={3}
          placeholder={listening ? "Listening… speak now" : "e.g. Large pothole near the junction, dangerous for bikes after rain"}
          className="w-full resize-none rounded-xl bg-gray-50 p-3 text-sm outline-none ring-1 ring-black/5 focus:ring-brand-400"
        />
        <div className="flex flex-wrap gap-2">
          {QUICK.map((q) => (
            <button
              key={q}
              onClick={() => setDesc((d) => (d ? d + " " : "") + q.toLowerCase())}
              className="chip bg-gray-100 text-muted hover:bg-gray-200"
            >
              + {q}
            </button>
          ))}
        </div>
      </div>

      {/* Location */}
      <div className="card flex items-center justify-between">
        <div className="min-w-0">
          <div className="text-sm font-semibold text-ink">📍 Location</div>
          <div className="truncate text-xs text-muted">
            {locLoading ? "Getting your location…" : address || "Not set — we'll geo-tag it"}
          </div>
        </div>
        <button onClick={useLocation} disabled={locLoading} className="btn-ghost flex-none disabled:opacity-50">
          {locLoading ? "Locating…" : "Use my location"}
        </button>
      </div>

      <button
        onClick={() => submit()}
        disabled={!desc.trim() && !imageUrl}
        className="btn-primary w-full py-3 text-base disabled:opacity-50"
      >
        <Sparkles className="h-5 w-5" /> Submit to agents
      </button>
        </>
      )}
    </div>
  );
}
