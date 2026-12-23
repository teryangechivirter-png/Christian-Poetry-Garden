import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, signInWithEmailAndPassword, sendPasswordResetEmail, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, collection, addDoc, getDocs, query, where, doc, updateDoc, deleteDoc, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { firebaseConfig } from './firebase-config.js';

const $ = id => document.getElementById(id);
$('year').textContent = new Date().getFullYear();
let app, auth, db, currentUser = null, poems = [], activeFilter = 'all', editingId = null, loadError = '', loading = true;
const status = message => { $('status').textContent = message; };
const configured = firebaseConfig && firebaseConfig.apiKey && !String(firebaseConfig.apiKey).includes('PASTE_');

function showPoems() {
  const term = $('search').value.trim().toLowerCase();
  const visible = poems.filter(p => (activeFilter === 'all' || p.category === activeFilter) && `${p.title} ${p.author} ${p.body} ${p.category}`.toLowerCase().includes(term));
  $('listTitle').textContent = activeFilter === 'all' ? 'The poetry collection' : activeFilter;
  const root = $('poems');
  if (!poems.length && (loading || loadError)) { root.textContent = loadError || 'Loading the garden…'; return; }
  root.replaceChildren();
  if (!visible.length) {
    const empty = document.createElement('div'); empty.className = 'empty';
    const heading = document.createElement('strong'); heading.textContent = poems.length ? 'No poems found' : 'Your garden is waiting';
    const msg = document.createElement('span'); msg.textContent = poems.length ? 'Try another search or category.' : 'The first published poem will bloom here.';
    empty.append(heading, msg); root.append(empty); return;
  }
  visible.forEach(p => {
    const article = document.createElement('article'); article.className = 'poem';
    const tag = document.createElement('span'); tag.className = 'tag'; tag.textContent = p.category;
    const title = document.createElement('h4'); title.textContent = p.title;
    const body = document.createElement('div'); body.className = 'poem-body'; body.textContent = p.body;
    const date = p.createdAt?.toDate ? p.createdAt.toDate() : (p.createdAt ? new Date(p.createdAt) : null);
    const byline = document.createElement('div'); byline.className = 'byline'; byline.textContent = `By ${p.author || 'Teryange Daniel'}${date && !Number.isNaN(date.valueOf()) ? ' · ' + date.toLocaleDateString() : ''}`;
    article.append(tag, title, body, byline);
    if (currentUser && currentUser.uid === p.ownerUid) {
      const actions = document.createElement('div'); actions.className = 'poem-actions';
      const edit = document.createElement('button'); edit.className = 'delete'; edit.textContent = 'Edit'; edit.addEventListener('click', () => beginEdit(p));
      const remove = document.createElement('button'); remove.className = 'delete'; remove.textContent = 'Delete'; remove.addEventListener('click', async () => {
        if (confirm(`Delete “${p.title}”? This cannot be undone.`)) { try { await deleteDoc(doc(db, 'poems', p.id)); await loadPoems(); status('Poem deleted.'); } catch(e) { status(`Could not delete poem: ${e.message}`); } }
      }); actions.append(edit, remove); article.append(actions);
    }
    root.append(article);
  });
}
async function loadPoems() {
  if (!db) return false;
  let timer;
  try {
    // No orderBy here: combined with where() it needs a Firestore composite index.
    const q = query(collection(db, 'poems'), where('published', '==', true));
    const timeout = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('no reply from the database after 15 seconds')), 15000); });
    const snap = await Promise.race([getDocs(q), timeout]);
    const time = p => p.createdAt?.toMillis?.() ?? (Date.parse(p.createdAt) || 0);
    poems = snap.docs.map(d => ({ id:d.id, ...d.data() })).sort((x, y) => time(y) - time(x));
    loading = false; loadError = ''; showPoems(); return true;
  } catch (e) {
    loading = false; loadError = `Published poems could not be loaded (${e.code || e.message}).`;
    showPoems(); console.error(e); return false;
  } finally { clearTimeout(timer); }
}
function beginEdit(p) { editingId = p.id; $('title').value = p.title; $('category').value = p.category; $('body').value = p.body; $('poemForm').querySelector('.publish').textContent = 'Save changes'; $('cancelEdit').hidden = false; $('author').scrollIntoView?.(); }
function clearEditor() { editingId = null; $('poemForm').reset(); $('poemForm').querySelector('.publish').textContent = 'Publish poem online'; $('cancelEdit').hidden = true; }

$('search').addEventListener('input', showPoems);
document.querySelectorAll('.tab').forEach(button => button.addEventListener('click', () => {
  activeFilter = button.dataset.filter;
  document.querySelectorAll('.tab').forEach(t => { const on = t === button; t.classList.toggle('active', on); t.setAttribute('aria-selected', String(on)); }); showPoems();
}));
$('cancelEdit').addEventListener('click', clearEditor);
$('signIn').addEventListener('click', async () => {
  const email = $('loginEmail').value.trim();
  const password = $('loginPassword').value;
  if (!email || !password) return status('Enter your email address and password first.');
  try {
    await signInWithEmailAndPassword(auth, email, password);
    $('loginPassword').value = '';
  } catch(e) {
    status(e.code === 'auth/invalid-credential' ? 'Email or password is incorrect. Check them and try again.' : `Sign-in did not work: ${e.message}`);
  }
});
$('resetPassword').addEventListener('click', async () => {
  const email = $('loginEmail').value.trim();
  if (!email) return status('Enter your email address first, then tap password reset.');
  try { await sendPasswordResetEmail(auth, email); status('Password reset email sent. Check your inbox.'); }
  catch(e) { status(`Could not send reset email: ${e.message}`); }
});
$('signOut').addEventListener('click', async () => { await signOut(auth); clearEditor(); });
$('poemForm').addEventListener('submit', async e => {
  e.preventDefault(); if (!currentUser) return status('Please sign in first.');
  const payload = { title:$('title').value.trim(), author:'Teryange Daniel', category:$('category').value, body:$('body').value.trim(), published:true, ownerUid:currentUser.uid };
  if (!payload.title || !payload.body) return;
  try {
    if (editingId) await updateDoc(doc(db, 'poems', editingId), { ...payload, updatedAt:serverTimestamp() });
    else await addDoc(collection(db, 'poems'), { ...payload, createdAt:serverTimestamp() });
    clearEditor();
    const loaded = await loadPoems();
    status(loaded ? 'Your poem is now published online.' : `Your poem was saved, but the list did not reload. ${loadError}`);
  } catch(err) { status(`Publishing was blocked: ${err.message}. Check that your UID is authorised in Firestore rules.`); }
});

if (!configured) {
  $('signIn').disabled = true;
  $('resetPassword').disabled = true;
  status('Setup needed: add your Firebase web-app settings to firebase-config.js.');
  $('poems').innerHTML = '<div class="empty"><strong>Firebase is not connected yet</strong><span>Once configured, poems published by the author will appear here for everyone.</span></div>';
} else {
  try {
    app = initializeApp(firebaseConfig); auth = getAuth(app); db = getFirestore(app);
    status('Connecting to Firebase…');
    onAuthStateChanged(auth, async user => {
      currentUser = user; $('loginPanel').hidden = !!user; $('accountPanel').hidden = !user;
      if (user) { $('accountInfo').textContent = `Signed in as ${user.email || 'your account'}.`; status('Signed in. You can now manage your poems.'); }
      else status('You are signed out. Published poems remain visible to everyone.');
      showPoems();
    });
    loadPoems();
  } catch(e) { status(`Firebase could not start: ${e.message}`); console.error(e); }
}
