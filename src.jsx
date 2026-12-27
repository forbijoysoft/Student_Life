import "@fontsource-variable/inter";
import Reader from "./reader";
import Drive from "./Drive";
document.addEventListener("keydown", (e) => {
  if (e.key === "/" && !["INPUT", "TEXTAREA"].includes(e.target.tagName)) {
    e.preventDefault();
    document.querySelector("header input")?.focus();
  }
});
import { callback } from "./online";
Promise.all([get("library"), callback()]).then(([initial, resume]) =>
  createRoot(document.querySelector("#root")).render(
    <App initial={initial || demo} resume={resume} />,
  ),
);
import React, { useState as state, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { get, set } from "idb-keyval";
import {
  GraduationCap,
  Library,
  Clock3,
  Star,
  Trash2,
  Settings,
  Search,
  Upload,
  FolderPlus,
  Plus,
  Menu,
  Ellipsis,
  ChevronRight,
  ArrowLeft,
  FileText,
  Presentation,
  NotebookPen,
  Sparkles,
  Send,
  Download,
  X,
  CodeXml,
  Dna,
  Brain,
  ChartNoAxesCombined,
  BookOpen,
  LayoutGrid,
  List,
  HardDrive,
} from "lucide-react";
import "./style.css";
const colors = ["#6388ed", "#49ac87", "#9971df", "#ed9750", "#dc688c"],
  icons = [CodeXml, Dna, Brain, ChartNoAxesCombined, BookOpen];
const uid = () => crypto.randomUUID(),
  now = Date.now();
const demo = ["Computer Science", "Biology", "Psychology", "Economics"].map(
  (name, i) => ({ id: String(i), name, color: i, type: "Folder" }),
);
[
  "Chapter 1 – Data Structures",
  "Cell Structure and Function",
  "Introduction to Cognitive Psychology",
  "Supply and Demand",
].forEach((name, i) =>
  demo.push({
    id: "n" + i,
    parent: String(i),
    name,
    time: now - (i + 1) * 3600000,
    type: "Note",
    body: [
      `Data structures organize information so programs can access and modify it efficiently.

Arrays store elements in order. Reading an element by index takes constant time. Inserting at the front typically requires shifting every existing element.

Linked lists store values in nodes connected by references. Inserting after a known node takes constant time, but finding that node may require walking through the list.

Practice: Which structure would you choose for a music player that frequently jumps to a track by number?`,
      `The cell membrane regulates transport. The nucleus houses most DNA in eukaryotes. Ribosomes build proteins from mRNA instructions. Mitochondria convert energy from nutrients into ATP.

Plant cells also contain a cellulose wall. In green tissues, chloroplasts capture light energy for photosynthesis.`,
      `Working memory temporarily holds and manipulates information. Long-term memory stores experiences and knowledge over extended periods.

Retrieval practice strengthens later recall. Close your notes and try explaining a concept, then check what you missed.`,
      `A demand curve describes how much buyers want at each price. A supply curve describes how much sellers offer. Their intersection is the equilibrium.

Holding supply constant, an increase in demand generally raises equilibrium price and quantity.`,
    ][i],
  }),
);

function save(blob, name) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
const nav = ["My library", "Recent", "Starred", "Trash"];
function App({ initial, resume }) {
  const [data, update] = state(initial),
    [page, P] = state(initial.some((x) => x.id === resume) ? resume : nav[0]),
    [q, Q] = state(""),
    [modal, M] = state(null),
    [side, S] = state(false),
    [grid, G] = state(true),
    [color, C] = state(0),
    [busy, B] = state(false);
  const input = useRef(),
    current = useRef(data);
  function commit(d) {
    current.current = d;
    update(d);
    set("library", d).catch(() =>
      alert("Save failed. Export a backup before leaving."),
    );
  }
  function patch(id, p) {
    commit(current.current.map((x) => (x.id === id ? { ...x, ...p } : x)));
  }
  const find = (id) => data.find((x) => x.id === id),
    item = find(page),
    file = item && item.type !== "Folder";
  function path(x) {
    let a = [];
    while (x) {
      a.unshift(x);
      x = find(x.parent);
    }
    return a;
  }
  const live = data.filter((x) => !path(x).some((y) => y.deleted)),
    subjects = live.filter((x) => !x.parent && x.type === "Folder");
  function go(p) {
    P(p);
    Q("");
    M(null);
    S(false);
    if (find(p)?.type !== "Folder" && find(p)) patch(p, { time: Date.now() });
  }
  const root = page === nav[0],
    home = root || item,
    search = q.trim().toLowerCase();
  const shown = search
    ? live.filter((x) => x.name.toLowerCase().includes(search))
    : page === "Trash"
      ? data.filter((x) => x.deleted)
      : page === "Starred"
        ? live.filter((x) => x.star)
        : live;
  const folders = shown.filter(
      (x) =>
        x.type === "Folder" &&
        (search || !home || x.parent === item?.id) &&
        (search || page !== "Recent"),
    ),
    files = shown
      .filter(
        (x) => x.type !== "Folder" && (search || !item || x.parent === page),
      )
      .sort((a, b) => b.time - a.time);
  function create(type) {
    C(subjects.length % 5);
    M({ type });
  }
  async function upload(e) {
    let list = [...e.target.files];
    e.target.value = "";
    B(true);
    try {
      const { read } = await import("./read.js");
      let added = [];
      for (const f of list) {
        let type = f.name.split(".").pop().toUpperCase();
        let body = await read(f, type).catch((error) => {
          if (["PDF", "PPT", "PPTX"].includes(type)) return "";
          throw error;
        });
        added.push({
          name: f.name,
          id: uid(),
          parent: item?.id,
          time: Date.now(),
          type,
          body,
          blob: f,
        });
      }
      commit([...current.current, ...added]);
      go(item?.id || nav[0]);
    } catch (err) {
      alert("Upload failed. " + err.message);
    } finally {
      B(false);
    }
  }
  const actions = (
    <>
      <button
        className="primary"
        disabled={busy}
        onClick={() => input.current.click()}
      >
        <Upload />
        {busy ? "Reading…" : "Upload files"}
      </button>
      <button onClick={() => create("Folder")}>
        <FolderPlus />
        New folder
      </button>
      <button className="plain" onClick={() => create("Note")}>
        <NotebookPen />
        New note
      </button>
    </>
  );
  const more = (x) => (
    <span
      role="button"
      aria-label={"Options for " + x.name}
      onClick={(e) => {
        e.stopPropagation();
        M({ type: "Options", x });
      }}
    >
      <Ellipsis />
    </span>
  );
  const obj = modal?.x,
    t = modal?.type;
  return (
    <div
      className={(side ? "open " : "") + (file && !search ? "studying" : "")}
    >
      <aside>
        <strong>
          <GraduationCap />
          Student Life
        </strong>
        {nav.map((n, i) => {
          let I = [Library, Clock3, Star, Trash2][i];
          return (
            <button
              key={n}
              className={page === n ? "active" : ""}
              onClick={() => go(n)}
            >
              <I />
              {n}
            </button>
          );
        })}
        <hr />
        <small>
          SUBJECTS
          <button
            title="Add subject"
            onClick={() => {
              go(nav[0]);
              create("Folder");
            }}
          >
            <Plus />
          </button>
        </small>
        {subjects.map((x) => (
          <button
            key={x.id}
            className={path(item)[0] === x ? "active" : ""}
            onClick={() => go(x.id)}
          >
            <i style={{ background: colors[x.color] }} />
            {x.name}
          </button>
        ))}
        <footer>
          <Drive
            data={data}
            current={current}
            replace={(items) => {
              commit(items);
              P(nav[0]);
              Q("");
            }}
          />
          <button onClick={() => M({ type: "Settings" })}>
            <Settings />
            Settings
          </button>
          <hr />
          <div>
            <b>SL</b>
            <div>
              Student
              <br />
              <em>Personal workspace</em>
            </div>
          </div>
        </footer>
      </aside>
      {side && <div className="shade" onClick={() => S(false)} />}
      <main>
        <input
          hidden
          type="file"
          multiple
          ref={input}
          accept=".pdf,.ppt,.pptx,.txt,.md"
          onChange={upload}
        />
        <header>
          <button className="mobile" onClick={() => S(true)}>
            <Menu />
          </button>
          <label>
            <Search />
            <input
              placeholder="Search files and folders..."
              value={q}
              onChange={(e) => Q(e.target.value)}
            />
            {q ? (
              <button onClick={() => Q("")}>
                <X />
              </button>
            ) : (
              <kbd>/</kbd>
            )}
          </label>
          <button className="ai" onClick={() => M({ type: "Study with AI" })}>
            <Sparkles />
            Study with AI
          </button>
        </header>
        <article>
          {file && !search ? (
            <Reader
              library={() => go(nav[0])}
              explore={() => S(true)}
              folder={find(item.parent)?.name}
              save={save}
              key={page}
              x={item}
              patch={patch}
              back={() => go(item.parent || nav[0])}
              settings={() => M({ type: "Settings" })}
            />
          ) : (
            <>
              {root && !search ? (
                <section>
                  <h1>My library</h1>
                  <p>Your subjects, notes, and study materials in one place.</p>
                  <div className="actions">{actions}</div>
                </section>
              ) : (
                <>
                  <div className="line">
                    {item && (
                      <button onClick={() => go(item.parent || nav[0])}>
                        <ArrowLeft />
                      </button>
                    )}
                    <h1>{search ? "Search results" : item?.name || page}</h1>
                  </div>
                  {item && !search && <div className="actions">{actions}</div>}
                </>
              )}
              {(folders.length > 0 || (root && !search)) && (
                <>
                  <div className="line">
                    <h2>{root && !search ? "Subjects" : "Folders"}</h2>
                    <button
                      title="Grid"
                      className={grid ? "selected" : ""}
                      onClick={() => G(true)}
                    >
                      <LayoutGrid />
                    </button>
                    <button
                      title="List"
                      className={!grid ? "selected" : ""}
                      onClick={() => G(false)}
                    >
                      <List />
                    </button>
                  </div>
                  <div className={grid ? "cards" : "stack"}>
                    {folders.map((x) => {
                      let I = icons[x.color];
                      return (
                        <button
                          key={x.id}
                          style={{ "--c": colors[x.color] }}
                          onClick={() =>
                            page === "Trash" && !search
                              ? M({ type: "Options", x })
                              : go(x.id)
                          }
                        >
                          <div className="folder">
                            <I />
                          </div>
                          {more(x)}
                          <div>
                            {x.name}
                            <em>
                              {
                                live.filter(
                                  (y) =>
                                    y.type !== "Folder" && path(y).includes(x),
                                ).length
                              }{" "}
                              files
                            </em>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}
              <div className="line">
                <h2>{root && !search ? "Recent files" : "Files"}</h2>
                {root && !search && (
                  <button className="link" onClick={() => go("Recent")}>
                    View all <ChevronRight />
                  </button>
                )}
              </div>
              <div className="table">
                <div className="row">
                  <span>Name</span>
                  <span>Subject</span>
                  <span>Last opened</span>
                </div>
                {files.slice(0, root && !search ? 5 : undefined).map((x) => {
                  let s = path(x)[0],
                    I =
                      x.type === "Note"
                        ? NotebookPen
                        : x.type.startsWith("PPT")
                          ? Presentation
                          : FileText;
                  return (
                    <div key={x.id} className="row">
                      <button
                        onClick={() =>
                          x.deleted ? M({ type: "Options", x }) : go(x.id)
                        }
                      >
                        <I className={x.type} />
                        {x.name}
                      </button>
                      <span>
                        <i style={{ background: colors[s.color] }} />
                        {s === x ? "—" : s.name}
                      </span>
                      <span>
                        {now - x.time < 60000
                          ? "Just now"
                          : now - x.time < 3600000
                            ? "Today"
                            : now - x.time < 86400000
                              ? Math.floor((now - x.time) / 3600000) + "h ago"
                              : new Date(x.time).toLocaleDateString()}
                      </span>
                      <button
                        title="Star"
                        onClick={() => patch(x.id, { star: !x.star })}
                      >
                        <Star fill={x.star ? "orange" : "none"} />
                      </button>
                      {more(x)}
                    </div>
                  );
                })}
                {!files.length && <p>No files here yet.</p>}
              </div>
            </>
          )}
        </article>
      </main>
      {modal && (
        <div
          className="overlay"
          onMouseDown={(e) => e.target === e.currentTarget && M(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              let f = e.currentTarget.elements,
                name = f.titleInput?.value.trim();
              if (t === "Settings") return M(null);
              else if (t === "Move") {
                let parent = f.dest.value || undefined;
                patch(obj.id, { parent });
              } else if (t === "Study with AI") return go(f.dest.value);
              else if (name) {
                if (obj) patch(obj.id, { name });
                else {
                  let id = uid();
                  commit([
                    ...data,
                    {
                      id,
                      parent: item?.id,
                      name,
                      type: t,
                      color,
                      time: Date.now(),
                      body: "",
                    },
                  ]);
                  if (t === "Note") go(id);
                }
              } else return;
              M(null);
            }}
          >
            <div className="line">
              <h2>
                {["Note", "Folder"].includes(t) ? "New " : ""}
                {t}
              </h2>
              <button type="button" onClick={() => M(null)}>
                <X />
              </button>
            </div>
            {t === "Options" ? (
              <>
                <p>{obj.name}</p>
                {!obj.deleted &&
                  ["Rename", "Move"].map((type) => (
                    <button
                      type="button"
                      key={type}
                      onClick={() => M({ type, x: obj })}
                    >
                      {type}
                    </button>
                  ))}
                <button
                  type="button"
                  onClick={() => {
                    patch(obj.id, { star: !obj.star });
                    M(null);
                  }}
                >
                  {obj.star ? "Unstar" : "Star"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    patch(obj.id, { deleted: !obj.deleted });
                    M(null);
                  }}
                >
                  {obj.deleted ? "Restore" : "Move to trash"}
                </button>
                {obj.deleted && (
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm("Permanently delete this and all contents?"))
                        commit(data.filter((x) => !path(x).includes(obj)));
                      M(null);
                    }}
                  >
                    Delete permanently
                  </button>
                )}
              </>
            ) : (
              <>
                {t === "Settings" ? (
                  <>
                    <p>
                      Online mode sends your question and selected excerpts to
                      OpenRouter and a free model provider. Local AI runs on
                      your device.
                    </p>
                    <p>
                      Files are saved in this browser. Connect Google Drive in
                      the sidebar for cloud backup, or export a ZIP.
                    </p>
                    <button
                      type="button"
                      onClick={async () => {
                        let { default: Zip } = await import("jszip"),
                          z = new Zip();
                        data.forEach((x) => {
                          if (x.blob) z.file(x.id, x.blob);
                        });
                        z.file(
                          "library.json",
                          JSON.stringify(data, (k, v) =>
                            k === "blob" ? !!v : v,
                          ),
                        );
                        save(
                          await z.generateAsync({ type: "blob" }),
                          "Student-Life.zip",
                        );
                      }}
                    >
                      Export backup
                    </button>
                    <label>
                      Restore backup
                      <input
                        type="file"
                        accept=".zip"
                        onChange={async (e) => {
                          try {
                            let { default: Zip } = await import("jszip"),
                              z = await Zip.loadAsync(e.target.files[0]),
                              d = JSON.parse(
                                await z.file("library.json").async("string"),
                              );
                            for (let x of d) {
                              if (x.blob)
                                x.blob = await z.file(x.id).async("blob");
                              let a = x;
                              for (let i = 0; a; i++) {
                                if (i >= d.length) throw Error();
                                a = d.find((y) => y.id === a.parent);
                              }
                            }
                            if (
                              confirm("Replace this library with the backup?")
                            ) {
                              commit(d);
                              go(nav[0]);
                            }
                          } catch {
                            alert("Invalid backup");
                          }
                        }}
                      />
                    </label>
                  </>
                ) : t === "Move" || t === "Study with AI" ? (
                  <>
                    <p>
                      {obj
                        ? "Choose destination"
                        : "Choose a file to discuss with your AI tutor."}
                    </p>
                    <select required={!obj} name="dest">
                      {obj && <option value="">My library</option>}
                      {live
                        .filter((x) =>
                          obj
                            ? x.type === "Folder" && !path(x).includes(obj)
                            : x.type !== "Folder",
                        )
                        .map((x) => (
                          <option key={x.id} value={x.id}>
                            {path(x)
                              .map((y) => y.name)
                              .join(" / ")}
                          </option>
                        ))}
                    </select>
                  </>
                ) : (
                  <>
                    <input
                      required
                      autoFocus
                      name="titleInput"
                      placeholder="Name"
                      defaultValue={obj?.name}
                    />
                    {t === "Folder" && (
                      <div className="actions">
                        {colors.map((c, i) => (
                          <button
                            type="button"
                            key={c}
                            style={{
                              background: c,
                              opacity: i === color ? 1 : 0.4,
                            }}
                            onClick={() => C(i)}
                          >
                            {" "}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
                <button className="primary">
                  {t === "Study with AI" ? "Open file" : "Save"}
                </button>
              </>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
