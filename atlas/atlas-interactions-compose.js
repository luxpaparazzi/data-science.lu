// Build-time composition of supplied interaction fragments into catalogue section bodies.
// The catalogue stays authoritative: fragment content already represented by the topic is
// omitted, and only the missing explanations, diagrams, examples and controls are inserted
// as "islands" where the placement span sits (or next to their represented neighbours).

const VOID = new Set(["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
const RAW = new Set(["script", "style", "textarea", "title"]);
const CONTAINERS = new Set([
  "#root", "div", "section", "article", "header", "footer", "details", "fieldset",
  "ul", "ol", "dl", "form", "main", "aside", "nav",
]);
const FORM_CONTROLS = new Set(["input", "select", "textarea", "output"]);
const MEDIA = new Set(["img", "picture", "svg", "table", "canvas"]);
const SCOPED_ATTRIBUTES = new Set(["id", "for", "aria-controls", "aria-labelledby", "aria-describedby"]);
const NAMED = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", mdash: "—",
  ndash: "–", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", middot: "·", times: "×",
  minus: "−", deg: "°", euro: "€", copy: "©", rarr: "→", larr: "←", thinsp: " ",
};

export function decodeEntities(value) {
  return String(value).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity) => {
    if (entity[0] === "#") {
      const code = /^#x/i.test(entity) ? parseInt(entity.slice(2), 16) : Number(entity.slice(1));
      return Number.isFinite(code) ? String.fromCodePoint(code) : match;
    }
    return NAMED[entity.toLowerCase()] ?? match;
  });
}

export function normalizeText(value) {
  return decodeEntities(value).replace(/\s+/g, " ").trim();
}

