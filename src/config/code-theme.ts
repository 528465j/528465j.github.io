// Code in the site's own colours: ink for code, bold for keywords, quiet grey for comments.
// Shiki themes only take hex, so a stand-in colour is swapped for the page's variable afterwards.
const COMMENT = "#010203";

/** Names in the rule files that the highlighter takes for keywords. */
const NAMES = new Set(["sessions", "page", "site", "credits", "day"]);

export const codeTheme = {
  name: "tape",
  type: "light" as const,
  colors: { "editor.background": "#00000000", "editor.foreground": "#141412" },
  settings: [
    { settings: { foreground: "#141412" } },
    { scope: ["comment", "punctuation.definition.comment", "string.quoted.docstring"], settings: { foreground: COMMENT } },
    { scope: ["keyword", "storage", "support.function", "keyword.other", "entity.name.function"], settings: { fontStyle: "bold" } },
    { scope: ["keyword.operator", "keyword.operator.star"], settings: { fontStyle: "" } },
  ],
};

export const siteColours = {
  name: "site-colours",
  pre(node: any) {
    node.properties.style = "";
  },
  span(node: any) {
    let style = String(node.properties.style ?? "").replace(/color:#010203/i, "color:var(--quiet)").replace(/color:#141412;?/i, "");
    if (NAMES.has(String(node.children?.[0]?.value ?? "").trim().toLowerCase())) style = style.replace(/font-weight:bold;?/i, "");
    node.properties.style = style;
    if (!style) delete node.properties.style;
  },
};
