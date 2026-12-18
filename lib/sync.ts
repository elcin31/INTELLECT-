import { createClient } from "@supabase/supabase-js";
import { cloud } from "./auth";
import { db, ui, t, guest, toast, type Entry } from "./db";
import { features } from "./plans";
import { validate, digest } from "./portability";
async function scopedClient() {
  const user = ui.getState().user;
  const session = (await cloud?.auth.getSession())?.data.session;
  if (!session || session.user.id !== user || user === guest)
    throw Error(t("Войдите снова", "Sign in again"));
  // Keep a fixed token for the whole operation, even if another account logs in.
  const api = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { accessToken: async () => session.access_token },
  );
  return { user, api, bucket: api.storage.from("intellect-books") };
}
let busy = false;
export async function sync() {
  if (
    !features.sync ||
    !cloud ||
    busy ||
    !navigator.onLine ||
    ui.getState().user === guest
  )
    return false;
  busy = true;
  const store = db;
  try {
    const { api, user } = await scopedClient();
    const check = () => {
      if (db !== store || ui.getState().user !== user)
        throw Error("Session changed");
    };
    check();
    const pending = (await store.items.toArray())
      .filter((x) => x.dirty && x.kind !== "journal")
      .sort((a, b) => a.created - b.created);
    for (const x of pending) {
      check();
      if (await store.conflicts.get(x.id)) continue;
      const { data, error } = await api.rpc("save_record", {
        doc: x,
        expected: x.rev,
      });
      if (error) throw error;
      if (data)
        await store.transaction("rw", store.items, async () => {
          const current = await store.items.get(x.id);
          if (current?.rev === x.rev)
            await store.items.update(x.id, {
              rev: Number(data),
              dirty: current.updated !== x.updated,
            });
        });
    }
    let cursor = "";
    for (;;) {
      check();
      const { data, error } = await api
        .from("records")
        .select("id,kind,title,payload,revision,deleted")
        .eq("owner_id", user)
        .gt("id", cursor)
        .order("id")
        .limit(100);
      if (error) throw error;
      if (!data.length) break;
      check();
      await store.transaction("rw", store.items, store.conflicts, async () => {
        for (const r of data) {
          cursor = r.id;
          if (r.kind === "journal") continue;
          const x = validate({
            ...r.payload,
            id: r.id,
            kind: r.kind,
            title: r.title,
            rev: Number(r.revision),
            dirty: false,
            deleted: r.deleted,
          });
          const old = await store.items.get(x.id);
          if (old && old.rev >= x.rev) continue;
          if (old?.dirty) await store.conflicts.put(x);
          else await store.items.put(x);
        }
      });
      if (data.length < 100) break;
    }
    return true;
  } finally {
    busy = false;
  }
}
export async function resolveConflict(remote: Entry, local: boolean) {
  const store = db;
  await store.transaction("rw", store.items, store.conflicts, async () => {
    const found = await store.conflicts.get(remote.id);
    if (!found || found.rev !== remote.rev) throw Error();
    if (local)
      await store.items.update(remote.id, { rev: remote.rev, dirty: true });
    else await store.items.put(remote);
    await store.conflicts.delete(remote.id);
  });
}
export function autoSync() {
  let stopped = false,
    notified = false;
  const run = () => {
    if (!stopped && !document.hidden)
      void sync()
        .then((ok) => {
          if (ok) notified = false;
        })
        .catch(() => {
          if (!notified && !stopped)
            toast(
              t(
                "Изменения в очереди. Проверьте синхронизацию в профиле.",
                "Changes pending. Check sync in Profile.",
              ),
            );
          notified = true;
        });
  };
  run();
  const timer = setInterval(run, 60000);
  window.addEventListener("online", run);
  return () => {
    stopped = true;
    clearInterval(timer);
    window.removeEventListener("online", run);
  };
}
export async function fileAction(b: Entry, mode: string) {
  const store = db,
    { api, bucket, user } = await scopedClient();
  if (store !== db || !b.hash || !/^[a-f0-9]{64}$/.test(b.hash)) throw Error();
  const path = user + "/" + b.hash;
  if (mode === "status")
    return (
      (
        await api
          .from("book_files")
          .select("book_id")
          .eq("book_id", b.id)
          .eq("sha256", b.hash)
          .throwOnError()
      ).data.length > 0
    );
  if (mode === "upload") {
    if (!b.rev)
      throw Error(t("Сначала синхронизируйте записи", "Sync records first"));
    const f = await store.files.get(b.id);
    if (!f || (await digest(f.data)) !== b.hash) throw Error();
    const { error } = await bucket.upload(path, f.data, {
      upsert: true,
      contentType: "application/octet-stream",
    });
    if (error) throw error;
    await api
      .from("book_files")
      .upsert({ owner_id: user, book_id: b.id, sha256: b.hash })
      .throwOnError();
  } else if (mode === "remove") {
    const { error } = await bucket.remove([path]);
    if (error) throw error;
    await api.from("book_files").delete().eq("sha256", b.hash).throwOnError();
  } else {
    const { data, error } = await bucket.download(path);
    if (error) throw error;
    if (data.size > 150 * 1024 ** 2 || (await digest(data)) !== b.hash)
      throw Error();
    const { source } = await import("./formats");
    (await source(data, b.format!)).close();
    await store.files.put({ id: b.id, name: b.title + "." + b.format, data });
  }
  return mode !== "remove";
}
export async function erase() {
  const store = db,
    user = ui.getState().user;
  if (user !== guest) {
    const { api, bucket, user: owner } = await scopedClient();
    if (owner !== user || store !== db) throw Error();
    for (;;) {
      const { data, error } = await bucket.list(owner, { limit: 100 });
      if (error) throw error;
      if (!data.length) break;
      const res = await bucket.remove(data.map((x) => owner + "/" + x.name));
      if (res.error || !res.data.length) throw Error();
    }
    await api
      .rpc("delete_my_intellect_account", { expected_user: owner })
      .throwOnError();
    await cloud!.auth.signOut({ scope: "local" });
  }
  await store.transaction(
    "rw",
    store.items,
    store.files,
    store.conflicts,
    async () => {
      await store.items.clear();
      await store.files.clear();
      await store.conflicts.clear();
    },
  );
  sessionStorage.removeItem("queries-" + user);
  location.reload();
}
