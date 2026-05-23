import type { StageEvent } from "./events";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

export type ModelProfile = "fast" | "balanced" | "quality";

export interface TransformRequest {
  rawText: string;
  semanticInstructions?: string;
  styleInstructions?: string;
  // Performance profile: backend resolves this to the concrete model.
  // Keeping frontend agnostic of model names preserves provider flexibility.
  modelProfile?: ModelProfile;
}

export async function startTransform(
  req: TransformRequest,
  onEvent: (event: StageEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  // ── Step 1: Submit job ──────────────────────────────────────────────────────
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/transform`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
      signal,
    });
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    throw new Error(
      `Cannot reach the Kairo backend at ${API_BASE}. ` +
      `Make sure the Spring Boot server is running (cd backend && ./mvnw spring-boot:run).`,
    );
  }

  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Job submission failed (HTTP ${res.status}): ${body || res.statusText}`);
  }

  const data = (await res.json()) as { jobId?: string };
  if (!data.jobId) {
    throw new Error("Backend did not return a jobId — check server logs.");
  }

  // ── Step 2: Stream progress events ─────────────────────────────────────────
  await streamEvents(`${API_BASE}/api/transform/${data.jobId}/events`, onEvent, signal);
}

async function streamEvents(
  url: string,
  onEvent: (event: StageEvent) => void,
  signal?: AbortSignal,
): Promise<void> {
  let res: Response;
  try {
    res = await fetch(url, { signal });
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    throw new Error("Lost connection to backend while opening the event stream.");
  }

  if (!res.ok) {
    throw new Error(`Event stream failed (HTTP ${res.status}).`);
  }
  if (!res.body) {
    throw new Error("Backend returned an empty event stream body.");
  }

  const reader  = res.body.getReader();
  const decoder = new TextDecoder();
  let   buffer  = "";

  try {
    while (true) {
      const { value, done } = await reader.read();

      if (done) {
        // ── Flush TextDecoder ───────────────────────────────────────────────
        // Calling decode() with no arguments (stream: false, the default) flushes
        // any bytes the decoder has buffered internally for multi-byte codepoints.
        // Required by the WHATWG Encoding spec when the stream is closed.
        buffer += decoder.decode();
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");

      // Keep the last (possibly incomplete) line in the buffer so it can be
      // combined with the next chunk. When the line IS complete it will end with
      // "\n" and the empty string popped here is harmless.
      buffer = lines.pop() ?? "";

      if (dispatchLines(lines, onEvent)) return; // terminal event received
    }
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    throw new Error("Connection dropped while streaming pipeline progress.");
  }

  // ── Drain remaining buffer ──────────────────────────────────────────────────
  // The stream is closed. The `buffer` may still contain a complete SSE data
  // line that arrived in the last chunk WITHOUT a trailing "\n". This happens
  // when the servlet container closes the connection before Tomcat flushes the
  // "\n\n" event terminator (a race between send() and complete()).
  //
  // The backend-side flush delay (PipelineContext.completeEmitter) reduces this
  // window; this drain is the client-side safety net that catches it regardless.
  if (dispatchLines(buffer.split("\n"), onEvent)) return;

  // Stream genuinely closed without a terminal event — treat as an error.
  throw new Error(
    "Pipeline stream closed before completion — the backend may have crashed. Check server logs.",
  );
}

// ── Helpers ──────────────────────────────────────────────────────────────────

// Iterate an array of raw SSE lines, dispatch well-formed events via onEvent.
// Returns true and stops immediately when a terminal event (pipeline_completed
// or pipeline_failed) is dispatched — the caller should return at that point.
//
// SSE field format: "data:<value>" OR "data: <value>"
// Spring's SseEmitter appends("data:") with NO space (verified: spring-webmvc
// SseEmitter.java → append("data:") + append('\n')).
// The SSE spec says a single leading space after the colon is optional and
// parsers MUST strip it.  We handle both to stay spec-correct.
function dispatchLines(
  lines: string[],
  onEvent: (event: StageEvent) => void,
): boolean {
  for (const line of lines) {
    if (!line.startsWith("data:")) continue;
    // Trim the optional single leading space so both "data:<json>" and
    // "data: <json>" are parsed identically.
    const raw = line.charCodeAt(5) === 32 /* ' ' */ ? line.slice(6) : line.slice(5);
    let event: StageEvent;
    try {
      event = JSON.parse(raw) as StageEvent;
    } catch {
      // Malformed SSE frame — skip and keep reading
      continue;
    }
    onEvent(event);
    if (event.kind === "pipeline_completed" || event.kind === "pipeline_failed") {
      return true; // terminal — caller should stop reading
    }
  }
  return false;
}
