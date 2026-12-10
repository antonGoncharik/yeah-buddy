export type AssistantInline = {
  strong: boolean;
  text: string;
};

export type AssistantBlock =
  | { kind: "p"; inlines: AssistantInline[] }
  | { kind: "ul"; items: AssistantInline[][] }
  | { kind: "ol"; items: AssistantInline[][] };

/** Lists and **emphasis** only. Everything else stays plain text. */
export function parseAssistantMessage(source: string): AssistantBlock[] {
  const lines = source.replaceAll("\r\n", "\n").split("\n");
  const blocks: AssistantBlock[] = [];
  let paragraph: string[] = [];
  let list: { kind: "ul" | "ol"; items: string[] } | null = null;

  const flushParagraph = () => {
    const text = paragraph.join(" ").trim();
    paragraph = [];
    if (text.length > 0) {
      blocks.push({ kind: "p", inlines: parseInlines(text) });
    }
  };
  const flushList = () => {
    if (!list) {
      return;
    }
    blocks.push({
      kind: list.kind,
      items: list.items.map((item) => parseInlines(item)),
    });
    list = null;
  };

  for (const raw of lines) {
    const line = raw.trim();
    const bullet = /^[-*]\s+(.+)$/u.exec(line);
    const numbered = /^\d+[.)]\s+(.+)$/u.exec(line);
    if (bullet) {
      flushParagraph();
      if (list?.kind !== "ul") {
        flushList();
        list = { kind: "ul", items: [] };
      }
      list.items.push(bullet[1] ?? "");
      continue;
    }
    if (numbered) {
      flushParagraph();
      if (list?.kind !== "ol") {
        flushList();
        list = { kind: "ol", items: [] };
      }
      list.items.push(numbered[1] ?? "");
      continue;
    }
    if (line.length === 0) {
      flushParagraph();
      flushList();
      continue;
    }
    flushList();
    paragraph.push(line);
  }
  flushParagraph();
  flushList();
  return blocks;
}

function parseInlines(text: string): AssistantInline[] {
  const parts: AssistantInline[] = [];
  const pattern = /\*\*([^*]+)\*\*/gu;
  let last = 0;
  for (const match of text.matchAll(pattern)) {
    const index = match.index ?? 0;
    if (index > last) {
      parts.push({ strong: false, text: text.slice(last, index) });
    }
    const strong = match[1] ?? "";
    if (strong.length > 0) {
      parts.push({ strong: true, text: strong });
    }
    last = index + match[0].length;
  }
  if (last < text.length) {
    parts.push({ strong: false, text: text.slice(last) });
  }
  return parts;
}
