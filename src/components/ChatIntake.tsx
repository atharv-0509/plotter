import { useEffect, useRef, useState } from "react";
import { Mic, Send } from "lucide-react";
import { chatIntake, type IntakeTurn } from "../lib/gemini";
import { useSpeech } from "../lib/useSpeech";

const GREETING = "Hi! I'm the Plotter intake agent 👋 Tell me what civic issue you'd like to report.";

interface Msg {
  role: "user" | "agent";
  text: string;
}

export default function ChatIntake({
  onComplete,
}: {
  onComplete: (report: { description: string; address: string }) => void;
}) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const { supported: voiceSupported, listening, toggle: toggleVoice } = useSpeech((t) =>
    setInput((v) => (v ? v + " " : "") + t)
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, thinking]);

  async function send() {
    const text = input.trim();
    if (!text || thinking) return;
    const next: Msg[] = [...messages, { role: "user", text }];
    setMessages(next);
    setInput("");
    setThinking(true);

    const history: IntakeTurn[] = next.map((m) => ({
      role: m.role === "agent" ? "model" : "user",
      text: m.text,
    }));
    const res = await chatIntake(history);
    setThinking(false);

    if (!res) {
      setMessages((m) => [...m, { role: "agent", text: "Sorry, I had trouble there. Could you say that again?" }]);
      return;
    }
    if (res.done && res.report) {
      setMessages((m) => [...m, { role: "agent", text: "Got everything I need — filing it now ✅" }]);
      setTimeout(() => onComplete({ description: res.report!.summary, address: res.report!.address }), 600);
    } else {
      setMessages((m) => [...m, { role: "agent", text: res.question || "Could you tell me a bit more?" }]);
    }
  }

  return (
    <div className="card flex h-[60vh] flex-col p-0">
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        <Bubble role="agent" text={GREETING} />
        {messages.map((m, i) => (
          <Bubble key={i} role={m.role} text={m.text} />
        ))}
        {thinking && (
          <div className="flex items-center gap-2 text-sm text-muted">
            <span className="h-2 w-2 animate-pulseDot rounded-full bg-brand-500" />
            Intake agent is thinking…
          </div>
        )}
        <div ref={endRef} />
      </div>
      <div className="flex items-center gap-2 border-t border-black/5 p-3">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && send()}
          placeholder={listening ? "Listening…" : "Type your reply…"}
          className="flex-1 rounded-xl bg-gray-50 px-3 py-2.5 text-sm outline-none ring-1 ring-black/5 focus:ring-brand-400"
        />
        {voiceSupported && (
          <button
            onClick={() => toggleVoice("en-IN")}
            className={`grid h-10 w-10 flex-none place-items-center rounded-xl ring-1 ring-black/5 ${
              listening ? "animate-pulseDot bg-red-500 text-white" : "bg-brand-50 text-brand-700"
            }`}
          >
            <Mic className="h-4 w-4" />
          </button>
        )}
        <button
          onClick={send}
          disabled={!input.trim() || thinking}
          className="btn-primary h-10 w-10 flex-none rounded-xl p-0 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function Bubble({ role, text }: { role: "user" | "agent"; text: string }) {
  const isUser = role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[80%] animate-slideUp rounded-2xl px-3.5 py-2.5 text-sm ${
          isUser ? "bg-brand-600 text-white" : "bg-gray-100 text-ink"
        }`}
      >
        {text}
      </div>
    </div>
  );
}
