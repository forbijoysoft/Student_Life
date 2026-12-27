const base = "https://openrouter.ai/api/v1";
const encode = (bytes) =>
  btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
export async function connect(file) {
  const verifier = encode(crypto.getRandomValues(new Uint8Array(32)));
  const challenge = encode(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)),
    ),
  );
  sessionStorage.setItem("signIn", JSON.stringify({ file, verifier }));
  location.assign(
    "https://openrouter.ai/auth?" +
      new URLSearchParams({
        callback_url: location.origin + "/",
        code_challenge: challenge,
        code_challenge_method: "S256",
      }),
  );
}
export async function callback() {
  const code = new URLSearchParams(location.search).get("code");
  if (!code || !sessionStorage.signIn) return;
  const { file, verifier } = JSON.parse(sessionStorage.signIn);
  sessionStorage.removeItem("signIn");
  history.replaceState(null, "", "/");
  try {
    const r = await fetch(base + "/auth/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        code_verifier: verifier,
        code_challenge_method: "S256",
      }),
    });
    const d = await r.json();
    if (!r.ok || !d.key) throw Error();
    sessionStorage.setItem("onlineKey", d.key);
    localStorage.setItem("tutorMode", "online");
  } catch {
    alert("Could not connect OpenRouter. Please retry.");
  }
  return file;
}
export async function onlineAnswer(prompt, signal, update) {
  const r = await fetch(base + "/chat/completions", {
    method: "POST",
    signal,
    headers: {
      Authorization: "Bearer " + sessionStorage.onlineKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "openrouter/free",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 1100,
      stream: true,
    }),
  });
  if (r.status === 401) {
    sessionStorage.removeItem("onlineKey");
    throw Error("Sign in again.");
  }
  if (!r.ok)
    throw Error(
      r.status === 429
        ? "Free model limit reached. Retry later or select local AI."
        : "No free model available. Retry later or select local AI.",
    );
  let answer = "",
    buffer = "";
  const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const lines = (buffer + value).split("\n");
    buffer = lines.pop();
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (data === "[DONE]") continue;
      const packet = JSON.parse(data);
      if (packet.error) throw Error("Response interrupted. Try again.");
      const delta = packet.choices?.[0]?.delta?.content;
      if (delta) {
        answer += delta;
        update(answer);
      }
    }
  }
  if (!answer.trim()) throw Error("No answer returned. Try again.");
  return answer;
}
