import type { CollectionEntry } from "astro:content";

type Milestone = CollectionEntry<"milestones">;

/** Three to read next: the same kind of work first, then whatever follows, so no page is a dead end. */
export function nearby(here: Milestone, all: Milestone[]): Milestone[] {
  const others = all.filter((p) => p.id !== here.id && p.data.home).sort((a, b) => a.data.order - b.data.order);
  const at = others.findIndex((p) => p.data.order > here.data.order);
  const ahead = [...others.slice(at < 0 ? 0 : at), ...others.slice(0, at < 0 ? 0 : at)];
  return [...ahead.filter((p) => p.data.kind === here.data.kind), ...ahead.filter((p) => p.data.kind !== here.data.kind)].slice(0, 3);
}
