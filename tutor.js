const terms = (text) =>
  new Set(
    (text.toLowerCase().match(/[\p{L}\d]+/gu) || []).filter(
      (w) =>
        w.length > 1 &&
        !/^(what|this|that|how|why|the|and|are|can|you|about|from|explain|slide|page|does|with|for|please|material|topic|quiz|summarize|concepts|key|me|on|is|of|in)$/.test(
          w,
        ),
    ),
  );

export function excerpts(body, question) {
  const target = question.match(/\b(page|slide)\s*#?\s*(\d+)\b/i);
  const words = terms(question);
  const parts = [];
  for (const section of body.split(/\n(?=(?:Slide|Page) \d+\r?\n)/)) {
    const label = section.match(/^(?:Slide|Page) \d+(?=\r?\n)/)?.[0] || "";
    const text = section.slice(label.length).trim();
    for (let start = 0; start < text.length; start += 760) {
      const s = text.slice(start, start + 840);
      const tokens = terms(s);
      let score =
        target &&
        label.toLowerCase() === target[1].toLowerCase() + " " + target[2]
          ? 1000
          : 0;
      for (const word of words) if (tokens.has(word)) score++;
      parts.push({ s, label, score, i: parts.length });
    }
  }
  let best = parts
    .filter((p) => p.score)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4);
  if (!best.length)
    best = parts.filter(
      (p, i) =>
        parts.length <= 4 ||
        [
          0,
          Math.floor(parts.length / 3),
          Math.floor((2 * parts.length) / 3),
          parts.length - 1,
        ].includes(i),
    );
  let remaining = 2300;
  return best
    .map((p) => {
      const value = (p.label + "\n" + p.s).trim().slice(0, remaining);
      remaining -= value.length;
      return { ...p, value };
    })
    .sort((a, b) => a.i - b.i)
    .map((p) => p.value)
    .join("\n\n");
}

export async function streamAnswer(engine, messages, update, cancelled) {
  const stream = await engine.chat.completions.create({
    messages,
    stream: true,
    extra_body: { enable_thinking: false },
    max_tokens: 384,
    temperature: 0.25,
  });
  let text = "",
    answer = "";
  for await (const packet of stream) {
    if (cancelled()) return "";
    text += packet.choices[0]?.delta?.content || "";
    const visible = text
      .replace(/<think>[\s\S]*?(?:<\/think>|$)/g, "")
      .replace(/<\/think>/g, "")
      .replace(/<\/?t?h?i?n?k?$/, "")
      .trim();
    if (visible !== answer) {
      answer = visible;
      update(answer);
    }
  }
  return answer;
}
