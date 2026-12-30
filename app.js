import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, collection, doc, getDoc, setDoc, updateDoc, deleteDoc, onSnapshot, Bytes } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const fb = initializeApp(firebaseConfig);
const auth = getAuth(fb), db = getFirestore(fb);
const $ = id => document.getElementById(id);
const MAX = 10 * 1024 * 1024, CHUNK = 900 * 1024;
let uid, items = [], current = "root", stop;

const col = () => collection(db, "users", uid, "items");
const chunkRef = (id, n) => doc(db, "users", uid, "items", id, "chunks", String(n));
const size = b => b < 1048576 ? `${Math.ceil(b / 1024)} KB` : `${(b / 1048576).toFixed(1)} MB`;
const fail = e => $("status").textContent = `작업하지 못했습니다: ${e.code || e.message}`;

$("signIn").onclick = () => signInWithPopup(auth, new GoogleAuthProvider()).catch(e => alert(e.code));
$("signOut").onclick = () => signOut(auth);

onAuthStateChanged(auth, user => {
  stop?.(); items = []; current = "root"; uid = user?.uid;
  $("login").hidden = !!user; $("app").hidden = !user;
  $("status").textContent = "";
  if (user) stop = onSnapshot(col(), snap => {
    items = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    render();
  }, fail);
});

function button(text, onclick, className = "") {
  const b = document.createElement("button");
  b.textContent = text; b.className = className; b.onclick = onclick;
  return b;
}

function render() {
  const q = $("search").value.trim().toLowerCase();
  const shown = items
    .filter(i => q ? i.name.toLowerCase().includes(q) : i.parent === current)
    .sort((a, b) => (b.folder - a.folder) || a.name.localeCompare(b.name, "ko"));

  const path = [];
  for (let f = items.find(i => i.id === current); f; f = items.find(i => i.id === f.parent)) path.unshift(f);
  $("crumbs").replaceChildren(...[{ id: "root", name: "홈" }, ...path].flatMap((f, n) =>
    [n ? " / " : "", button(f.name, () => open(f.id))]));

  $("list").replaceChildren(...shown.map(i => {
    const row = document.createElement("div"); row.className = "row";
    const meta = document.createElement("span"); meta.className = "meta";
    meta.textContent = i.folder ? "폴더" : size(i.size);
    row.append(
      button(i.name, () => i.folder ? open(i.id) : download(i), `name ${i.folder ? "folder" : ""}`),
      meta,
      button("이름 변경", () => rename(i)),
      button("삭제", () => confirm(`'${i.name}'을(를) 영구 삭제할까요?`) && remove(i).catch(fail)));
    return row;
  }));
  if (!shown.length) {
    const p = document.createElement("p"); p.className = "empty";
    p.textContent = q ? "검색 결과가 없습니다." : "파일을 끌어다 놓거나 업로드 버튼을 누르세요.";
    $("list").append(p);
  }
  $("usage").textContent = `${size(items.reduce((s, i) => s + (i.size || 0), 0))} 사용 중`;
}

function open(id) { current = id; $("search").value = ""; render(); }

async function download(i) {
  try {
    const parts = [];
    for (let n = 0; n < i.chunks; n++) {
      $("status").textContent = `${i.name} 내려받는 중 ${n + 1}/${i.chunks}`;
      parts.push((await getDoc(chunkRef(i.id, n))).data().data.toUint8Array());
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(parts));
    a.download = i.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    $("status").textContent = "";
  } catch (e) { fail(e); }
}

function rename(i) {
  const name = prompt("새 이름", i.name)?.trim();
  if (name) updateDoc(doc(col(), i.id), { name }).catch(fail);
}

async function remove(i) {
  if (i.folder) {
    for (const child of items.filter(c => c.parent === i.id)) await remove(child);
  } else {
    for (let n = 0; n < i.chunks; n++) await deleteDoc(chunkRef(i.id, n));
  }
  await deleteDoc(doc(col(), i.id));
}

$("newFolder").onclick = () => {
  const name = prompt("폴더 이름")?.trim();
  if (name) setDoc(doc(col()), { name, folder: true, parent: current }).catch(fail);
};

async function upload(files) {
  const parent = current, owner = uid;
  for (const file of [...files]) {
    if (file.size > MAX) { $("status").textContent = `${file.name}: 10MB 이하만 올릴 수 있습니다.`; continue; }
    const d = doc(col()), chunks = Math.ceil(file.size / CHUNK);
    let n = 0;
    try {
      for (; n < chunks; n++) {
        $("status").textContent = `${file.name} 업로드 중 ${Math.round(n / chunks * 100)}%`;
        const buf = await file.slice(n * CHUNK, (n + 1) * CHUNK).arrayBuffer();
        await setDoc(chunkRef(d.id, n), { data: Bytes.fromUint8Array(new Uint8Array(buf)) });
      }
      await setDoc(d, { name: file.name, folder: false, parent, size: file.size, chunks });
      $("status").textContent = `${file.name} 업로드 완료`;
    } catch (e) {
      if (uid === owner) while (n > 0) await deleteDoc(chunkRef(d.id, --n)).catch(() => {});
      fail(e);
    }
  }
}

$("upload").onclick = () => $("picker").click();
$("picker").onchange = e => { upload([...e.target.files]); e.target.value = ""; };
$("search").oninput = render;
document.ondragover = e => { e.preventDefault(); if (uid) document.body.classList.add("drag"); };
document.ondragleave = e => { if (!e.relatedTarget) document.body.classList.remove("drag"); };
document.ondrop = e => { e.preventDefault(); document.body.classList.remove("drag"); if (uid) upload(e.dataTransfer.files); };