function escapeText(value) {
  return String(value).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeAttribute(value) {
  return escapeText(value).replace(/"/g, "&quot;");
}

function parseAttributes(source) {
  const attributes = [];
  const pattern = /([^\s"'>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  for (const match of source.matchAll(pattern)) {
    attributes.push([match[1].toLowerCase(), match[2] ?? match[3] ?? match[4] ?? ""]);
  }
  return attributes;
}

// Lenient HTML tree with source offsets. Unknown end tags are ignored and unclosed
// elements end where an ancestor closes.
export function parseHtml(source) {
  const root = { tag: "#root", attrs: [], children: [], start: 0, openEnd: 0, end: source.length, parent: null };
  const tagPattern = /<\/?([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s"'>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*\/?>/y;
  const lower = source.toLowerCase();
  let current = root;
  let index = 0;
  const text = (start, end) => current.children.push({ tag: "#text", text: source.slice(start, end), start, end, parent: current });
  while (index < source.length) {
    const open = source.indexOf("<", index);
    if (open < 0) {
      text(index, source.length);
      break;
    }
    if (open > index) text(index, open);
    if (source.startsWith("<!--", open)) {
      const close = source.indexOf("-->", open + 4);
      index = close < 0 ? source.length : close + 3;
      continue;
    }
    tagPattern.lastIndex = open;
    const match = tagPattern.exec(source);
    if (!match) {
      text(open, open + 1);
      index = open + 1;
      continue;
    }
    const name = match[1].toLowerCase();
    const end = open + match[0].length;
    if (match[0][1] === "/") {
      let node = current;
      while (node !== root && node.tag !== name) node = node.parent;
      if (node !== root) {
        for (let child = current; child !== node; child = child.parent) child.end = child.closeStart = open;
        node.closeStart = open;
        node.end = end;
        current = node.parent;
      }
      index = end;
      continue;
    }
    const element = { tag: name, attrs: parseAttributes(match[2]), children: [], start: open, openEnd: end, parent: current };
    current.children.push(element);
    if (VOID.has(name) || match[0].endsWith("/>")) {
      element.end = element.closeStart = end;
      index = end;
      continue;
    }
    if (RAW.has(name)) {
      const close = lower.indexOf(`</${name}`, end);
      const closeStart = close < 0 ? source.length : close;
      const closeEnd = close < 0 ? source.length : source.indexOf(">", close) + 1;
      element.children.push({ tag: "#text", text: source.slice(end, closeStart), start: end, end: closeStart, parent: element });
      element.closeStart = closeStart;
      element.end = closeEnd;
      index = closeEnd;
      continue;
    }
    current = element;
    index = end;
  }
  for (let node = current; node !== root; node = node.parent) node.end = node.closeStart = source.length;
  return root;
}

const attribute = (node, name) => node.attrs?.find(([key]) => key === name)?.[1];
const classes = (node) => (attribute(node, "class") || "").split(/\s+/).filter(Boolean);
const elements = (node) => node.children.filter((child) => child.tag !== "#text");

function* walk(node) {
  yield node;
  for (const child of node.children || []) if (child.tag !== "#text") yield* walk(child);
}

const BLOCK = new Set([
  "p", "div", "li", "br", "tr", "td", "th", "section", "article", "details", "summary", "figure",
  "figcaption", "ul", "ol", "table", "thead", "tbody", "h1", "h2", "h3", "h4", "h5", "h6", "pre",
  "label", "option", "dt", "dd", "fieldset", "legend", "header", "footer", "textarea", "select", "button",
]);
// Review-document renderings of catalogue-owned headings and explanations.
const SUPERSEDED = ["subject", "topic-explanation"];

function rawText(node) {
  if (node.tag === "#text") return node.text;
  const inner = node.children.map(rawText).join("");
  return BLOCK.has(node.tag) ? ` ${inner} ` : inner;
}

function isContainer(node) {
  return CONTAINERS.has(node.tag) &&
    !node.children.some((child) => child.tag === "#text" && child.text.trim());
}

function leafSignature(node) {
  const alts = [...walk(node)].filter((item) => item.tag === "img").map((item) => normalizeText(attribute(item, "alt") || ""));
  return `${node.tag}|${normalizeText(rawText(node))}|${alts.join("|")}`;
}

// Every visible string of a topic, tags removed, plus image alternative texts.
export function topicText(topic) {
  const parts = [];
  const visit = (value) => {
    if (typeof value === "string") {
      for (const match of value.matchAll(/\balt=(["'])(.*?)\1/gi)) parts.push(normalizeText(match[2]));
      const blocks = value.replace(/<\/?(?:p|div|li|br|tr|td|th|section|details|summary|figure|figcaption|ul|ol|table|h\d|pre|dt|dd)\b[^>]*>/gi, "\n");
      for (const block of blocks.split("\n")) {
        const text = normalizeText(block.replace(/<[^>]*>/g, ""));
        if (text) parts.push(text);
      }
    } else if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === "object") {
      // Schema 57 connected revisions count only through the passages the renderer shows.
      for (const [key, nested] of Object.entries(value)) {
        if (key === "connected") visit([nested?.strip, nested?.paragraphs, nested?.bridge]);
        else visit(nested);
      }
    }
  };
  visit(topic);
  return parts.join("\n");
}

function lowestCommonAncestor(nodes) {
  if (!nodes.length) return null;
  const chain = (node) => {
    const items = [];
    for (let item = node; item; item = item.parent) items.unshift(item);
    return items;
  };
  let common = chain(nodes[0]);
  for (const node of nodes.slice(1)) {
    const other = chain(node);
    let index = 0;
    while (index < common.length && common[index] === other[index]) index++;
    common = common.slice(0, index);
  }
  return common.at(-1) || null;
}

function isSubstantial(node) {
  if (normalizeText(rawText(node)).length >= 40) return true;
  return [...walk(node)].some((item) =>
    FORM_CONTROLS.has(item.tag) || MEDIA.has(item.tag) || attribute(item, "id") !== undefined
  );
}

function rebase(path, fragmentPath) {
  const raw = decodeEntities(path);
  if (/^(?:#|\/|[a-z][a-z0-9+.-]*:)/i.test(raw)) return path;
  return new URL(raw, `https://atlas.invalid/assets/data_atlas/${fragmentPath}`).pathname;
}

// Analyse one placement: which fragment nodes become islands, and where.
function analysePlacement(placement, fragment, body, text, topicName, examples = []) {
  const tree = parseHtml(fragment);
  const bodyTree = parseHtml(body);
  const span = [...walk(bodyTree)].find((node) => attribute(node, "data-atlas-interaction") === placement.id);
  if (!span) return { error: `span missing in ${placement.topic} section ${placement.section}` };
  // A catalogue example with interaction_id is rendered by the host; its review rendering in the
  // fragment is skipped and only the interactive result and reading note attach to that example.
  const superseded = new Set();
  const exampleParts = [];
  const outermost = elements(tree)[0];
  for (const example of examples) {
    const ids = new Set([example.id, example.example_anchor, `code-${example.id}`].filter(Boolean));
    const linked = [...walk(tree)].find((node) => node !== outermost && node.tag !== "#root" && ids.has(attribute(node, "id")));
    if (!linked) continue;
    let outer = linked;
    while (outer.parent && outer.parent !== outermost && outer.parent !== tree) outer = outer.parent;
    superseded.add(outer);
    const nodes = [...walk(linked)].filter((node) => classes(node).includes("watch"));
    const result = [...walk(linked)].find((node) => classes(node).includes("result"));
    if (result) nodes.push(...elements(result));
    exampleParts.push({ example, nodes });
  }
  const index = new Map();
  for (const node of walk(bodyTree)) {
    if (node.tag === "#root" || isContainer(node)) continue;
    const key = leafSignature(node);
    if (!index.has(key)) index.set(key, []);
    index.get(key).push(node);
  }
  const used = new Set();
  const counterpart = new Map();
  const represented = new Set();
  const dropped = [];
  const isSubject = (node) => superseded.has(node) || classes(node).some((name) => SUPERSEDED.includes(name));
  const classify = (node) => {
    if (isSubject(node)) {
      represented.add(node);
      return true;
    }
    if (isContainer(node)) {
      let any = false;
      for (const child of elements(node)) any = classify(child) || any;
      const leaves = elements(node).map((child) => counterpart.get(child)).filter(Boolean);
      if (leaves.length) {
        const common = lowestCommonAncestor(leaves);
        counterpart.set(node, leaves.length === 1 ? leaves[0] : common);
      }
      return any;
    }
    const signature = leafSignature(node);
    const candidates = index.get(signature) || [];
    const match = candidates.find((item) => !used.has(item)) || candidates[0];
    if (match) {
      used.add(match);
      counterpart.set(node, match);
      represented.add(node);
      return true;
    }
    const value = normalizeText(rawText(node));
    const alts = [...walk(node)].filter((item) => item.tag === "img").map((item) => normalizeText(attribute(item, "alt") || ""));
    const known = (item) => item === topicName || text.includes(item);
    const wholeLine = (item) => `\n${text}\n`.includes(`\n${item}\n`);
    if ((value.length >= 40 && text.includes(value)) || (!value && alts.length && alts.every(known)) ||
      (/^h[1-6]$/.test(node.tag) && value && wholeLine(value)) ||
      (node.tag === "pre" && value.length >= 20 && text.includes(value))) {
      represented.add(node);
      return true;
    }
    return false;
  };
  classify(tree);
  const climb = (node, container, edge) => {
    let item = node;
    const stop = container && [...(function* () { for (let x = node; x; x = x.parent) yield x; })()].includes(container)
      ? container : bodyTree;
    if (item === stop || (stop !== bodyTree && !CONTAINERS.has(stop.tag))) {
      // Only open containers can receive children; a leaf counterpart (for example a <pre>)
      // means the island belongs beside it.
      if (stop !== bodyTree && !CONTAINERS.has(stop.tag)) return edge === "end" ? stop.end : stop.start;
      if (edge === "end") return item.closeStart ?? item.end;
      const summary = item.tag === "details" && elements(item).find((child) => child.tag === "summary");
      return summary ? summary.end : item.openEnd;
    }
    while (item.parent && item.parent !== stop) item = item.parent;
    return edge === "end" ? item.end : item.start;
  };
  const position = (node) => {
    const parent = node.parent;
    const siblings = elements(parent);
    const at = siblings.indexOf(node);
    for (let i = at - 1; i >= 0; i--) {
      const anchor = counterpart.get(siblings[i]);
      if (anchor) return climb(anchor, counterpart.get(parent), "end");
    }
    for (let i = at + 1; i < siblings.length; i++) {
      const anchor = counterpart.get(siblings[i]);
      if (anchor) return climb(anchor, counterpart.get(parent), "start");
    }
    if (parent === tree) return span.start;
    return position(parent);
  };
  const islands = [];
  const collect = (node) => {
    for (const child of elements(node)) {
      if (isSubject(child)) continue;
      if (represented.has(child) && !isContainer(child)) continue;
      if (isContainer(child) && hasRepresented(child)) {
        collect(child);
        continue;
      }
      // A fold label is meaningless once its fold is split across represented content.
      if (child.tag !== "summary" && isSubstantial(child)) islands.push({ node: child, at: position(child) });
      else if (normalizeText(rawText(child))) dropped.push(normalizeText(rawText(child)));
    }
  };
  const hasRepresented = (node) => [...walk(node)].some((item) => item !== node && represented.has(item)) || represented.has(node);
  collect(tree);
  return { tree, span, islands, dropped, exampleParts };
}

function serializeIsland(island, placement, fragment, resolveLink, unresolved) {
  const { node } = island;
  const source = fragment.slice(node.start, node.end);
  let first = true;
  return source.replace(/<([a-zA-Z][a-zA-Z0-9-]*)(\s[^<>]*?)?(\/?)>/g, (tag, name, attributes = "", selfClosing) => {
    let rewritten = attributes.replace(/(\s)([a-zA-Z-]+)=(["'])(.*?)\3/g, (match, space, key, quote, value) => {
      const lower = key.toLowerCase();
      if (SCOPED_ATTRIBUTES.has(lower)) {
        const scoped = value.split(/\s+/).filter(Boolean).map((id) => `${placement.id}-${id}`).join(" ");
        return lower === "id"
          ? `${space}id=${quote}${scoped}${quote}${space}data-local-id=${quote}${value}${quote}`
          : `${space}${key}=${quote}${scoped}${quote}`;
      }
      if (lower === "href" && value.startsWith("#") && value.length > 1) {
        const target = resolveLink(placement, value.slice(1));
        if (!target) unresolved.push(`${placement.id}: #${value.slice(1)}`);
        return `${space}href=${quote}${target || value}${quote}`;
      }
      if (["href", "src", "poster"].includes(lower)) return `${space}${key}=${quote}${rebase(value, placement.fragment)}${quote}`;
      if (lower === "srcset") {
        const list = value.split(",").map((item) => item.trim().replace(/^\S+/, (path) => rebase(path, placement.fragment)));
        return `${space}${key}=${quote}${list.join(", ")}${quote}`;
      }
      return match;
    });
    if (first) {
      first = false;
      rewritten += ` data-atlas-interaction-part="${placement.id}" data-interaction-unit="${placement.unit}"` +
        ` data-interaction-action="${placement.action}"`;
    }
    return `<${name}${rewritten}${selfClosing}>`;
  });
}

// Returns a composed catalogue copy and a report. Unresolved placements or spans throw in the build.
export function composeInteractions(catalog, fragments) {
  const placements = catalog.interaction_placements || [];
  const units = catalog.interaction_units || {};
  const topics = new Map();
  const collectTopics = (value) => {
    if (Array.isArray(value)) value.forEach(collectTopics);
    else if (value && typeof value === "object") {
      if (typeof value.id === "string" && Array.isArray(value.implementation_sections)) topics.set(value.id, value);
      // Skip schema 57 connected revisions and the connected_chapters preview index: same ids, not topics.
      for (const [key, nested] of Object.entries(value)) {
        if (key !== "connected" && key !== "connected_chapters") collectTopics(nested);
      }
    }
  };
  const composed = structuredClone(catalog);
  collectTopics(composed);
  const report = { placements: [], errors: [], unresolvedLinks: [], editorial: [], sharedLinks: [] };
  const seen = new Set();
  const analyses = new Map();
  for (const placement of placements) {
    if (seen.has(placement.id)) report.errors.push(`duplicate placement ${placement.id}`);
    seen.add(placement.id);
    if (!Object.hasOwn(units, placement.unit)) report.errors.push(`${placement.id}: unknown unit ${placement.unit}`);
    const topic = topics.get(placement.topic);
    const section = topic?.implementation_sections?.[placement.section];
    const fragment = fragments[placement.fragment];
    if (!section) {
      report.errors.push(`${placement.id}: missing ${placement.topic} section ${placement.section}`);
      continue;
    }
    if (typeof fragment !== "string") {
      report.errors.push(`${placement.id}: missing fragment ${placement.fragment}`);
      continue;
    }
    const name = normalizeText(topic.name || topic.heading?.title || "");
    const linkedExamples = (topic.examples || []).filter((example) => example.interaction_id === placement.id);
    const analysis = analysePlacement(placement, fragment, section.body || "", topicText(topic), name, linkedExamples);
    if (analysis.error) {
      report.errors.push(`${placement.id}: ${analysis.error}`);
      continue;
    }
    analyses.set(placement.id, { placement, topic, section, fragment, analysis });
  }
  // Global id inventory for cross-fragment links.
  const emitted = new Map();
  const rootIds = new Map();
  const anchors = new Map();
  for (const { placement, topic, section, analysis } of analyses.values()) {
    const islandNodes = new Set([...analysis.islands, ...analysis.exampleParts.flatMap(({ nodes }) => nodes.map((node) => ({ node })))]
      .flatMap(({ node }) => [...walk(node)]));
    for (const node of walk(analysis.tree)) {
      const id = attribute(node, "id");
      if (!id) continue;
      if (islandNodes.has(node)) emitted.set(`${placement.id}#${id}`, placement);
      if (!rootIds.has(id)) rootIds.set(id, { placement, topic, section });
    }
    if (placement.anchor) anchors.set(placement.anchor, { placement, topic, section });
  }
  const resolveLink = (placement, id) => {
    const local = analyses.get(placement.id);
    const page = (topicId, fragmentId) => topicId === placement.topic ? `#${fragmentId}` : `/data-atlas/${topicId}/#${fragmentId}`;
    if (emitted.has(`${placement.id}#${id}`)) return `#${placement.id}-${id}`;
    if ([...walk(local.analysis.tree)].some((node) => attribute(node, "id") === id)) return page(placement.topic, local.section.anchor);
    const owner = anchors.get(id) || rootIds.get(id);
    if (!owner) return null;
    return emitted.has(`${owner.placement.id}#${id}`)
      ? page(owner.topic.id, `${owner.placement.id}-${id}`)
      : page(owner.topic.id, owner.section.anchor);
  };
  // A control placement whose fragment is fully represented by the catalogue text shares the unit's
  // interactive instance for the same action; link to it instead of leaving the promise unfulfilled.
  const linkToSharedInteraction = (placement) => {
    const own = analyses.get(placement.id).analysis;
    if (["reading", "python"].includes(placement.action) || own.islands.length || own.exampleParts.length) return "";
    const target = [...analyses.values()].find(({ placement: other, analysis }) =>
      other.unit === placement.unit && other.action === placement.action && other.id !== placement.id &&
      (analysis.islands.length || analysis.exampleParts.length));
    if (!target) {
      report.errors.push(`${placement.id}: no interactive markup and no shared ${placement.unit} ${placement.action} instance`);
      return "";
    }
    const other = target.placement;
    const fragmentId = other.anchor && emitted.has(`${other.id}#${other.anchor}`) ? `${other.id}-${other.anchor}` : target.section.anchor;
    const href = other.topic === placement.topic ? `#${fragmentId}` : `/data-atlas/${other.topic}/#${fragmentId}`;
    const label = placement.host_label || placement.label?.replace(/\s*\([^)]*\)\s*$/, "") || other.host_label;
    report.sharedLinks.push(`${placement.id} → ${other.id}`);
    return `<p class="atlas-interaction-link" data-atlas-interaction-part="${placement.id}" data-interaction-unit="${placement.unit}"` +
      ` data-interaction-action="${placement.action}"><a href="${escapeAttribute(href)}">${escapeText(label)} →</a></p>`;
  };
  const edits = new Map();
  for (const { placement, section, fragment, analysis } of analyses.values()) {
    if (!edits.has(section)) edits.set(section, []);
    const list = edits.get(section);
    let seq = list.length;
    for (const island of analysis.islands) {
      list.push({ at: island.at, end: island.at, seq: seq++, text: serializeIsland(island, placement, fragment, resolveLink, report.unresolvedLinks) });
    }
    list.push({ at: analysis.span.start, end: analysis.span.end, seq: seq++, text: linkToSharedInteraction(placement) });
    for (const { example, nodes } of analysis.exampleParts) {
      // Host-only field read by the example renderer; never part of the supplied catalogue.
      example.interaction_markup = nodes
        .map((node) => serializeIsland({ node }, placement, fragment, resolveLink, report.unresolvedLinks))
        .join("\n");
    }
    report.placements.push({
      id: placement.id,
      unit: placement.unit,
      action: placement.action,
      topic: placement.topic,
      islands: analysis.islands.length,
      exampleParts: analysis.exampleParts.map(({ example, nodes }) => `${example.id}: ${nodes.length}`),
      islandPreview: analysis.islands.map(({ node }) =>
        `${node.tag}.${classes(node).join(".")} ${normalizeText(rawText(node)).slice(0, 90)}`),
      integratedFromCatalogue: analysis.islands.length === 0 && analysis.exampleParts.length === 0,
      dropped: analysis.dropped,
    });
  }
  for (const [section, list] of edits) {
    const body = section.body;
    list.sort((a, b) => a.at - b.at || a.seq - b.seq);
    let result = "";
    let cursor = 0;
    for (const edit of list) {
      result += body.slice(cursor, Math.max(cursor, edit.at)) + edit.text;
      cursor = Math.max(cursor, edit.end);
    }
    result += body.slice(cursor);
    // A null value serialised as "None" precedes one supplied span; it is not reader text.
    if (/^None(?=<span data-atlas-interaction=)/.test(body)) {
      result = result.replace(/^None/, "");
      report.editorial.push(`Literal "None" removed before ${body.match(/data-atlas-interaction="([^"]+)"/)[1]}`);
    }
    section.body = result;
  }
  for (const topic of topics.values()) {
    for (const [sectionIndex, section] of (topic.implementation_sections || []).entries()) {
      if (/data-atlas-interaction=/.test(section.body || "")) report.errors.push(`${topic.id} section ${sectionIndex}: unresolved interaction span`);
    }
    for (const example of topic.examples || []) {
      if (example.interaction_id && !analyses.has(example.interaction_id)) {
        report.errors.push(`${topic.id}: example ${example.id} references unknown interaction ${example.interaction_id}`);
      }
    }
  }
  return { catalog: composed, report };
}

// Reads every fragment listed by the placements; `read` returns the file text for a catalogue path.
export async function loadInteractionFragments(catalog, read) {
  const paths = [...new Set((catalog.interaction_placements || []).map((placement) => placement.fragment))];
  return Object.fromEntries(await Promise.all(paths.map(async (path) => [path, await read(path)])));
}
