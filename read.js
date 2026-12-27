import JSZip from "jszip";
import * as CFB from "cfb";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
GlobalWorkerOptions.workerSrc = worker;
export async function read(f, t) {
  if (t === "MD" || t === "TXT") return f.text();
  if (t === "PDF") {
    const task = getDocument({ data: await f.arrayBuffer() });
    let doc = await task.promise,
      parts = [];
    try {
      for (let i = 1; i <= doc.numPages; i++) {
        let p = await doc.getPage(i);
        parts.push(
          "Page " +
            i +
            "\n" +
            (await p.getTextContent()).items.map((x) => x.str).join(" "),
        );
      }
    } finally {
      await task.destroy();
    }
    return parts.join("\n\n");
  }
  if (t === "PPTX") {
    let z = await JSZip.loadAsync(f);
    return (
      await Promise.all(
        z
          .file(/^ppt\/slides\/slide\d+\.xml$/)
          .sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }))
          .map(async (s, i) => {
            let xml = new DOMParser().parseFromString(
              await s.async("string"),
              "application/xml",
            );
            return (
              "Slide " +
              (i + 1) +
              "\n" +
              Array.from(
                xml.getElementsByTagNameNS("*", "p"),
                (p) => p.textContent,
              ).join("\n")
            );
          }),
      )
    ).join("\n\n");
  }
  if (t === "PPT") {
    let stream = CFB.find(
      CFB.read(new Uint8Array(await f.arrayBuffer()), { type: "array" }),
      "PowerPoint Document",
    );
    if (!stream) throw Error("Convert this presentation to PDF first.");
    let a = new Uint8Array(stream.content),
      v = new DataView(a.buffer),
      out = [];
    function scan(start, end, depth) {
      if (depth > 32) return;
      while (start + 8 <= end) {
        let type = v.getUint16(start + 2, true),
          next = start + 8 + v.getUint32(start + 4, true);
        if (next > end) break;
        if ((a[start] & 15) === 15) scan(start + 8, next, depth + 1);
        else if (type === 4000 || type === 4008)
          out.push(
            new TextDecoder(type === 4000 ? "utf-16le" : "windows-1252").decode(
              a.subarray(start + 8, next),
            ),
          );
        start = next;
      }
    }
    scan(0, a.length, 0);
    return out.join("\n");
  }
  throw Error("Choose PDF, PPT, PPTX, TXT or MD.");
}
