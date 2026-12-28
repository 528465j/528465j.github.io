import { esc } from "./html.ts";

/** A mark on the tape. `at` runs from 0 (left end) to 1 (right end). */
export interface Tick {
  at: number;
  size: "s" | "m" | "l";
  label?: string;
  /** A shorter label for narrow screens. */
  brief?: string;
  /** Left out on a phone: the mark and its label, or only the label. */
  thin?: boolean | "label";
  /** Switched off: the label is struck through. */
  off?: boolean;
}

/** A red line the visitor pulls. Behind it sits a native slider, so the keyboard works too. */
export interface Handle {
  key: string;
  at: number;
  flag: string;
  /** What a screen reader says for the flag, when the flag alone is too short. */
  says?: string;
  name: string;
  value: number;
  min: number;
  max: number;
  step?: number;
}

export interface Tape {
  ticks: Tick[];
  handles: Handle[];
  /** Two handles select a stretch: dim what lies outside it, and let the stretch be dragged. */
  stretch?: boolean;
  /** Every label is a word, so they all take one small size on a phone. */
  wordy?: boolean;
  /** Anything that sits above the tape, already drawn, and the height it needs. */
  pins?: string;
  lift?: number;
}

const p = (x: number): string => +(100 * x).toFixed(3) + "%";

export function tapeHtml(t: Tape): string {
  let ruler = "";
  for (const k of t.ticks) {
    const cls = `t-${k.size}${k.off ? " off" : ""}`;
    ruler += `<rect class="${cls}${k.thin === true ? " thin" : ""}" x="${p(k.at)}"/>`;
    // A long mark carries its label at the foot of the tape, a middle one just below its own end.
    // On a phone, a wide label near the right end moves to the left of its mark, or it would be cut off.
    // A mark at the very end of the tape has no room after it on any screen.
    const last = k.at > 0.995;
    const place = `${k.size === "l" ? `y="100%" dx="${last ? -8 : 9}" dy="-12"` : `y="34%" dx="${last ? -5 : 6}"`}${last ? ' text-anchor="end"' : ""}`;
    const write = (label: string, extra: string): string => {
      const fit = `${label.length > 5 ? " wordy" : ""}${label.length > 2 && k.at > 0.9 && !last ? " t-end" : ""}${k.thin ? " thin" : ""}`;
      return `<text class="${cls}${fit}${extra}" x="${p(k.at)}" ${place}>${esc(label)}</text>`;
    };
    if (k.label) ruler += write(k.label, k.brief ? " full" : "");
    if (k.brief) ruler += write(k.brief, " brief");
  }
  const [a, b] = t.handles;
  let on = "";
  if (t.stretch && b) {
    on += `<div class="tape__off" data-k="off-a" style="left:calc(-1 * var(--edge));right:calc(100% - ${p(a.at)})"></div>`;
    on += `<div class="tape__off" data-k="off-b" style="left:${p(b.at)};right:calc(-1 * var(--edge))"></div>`;
    on += `<div class="tape__grab" data-k="grab" data-grab style="left:${p(a.at)};width:${p(b.at - a.at)}"></div>`;
  }
  t.handles.forEach((h, i) => {
    on +=
      `<input type="range" data-k="in-${h.key}" data-pull="${h.key}" min="${h.min}" max="${h.max}" step="${h.step ?? 1}" value="${h.value}" aria-label="${esc(h.name)}" aria-valuetext="${esc(h.says ?? h.flag)}">` +
      `<div class="tape__end" data-k="end-${h.key}" data-end="${i}" style="left:${p(h.at)}"><span class="tape__flag" style="--at:${h.at.toFixed(4)}">${esc(h.flag)}</span></div>`;
  });
  return (
    `<div class="tape${t.stretch ? " tape--two" : ""}${t.wordy ? " tape--wordy" : ""}${t.pins === undefined ? "" : " tape--pins"}${a ? "" : " tape--bare"}"${t.lift ? ` style="--pins:${t.lift}px"` : ""}>` +
    (t.pins === undefined ? "" : `<div class="tape__pins">${t.pins}</div>`) +
    `<div class="tape__strip"><svg class="tape__ruler" aria-hidden="true" focusable="false">${ruler}</svg></div>` +
    `<div class="tape__track">${on}</div></div>`
  );
}
