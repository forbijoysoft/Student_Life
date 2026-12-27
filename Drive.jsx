import React, { useEffect, useRef, useState } from "react";
import { Cloud } from "lucide-react";
const api = "https://www.googleapis.com/drive/v3/files";
const upload = "https://www.googleapis.com/upload/drive/v3/files";
const scope = "https://www.googleapis.com/auth/drive.appdata";
const name = "student-life-v1.json";
async function call(token, url, options = {}) {
  const r = await fetch(url, {
    ...options,
    headers: { ...options.headers, Authorization: "Bearer " + token },
  });
  if (!r.ok)
    throw Error(
      r.status === 401
        ? "Session expired. Connect again."
        : r.status === 412
          ? "Drive changed. Reconnect to load the latest version."
          : "Drive request failed (" +
            r.status +
            "). Check permissions and storage.",
    );
  return r;
}
async function head(token) {
  const params = new URLSearchParams({
    spaces: "appDataFolder",
    q: "name = '" + name + "' and trashed = false",
    fields: "files(id,version,modifiedTime)",
  });
  const { files } = await (await call(token, api + "?" + params)).json();
  if (files.length > 1)
    throw Error(
      "Multiple libraries detected. Sync paused to protect your data.",
    );
  return files[0];
}
function fileURL(id) {
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw Error("Invalid file reference");
  return api + "/" + id + "?alt=media";
}
async function create(token, title, blob) {
  const boundary = crypto.randomUUID();
  const body = new Blob(
    [
      "--" + boundary + "\r\nContent-Type: application/json\r\n\r\n",
      JSON.stringify({ name: title, parents: ["appDataFolder"] }),
      "\r\n--" +
        boundary +
        "\r\nContent-Type: application/octet-stream\r\n\r\n",
      blob,
      "\r\n--" + boundary + "--",
    ],
    { type: "multipart/related; boundary=" + boundary },
  );
  return (
    await call(token, upload + "?uploadType=multipart&fields=id,version", {
      method: "POST",
      body,
    })
  ).json();
}
function equal(a, b) {
  return a?.id === b?.id && a?.version === b?.version;
}
async function sync(s, items) {
  const rows = [];
  for (const item of items) {
    const { blob, ...row } = item;
    if (blob) {
      if (!s.ids.has(blob))
        s.ids.set(blob, (await create(s.token, item.name, blob)).id);
      row.driveBlob = s.ids.get(blob);
    }
    rows.push(row);
  }
  const latest = await head(s.token);
  if (!equal(latest, s.file))
    throw Error(
      "Another device changed Drive. Export your local backup before reconnecting.",
    );
  const body = new Blob([JSON.stringify(rows)], { type: "application/json" });
  s.file = latest
    ? await (
        await call(
          s.token,
          upload + "/" + latest.id + "?uploadType=media&fields=id,version",
          { method: "PATCH", body },
        )
      ).json()
    : await create(s.token, name, body);
  s.saved = items;
}
async function download(s) {
  const rows = await (await call(s.token, fileURL(s.file.id))).json();
  if (!Array.isArray(rows)) throw Error("Invalid Drive library");
  const index = new Map(rows.map((r) => [r.id, r]));
  for (const row of rows) {
    if (typeof row.name !== "string" || !row.id) throw Error("Invalid item");
    let a = row;
    for (let n = 0; a; n++) {
      if (n >= rows.length) throw Error("Circular folder");
      a = index.get(a.parent);
    }
    if (row.driveBlob) {
      row.blob = await (await call(s.token, fileURL(row.driveBlob))).blob();
      s.ids.set(row.blob, row.driveBlob);
      delete row.driveBlob;
    }
  }
  return rows;
}
export default function Drive({ data, current, replace }) {
  const [id, change] = useState(
    import.meta.env.VITE_GOOGLE_CLIENT_ID || localStorage.driveClient || "",
  );
  const [ready, setReady] = useState(false),
    [busy, B] = useState(false),
    [message, M] = useState(""),
    [session, setSession] = useState(null);
  const dialog = useRef(null);
  const valid = /^[\w-]+\.apps\.googleusercontent\.com$/.test(id);
  function open() {
    dialog.current.showModal();
    if (window.google?.accounts?.oauth2) return setReady(true);
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.onload = () => setReady(true);
    script.onerror = () => M("Google sign-in failed to load. Reopen to retry.");
    document.head.append(script);
  }
  function fail(e) {
    setSession(null);
    B(false);
    M(e.message || "Google sign-in canceled.");
  }
  async function start(result) {
    try {
      if (!result.access_token) throw Error("Google did not grant access.");
      const snapshot = current.current;
      const s = { token: result.access_token, ids: new WeakMap() };
      s.file = await head(s.token);
      if (s.file) {
        if (
          !confirm(
            "Load the Drive library? This replaces this browser’s local library. Cancel to export a local backup first.",
          )
        )
          return;
        M("Loading Drive files…");
        const items = await download(s);
        if (current.current !== snapshot)
          throw Error("Local library changed. Retry.");
        s.saved = items;
        replace(items);
      } else {
        if (
          !confirm(
            "Upload this browser’s library, including all files, trash, notes and chats, to this Google account and automatically save changes during this session?",
          )
        )
          return;
        M("Uploading library…");
        await sync(s, snapshot);
      }
      setSession(s);
      M("Saved to Drive");
    } catch (e) {
      fail(e);
    } finally {
      B(false);
    }
  }
  function connect() {
    B(true);
    M("");
    localStorage.driveClient = id;
    try {
      window.google.accounts.oauth2
        .initTokenClient({
          client_id: id,
          scope,
          include_granted_scopes: false,
          callback: start,
          error_callback: () =>
            fail(Error("Sign-in closed. Allow popups and retry.")),
        })
        .requestAccessToken({ prompt: "select_account" });
    } catch (e) {
      fail(e);
    }
  }
  useEffect(() => {
    if (!session || busy || session.saved === data) return;
    M("Changes pending");
    const timer = setTimeout(async () => {
      B(true);
      M("Saving to Drive…");
      try {
        await sync(session, data);
        M("Saved to Drive");
      } catch (e) {
        fail(e);
      } finally {
        B(false);
      }
    }, 1800);
    return () => clearTimeout(timer);
  }, [session, data, busy]);
  useEffect(() => {
    if (!session || busy) return;
    const timer = setInterval(async () => {
      if (document.hidden || session.saved !== current.current) return;
      try {
        if (
          !equal(await head(session.token), session.file) &&
          session.saved === current.current
        )
          fail(Error("Drive changed. Reconnect to load updates."));
      } catch (e) {
        fail(e);
      }
    }, 60000);
    return () => clearInterval(timer);
  }, [session, busy]);
  return (
    <>
      <button type="button" onClick={open} title={message}>
        <Cloud />
        {session ? message : message && !busy ? "Drive paused" : "Google Drive"}
      </button>
      <dialog
        ref={dialog}
        className="drive"
        onCancel={(e) => busy && e.preventDefault()}
      >
        <h2>Google Drive</h2>
        <p>
          Connect on each device to load your library and automatically save
          edits while connected. Use one device at a time. Reconnect after
          reloading or when Google access expires.
        </p>
        <p>
          Files, notes, trash and chats are stored in private app data, visible
          only inside Student Life. Local copies stay on this browser. Removing
          items does not purge uploaded attachments from Drive.
        </p>
        {!session && (
          <>
            <details open={!valid}>
              <summary>One-time Google setup</summary>
              <ol>
                <li>
                  Enable the{" "}
                  <a
                    target="_blank"
                    rel="noreferrer"
                    href="https://console.cloud.google.com/apis/library/drive.googleapis.com"
                  >
                    Google Drive API
                  </a>{" "}
                  in your Google Cloud project.
                </li>
                <li>
                  Configure Google Auth Platform branding and audience. Add your
                  email as a test user if in testing. Add the drive.appdata
                  scope under Data Access.
                </li>
                <li>
                  Create a{" "}
                  <a
                    target="_blank"
                    rel="noreferrer"
                    href="https://console.cloud.google.com/auth/clients"
                  >
                    Web application client
                  </a>
                  . Add this authorized JavaScript origin{" "}
                  <code>{location.origin}</code>.
                </li>
                <li>
                  Use the same client ID on each device. Never enter a secret.
                </li>
              </ol>
            </details>
            <input
              aria-label="Google client ID"
              placeholder="Web client ID ending in .apps.googleusercontent.com"
              value={id}
              disabled={busy}
              onChange={(e) => change(e.target.value.trim())}
            />
          </>
        )}
        <p role="status">{message}</p>
        <button
          className="primary"
          type="button"
          disabled={busy || (!session && (!valid || !ready))}
          onClick={
            session
              ? () => {
                  setSession(null);
                  M("");
                }
              : connect
          }
        >
          {session ? "Disconnect" : "Connect Google Drive"}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => dialog.current.close()}
        >
          Close
        </button>
      </dialog>
    </>
  );
}
