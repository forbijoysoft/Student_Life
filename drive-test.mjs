import assert from "node:assert/strict";
export async function testDrive(browser) {
  let rows,
    version = 0,
    files = [];
  async function device() {
    const page = await browser.newPage();
    page.setDefaultTimeout(7500);
    page.on("dialog", (dialog) => dialog.accept());
    await page.route("https://accounts.google.com/gsi/client", (r) =>
      r.fulfill({
        contentType: "application/javascript",
        body: 'window.google={accounts:{oauth2:{initTokenClient:opts=>({requestAccessToken:()=>opts.callback({access_token:"test"})})}}}',
      }),
    );
    await page.route("https://www.googleapis.com/**", (r) => {
      const req = r.request(),
        url = new URL(req.url()),
        method = req.method();
      const meta = () => ({ id: "library", version: String(version) });
      if (method === "POST") {
        const data = req.postDataBuffer();
        const start =
          data.indexOf(Buffer.from("application/octet-stream\r\n\r\n")) + 28;
        const blob = data.subarray(
          start,
          data.lastIndexOf(Buffer.from("\r\n--")),
        );
        if (data.includes(Buffer.from("student-life-v1.json"))) {
          rows = JSON.parse(blob.toString());
          version++;
          return r.fulfill({ json: meta() });
        }
        files.push(blob);
        return r.fulfill({ json: { id: "file" + files.length } });
      }
      if (method === "PATCH") {
        rows = req.postDataJSON();
        version++;
        return r.fulfill({ json: meta() });
      }
      if (url.pathname.endsWith("/files"))
        return r.fulfill({ json: { files: version ? [meta()] : [] } });
      if (url.pathname.endsWith("/library")) return r.fulfill({ json: rows });
      return r.fulfill({ body: files[0] });
    });
    await page.goto("http://127.0.0.1:4177");
    return page;
  }
  async function connect(p) {
    await p.getByRole("button", { name: "Google Drive", exact: true }).click();
    await p
      .getByLabel("Google client ID")
      .fill("demo.apps.googleusercontent.com");
    await p.getByRole("button", { name: "Connect Google Drive" }).click();
    await p
      .locator("dialog [role=status]")
      .getByText("Saved to Drive")
      .waitFor();
    await p.getByRole("button", { name: "Close", exact: true }).click();
  }
  const a = await device();
  await a.setInputFiles("input[type=file]", {
    name: "drive.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("Cloud attachment"),
  });
  await a.getByText("drive.txt").waitFor();
  await connect(a);
  assert.equal(files[0].toString(), "Cloud attachment");
  await a.locator(".row button[title=Star]").first().click();
  await a.getByText("Changes pending").first().waitFor();
  await a.getByRole("button", { name: "Saved to Drive" }).waitFor();
  assert(rows.some((x) => x.star));
  assert.equal(files.length, 1);
  const b = await device();
  await connect(b);
  await b.getByText("drive.txt").click();
  await b.getByText("Cloud attachment").waitFor();
  version++;
  await a.locator(".row button[title=Star]").first().click();
  await a.getByRole("button", { name: "Drive paused" }).waitFor();
  assert(rows.some((x) => x.star));
  await a.close();
  await b.close();
}
