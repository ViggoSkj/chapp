// Mock client for the overhaul screens. Every call resolves after a short delay
// with a copy of the board's sample data, so screens are written against an
// async API from day one. Swap these bodies for `api()` calls from ../api.ts
// as the backend overhaul ships each contract.
import * as data from "./data";
import * as lib from "./library";
import * as pages from "./pages";
import type { AssistantContext } from "./types";

const LATENCY_MS = 120;

function respond<T>(value: T): Promise<T> {
  return new Promise(resolve => setTimeout(() => resolve(structuredClone(value)), LATENCY_MS));
}

export const mockApi = {
  me: () => respond(data.me),
  today: () => respond(data.today),
  daily: () => respond(data.daily),
  session: () => respond(data.session),
  reviewInbox: () => respond(data.reviewItems),
  exercises: () => respond(data.exercises),
  translate: () => respond(data.translate),
  listening: () => respond(data.listening),
  grammar: () => respond(data.grammar),
  games: () => respond(data.story),
  study: () => respond(data.study),
  whyChips: () => respond(data.whyChips),

  spot: () => respond(pages.spot),
  order: () => respond(pages.order),
  evidence: () => respond(pages.evidence),
  reply: () => respond(pages.reply),
  rewrite: () => respond(pages.rewrite),
  predict: () => respond(pages.predict),
  focus: () => respond(pages.focus),
  progress: () => respond(pages.progress),
  roadmap: () => respond(pages.roadmap),
  connections: () => respond(pages.connections),
  usage: () => respond(pages.usage),

  library: () => respond({ entries: lib.libraryEntries, meta: lib.libraryMeta }),
  libraryEntry: (id: string) => {
    const entry = lib.characterEntries.find(e => e.id === id || e.meanings.some(m => m.id === id));
    return entry ? respond(entry) : Promise.reject(new Error(`No library entry “${id}” in the mock data.`));
  },
  /** Meaning ids that open a character entry; used to prerender /library/[id]. */
  libraryMeaningIds: () => lib.characterEntries.flatMap(e => e.meanings.map(m => m.id)),

  /** Stand-in for the assistant endpoint (ASSISTANT-CONTEXT.md). */
  ask: (context: AssistantContext, question: string) =>
    respond({
      answer: `This is a mock reply. Once the assistant is connected it will answer “${question}” using ${context.looks.slice(0, 2).join(" and ").toLowerCase()} from ${context.where}.`,
      used: context.looks.slice(0, 2),
    }),

  signIn: (username: string, password: string) =>
    new Promise<{ ok: boolean }>(resolve => setTimeout(() => resolve({ ok: username.length > 0 && password.length > 0 }), LATENCY_MS * 3)),
};

export type MockApi = typeof mockApi;
