import { promises as fs } from "fs";
import path from "path";

export type StoryDefinition = { id: string; title: string; organization: string; summary: string; facts: string[]; patterns: RegExp[]; excludedCompetencies?: string[] };
type StoredStoryDefinition = Omit<StoryDefinition, "patterns"> & { patterns: string[] };

const DEFAULT_STORIES: StoredStoryDefinition[] = [
  { id: "example-launch", title: "Zero-to-One Product Launch", organization: "Example Company", summary: "Replace this example with a product or project from your own experience.", facts: ["Defined the user problem", "Prioritized an MVP", "Measured the launch"], patterns: ["product launch", "zero.to.one", "MVP"] },
  { id: "example-alignment", title: "Cross-Functional Alignment", organization: "Example Company", summary: "Replace this example with a story about aligning people around a difficult trade-off.", facts: ["Different stakeholder priorities", "Shared decision criteria", "Documented outcome"], patterns: ["stakeholder", "conflict", "alignment", "trade.off"] },
];

function compile(stories: StoredStoryDefinition[]): StoryDefinition[] {
  return stories.map((story) => ({ ...story, patterns: story.patterns.map((pattern) => new RegExp(pattern, "i")) }));
}

const storiesFile = () => path.join(process.cwd(), "data", "profile", "stories.json");

async function readStoredStories(): Promise<StoredStoryDefinition[] | null> {
  try {
    const stored = JSON.parse(await fs.readFile(storiesFile(), "utf8"));
    return Array.isArray(stored) ? stored as StoredStoryDefinition[] : null;
  } catch {
    return null;
  }
}

export async function getStoryBank() {
  return compile((await readStoredStories()) || DEFAULT_STORIES);
}

export function isExampleStory(id: string) {
  return DEFAULT_STORIES.some((story) => story.id === id);
}

const escapeKeyword = (keyword: string) => keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const unescapeKeyword = (pattern: string) => pattern.replace(/\\(.)/g, "$1");

// Keywords are shown to the user as plain words; stored patterns stay regular expressions for matching.
export function keywordsFor(story: StoryDefinition) {
  return story.patterns.map((pattern) => unescapeKeyword(pattern.source));
}

export type StoryInput = { id?: string; title: string; organization: string; summary: string; facts: string[]; keywords: string[] };

async function writeStories(stories: StoredStoryDefinition[]) {
  await fs.mkdir(path.dirname(storiesFile()), { recursive: true });
  await fs.writeFile(storiesFile(), JSON.stringify(stories, null, 2));
}

export async function saveStory(input: StoryInput) {
  const title = input.title.trim();
  if (!title) throw new Error("A story needs a title.");
  const keywords = input.keywords.map((word) => word.trim()).filter(Boolean);
  // The examples are replaced, not kept, once the user saves a story of their own.
  const current = (await readStoredStories()) || [];
  const existing = input.id ? current.find((story) => story.id === input.id) : undefined;
  const id = existing?.id || `story-${Date.now().toString(36)}`;
  const story: StoredStoryDefinition = {
    ...existing,
    id,
    title,
    organization: input.organization.trim(),
    summary: input.summary.trim(),
    facts: input.facts.map((fact) => fact.trim()).filter(Boolean),
    patterns: (keywords.length ? keywords : [title]).map(escapeKeyword),
  };
  await writeStories(existing ? current.map((item) => (item.id === id ? story : item)) : [...current, story]);
  return story;
}

export async function deleteStory(id: string) {
  const current = (await readStoredStories()) || [];
  await writeStories(current.filter((story) => story.id !== id));
}

export function identifyStory(text: string, stories: StoryDefinition[]) {
  const ranked = stories.map((story) => ({ story, score: story.patterns.reduce((score, pattern) => score + (pattern.test(text) ? 1 : 0), 0) })).sort((a, b) => b.score - a.score);
  return ranked[0]?.score ? ranked[0].story : undefined;
}
