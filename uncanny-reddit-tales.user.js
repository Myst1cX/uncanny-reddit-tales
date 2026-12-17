// ==UserScript==
// @name         Uncanny Reddit Tales
// @namespace    https://github.com/Myst1cX/uncanny-reddit-tales
// @version      2.7
// @description  Browse horror/scary/uncanny Reddit stories from your own collection of handpicked users and subreddits. Import/export/edit your list, fetch random stories, and more!
// @author       Myst1cX
// @match        https://www.reddit.com/*
// @grant        none
// @homepageURL  https://github.com/Myst1cX/uncanny-reddit-tales
// @supportURL   https://github.com/Myst1cX/uncanny-reddit-tales/issues
// @updateURL    https://raw.githubusercontent.com/Myst1cX/uncanny-reddit-tales/main/uncanny-reddit-tales.user.js
// @downloadURL  https://raw.githubusercontent.com/Myst1cX/uncanny-reddit-tales/main/uncanny-reddit-tales.user.js
// ==/UserScript==

// VERSION 2.7: What changed since v2.6
// Your list: searching, sorting and editing no longer delete entries or overwrite the
// "First Added" order, and Export always saves the whole list. Import also reads /r/
// and /u/ forms (including old Reddit links) and says so when it finds no names.
// Random picks: "Pick from" chooses subreddits, users or both, with live counts.
// Random Story now includes users, avoids recently opened stories, skips mod and
// announcement posts (and pinned posts in subreddits), and moves on from empty entries.
// Window: opens at the bottom right with no backdrop, drags by its title without
// widening, has collapsible lists, a ✕ close button and clearer buttons and messages.

(function() {
'use strict';

// --- Compact, Reddit-styled CSS ---
const urtStyle = document.createElement('style');
urtStyle.textContent = `
#urt-modal {
  display: none; position:fixed; top:0; left:0; width:100vw; height:100vh;
  z-index: 9999; justify-content: flex-end; align-items: flex-end;
  box-sizing: border-box; padding: 0 12px 50px; /* bottom-right, above the circle button */
  pointer-events: none; /* no backdrop: the page stays usable */
}
#urt-modal-container {
  background: #181818; color: #d7dadc; border-radius: 8px; padding: 10px 6px;
  min-width: 280px; max-width: 94vw; box-shadow: 0 0 10px #000;
  display: flex; flex-direction: column; gap: 8px;
  pointer-events: auto; box-sizing: border-box; /* border-box stops widening on each click */
  width: 420px; max-height: calc(100vh - 62px); overflow-y: auto;
}
#urt-title-row { cursor: move; touch-action: none; }
#urt-title-row {
  display: flex; flex-direction: column; align-items: center; gap: 2px; margin-bottom: 2px;
}
#urt-modal h2 {
  color: #ff4500; font-size: 1.16em; font-weight: 700; margin: 0 0 2px 0; text-align:center; letter-spacing: 0.03em; width: 100%;
}
.urt-sort-inline {
  display: flex; flex-direction: row; align-items: center; justify-content: space-between; width: 100%; margin-bottom: 2px;
}
.urt-list-label {
  display: flex;
  align-items: center;
  font-size: 0.97em;
  margin: 0;
  color: inherit;
  font-weight: 600;
  white-space: nowrap;
  gap: 0;
}
.urt-label-hint {
  color: #aaa;
  font-size: 0.8em;
  font-weight: normal;
  margin-left: 4px;
}
.urt-sort-control {
  display: flex; flex-direction: row; align-items: center; gap: 4px;
  font-size: 0.93em;
}
.urt-sort-control label {
  color: #aaa;
  font-size: 0.8em;
  font-weight: normal;
  margin-right: 2px;
  vertical-align: middle;
  line-height: 1.6;
}
.urt-sort-control select {
  background: #282828;
  color: #d7dadc;
  border: 1px solid #444;
  border-radius: 4px;
  padding: 0 5px;
  font-size: 0.93em;
  min-width: 55px;
  max-width: 86px;
  height: 1.8em;
  margin: 0;
  vertical-align: middle;
  line-height: 1.6;
}
.urt-row { display: flex; flex-direction: row; gap: 6px; align-items: center; }
.urt-row.vertical { flex-direction: column; align-items: stretch; gap: 7px; }
#urt-modal textarea {
  width: 100%;
  background: #222;
  color: #dadada;
  border: 1px solid #333;
  border-radius: 4px;
  margin-bottom: 0;
  padding: 7px;
  font-size: 0.96em;
  resize: none;
  height: 80px;
  overflow-y: auto;
  box-sizing: border-box;
}
#urt-search-subs, #urt-search-users {
  background: #282828;
  color: #d7dadc;
  border: 1px solid #444;
  border-radius: 4px;
  font-size: 0.93em;           /* match dropdown font size */
  padding: 0 5px;              /* match dropdown horizontal padding */
  margin-top: 8px;
  margin-left: 6px;
  margin-right: 6px;
  width: 90px;                 /* same size for both boxes */
  box-sizing: border-box;
  outline: none;
  transition: border-color .15s;
  display: inline-block;
  vertical-align: middle;
  height: 1.8em;               /* exactly match dropdown height */
  line-height: 1.6;
}
#urt-search-subs:focus, #urt-search-users:focus {
  border-color: #444;
}
#urt-modal input[type="file"] {
  width: 100%; background: #222; color: #dadada;
  border: 1px solid #333; border-radius: 4px; margin-bottom: 0; padding: 7px; font-size: 0.96em;
}
.urt-buttons {
  display: flex; flex-direction: row; gap: 6px; margin-bottom: 0; justify-content: flex-start;
}
.urt-buttons.bottom { margin-top: 5px; }
#urt-modal button {
  background: #232323;
  color: #e2e2e2;
  border: none;
  padding: 6px 0;
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.95em;
  min-width: 72px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 500;
  letter-spacing: 0.02em;
  transition: background .13s, color .13s, box-shadow .13s;
  box-shadow: none;
}
#urt-modal button:hover {
  background: #282828;
  color: #fff;
  box-shadow: 0 0 0 1px #343536;
}
#urt-modal button:active {
  background: #181818;
  color: #d7dadc;
}
.urt-msg {
  background: #1a1a1b;
  color: #ffb000;
  border-radius: 3px;
  padding: 7px;
  margin: 4px 0 0 0;
  font-size: 0.93em;
  text-align: center;
  display: none;
}
#urt-modal:focus,
#urt-modal-container:focus,
.urt-sort-inline:focus,
.urt-list-label:focus,
.urt-sort-control:focus,
#urt-search-subs:focus,
#urt-search-users:focus,
#urt-modal input[type="file"]:focus,
#urt-modal textarea:focus {
  outline: none !important;
}
#urt-title-row { position: relative; }
#urt-modal #urt-close {
  position: absolute; top: -4px; right: 0; min-width: 28px; padding: 4px 0; background: none;
}
#urt-modal .urt-buttons.bottom { flex-direction: column; }
#urt-pick-row { display: flex; align-items: center; justify-content: center; gap: 6px; font-size: 0.85em; color: #aaa; }
#urt-pick-row label { margin: 0; }
#urt-modal #urt-mode {
  background: #282828; color: #d7dadc; border: 1px solid #444; border-radius: 4px;
  width: 100px; height: 1.8em; min-height: 0; padding: 0 5px; margin: 0; font-size: 1em; line-height: 1.6; flex: none;
}
#urt-modal #urt-random-story { background: #a93a12; color: #fff; }
#urt-modal #urt-random-story:hover { background: #8f3110; }
#urt-modal #urt-subreddits, #urt-modal #urt-users { display: block; }
#urt-modal .urt-buttons.bottom { margin-top: 10px; }
#urt-pick-row { margin-bottom: 12px; } /* same space above and below */
.urt-list-label { cursor: pointer; user-select: none; }
.urt-list-label::before { content: "▾"; width: 1em; color: #aaa; }
.urt-collapsed .urt-list-label::before { content: "▸"; }
.urt-collapsed textarea { display: none !important; }
.urt-collapsed input, .urt-collapsed .urt-sort-control { visibility: hidden; }
@media (min-width: 481px) {
  .urt-list-label { flex: 1; } /* lines both search boxes up on the right */
}
@media (max-width: 480px) {
  #urt-modal-container { min-width: unset; padding: 4px 1px; }
  .urt-buttons { flex-direction: column; gap: 5px; }
  .urt-sort-inline { flex-direction: column; align-items: stretch; gap:3px;}
  #urt-search-subs, #urt-search-users { width: auto; margin: 0; }
}
#urt-circle-btn {
  position: fixed;
  bottom: 5px;
  right: 29px;
  z-index: 9998;
  width: 38px;
  height: 38px;
  background: none;
  border: none;
  box-shadow: none;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: none;
}

#urt-circle-btn:hover {
  background: none;
  border: none;
  box-shadow: none;
}

#urt-circle-btn img, #urt-circle-btn svg {
  width: 100%;
  height: 100%;
  object-fit: contain;
  display: block;
}
`;
document.head.appendChild(urtStyle);

// --- Modal HTML structure ---
const modalHTML = `
<div id="urt-modal">
  <div id="urt-modal-container">
    <div id="urt-title-row">
      <h2>Uncanny Reddit Tales</h2>
      <button id="urt-close" title="Close">✕</button>
    </div>
    <div class="urt-row">
      <button id="urt-import-btn">Import</button>
      <button id="urt-export-btn">Export</button>
      <input type="file" id="urt-file">
    </div>
    <textarea id="urt-import" placeholder="Paste your list here (r/subreddit, u/username, or any Reddit URL)"></textarea>
    <div class="urt-row vertical">
     <div>
 <div class="urt-sort-inline">
  <div class="urt-list-label">
    Subreddits <span class="urt-label-hint">(r/name, one per line)</span>
  </div>
  <input type="text" id="urt-search-subs" placeholder="Search" />
  <span class="urt-sort-control">
    <label for="urt-sort-subs">Sort:</label>
    <select id="urt-sort-subs">
      <option value="az">A-Z</option>
      <option value="za">Z-A</option>
      <option value="first">First Added</option>
      <option value="last">Last Added</option>
    </select>
  </span>
</div>
  <textarea id="urt-subreddits"></textarea>
</div>
      <div>
 <div class="urt-sort-inline">
  <div class="urt-list-label">
    Users <span class="urt-label-hint">(u/name, one per line)</span>
  </div>
  <input type="text" id="urt-search-users" placeholder="Search" />
  <span class="urt-sort-control">
    <label for="urt-sort-users">Sort:</label>
    <select id="urt-sort-users">
      <option value="az">A-Z</option>
      <option value="za">Z-A</option>
      <option value="first">First Added</option>
      <option value="last">Last Added</option>
    </select>
  </span>
</div>
  <textarea id="urt-users"></textarea>
</div>
    </div>
    <div class="urt-buttons bottom">
      <div id="urt-pick-row">
        <label for="urt-mode">Pick from:</label>
        <select id="urt-mode">
          <option value="all">All</option>
          <option value="subreddits">Subreddits</option>
          <option value="users">Users</option>
        </select>
        <span id="urt-count"></span>
      </div>
      <button id="urt-random-story" title="Opens a random story">Random Story</button>
      <button id="urt-random-link" title="Opens a random subreddit or user page">Random Page</button>
    </div>
    <div id="urt-msg" class="urt-msg"></div>
  </div>
</div>
`;
document.body.insertAdjacentHTML('beforeend', modalHTML);

// The boxes may show only part of your list (search) or in another order (sort),
// so we remember what was shown and apply only your edits to the saved list.
let shown = { subreddits: [], users: [] };

function render(key) {
  const name = key === 'subreddits' ? 'subs' : 'users';
  const prefix = key === 'subreddits' ? 'r/' : 'u/';
  const search = document.getElementById('urt-search-' + name).value.trim().toLowerCase();
  let list = sortList(loadLists()[key], document.getElementById('urt-sort-' + name).value);
  if (search) list = list.filter(x => (prefix + x).includes(search));
  shown[key] = list;
  document.getElementById('urt-' + key).value = list.map(x => prefix + x).join('\n');
  updateCount();
}

function saveBox(key) {
  const typed = [...new Set(document.getElementById('urt-' + key).value.split('\n')
    .map(x => x.trim().replace(/^\/?(r|u)\//i, '').toLowerCase()).filter(Boolean))];
  const lists = loadLists();
  // Delete only lines that were visible and are now gone
  const removed = new Set(shown[key].filter(x => !typed.includes(x)));
  const kept = lists[key].filter(x => !removed.has(x));
  lists[key] = [...kept, ...typed.filter(x => !kept.includes(x))]; // new ones go last
  saveLists(lists.subreddits, lists.users);
  render(key);
}

document.getElementById('urt-search-subs').addEventListener('input', () => render('subreddits'));
document.getElementById('urt-search-users').addEventListener('input', () => render('users'));

// --- Collapsible lists: click a heading to show or hide it (remembered) ---
document.querySelectorAll('.urt-list-label').forEach((label, i) => {
  const key = ['urt-hide-subs', 'urt-hide-users'][i];
  const section = label.parentElement.parentElement;
  label.title = 'Show or hide list';
  section.classList.toggle('urt-collapsed', localStorage.getItem(key) === '1');
  label.onclick = () => localStorage.setItem(key, section.classList.toggle('urt-collapsed') ? '1' : '0');
});

// --- Utility Functions ---
let msgTimer;
function showMsg(msg, timeout=3200) {
  const e = document.getElementById('urt-msg');
  e.textContent = msg;
  e.style.display = 'block';
  clearTimeout(msgTimer); // an older timer must not hide a newer message
  msgTimer = setTimeout(()=>{e.style.display='none';}, timeout);
}

function parseEntries(text) {
  // Reads r/name, /r/name, u/name, /u/name and www, old or new reddit.com links
  const find = re => [...new Set([...text.matchAll(re)].map(m => m[1].toLowerCase()))];
  return {
    subreddits: find(/(?:^|[^\w\/]|reddit\.com)\/?r\/([A-Za-z0-9_]+)/gi),
    users: find(/(?:^|[^\w\/]|reddit\.com)\/?(?:u|user)\/([A-Za-z0-9_-]+)/gi)
  };
}

function prefixList(list, type) {
  const prefix = type === 'subreddit' ? 'r/' : 'u/';
  return list.map(item => item.startsWith(prefix) ? item : prefix + item);
}

function saveLists(subreddits, users) {
  localStorage.setItem('urt-subreddits', JSON.stringify(subreddits));
  localStorage.setItem('urt-users', JSON.stringify(users));
}

function loadLists() {
  return {
    subreddits: JSON.parse(localStorage.getItem('urt-subreddits') || '[]'),
    users: JSON.parse(localStorage.getItem('urt-users') || '[]')
  };
}

function sortList(list, order) {
  if (order === 'az') return [...list].sort();
  if (order === 'za') return [...list].sort().reverse();
  if (order === 'first') return [...list];
  if (order === 'last') return [...list].reverse();
  return [...list];
}

// The part of the saved list chosen in "Pick from"
function pickLists() {
  const { subreddits, users } = loadLists();
  const mode = document.getElementById('urt-mode').value;
  return {
    subreddits: mode === 'users' ? [] : subreddits,
    users: mode === 'subreddits' ? [] : users
  };
}

function updateCount() {
  const { subreddits, users } = pickLists();
  const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const parts = [];
  const mode = document.getElementById('urt-mode').value;
  if (mode !== 'users') parts.push(count(subreddits.length, 'subreddit'));
  if (mode !== 'subreddits') parts.push(count(users.length, 'user'));
  document.getElementById('urt-count').textContent = parts.join(', ');
}

// Remember the choice between visits
document.getElementById('urt-mode').value = localStorage.getItem('urt-mode') || 'all';
document.getElementById('urt-mode').onchange = function() {
  localStorage.setItem('urt-mode', this.value);
  updateCount();
};

function refreshTextAreas() {
  render('subreddits');
  render('users');
}

// --- Button Logic ---
document.getElementById('urt-import-btn').onclick = function() {
  const importText = document.getElementById('urt-import').value.trim();
  if (!importText) {
    showMsg('Paste something to import first!');
    return;
  }
  const { subreddits: importedSubs, users: importedUsers } = parseEntries(importText);
  if (!importedSubs.length && !importedUsers.length) {
    return showMsg('No names found. Use r/name, u/name or a Reddit link.');
  }
  const lists = loadLists();
  const existingSubs = new Set(lists.subreddits.map(x=>x.toLowerCase()));
  const existingUsers = new Set(lists.users.map(x=>x.toLowerCase()));
  let newSubs = importedSubs.filter(x => !existingSubs.has(x));
  let newUsers = importedUsers.filter(x => !existingUsers.has(x));
  const finalSubs = [...existingSubs, ...newSubs].map(x => x.toLowerCase());
  const finalUsers = [...existingUsers, ...newUsers].map(x => x.toLowerCase());
  saveLists(finalSubs, finalUsers);
  refreshTextAreas();
  document.getElementById('urt-import').value = '';
  document.getElementById('urt-file').value = '';
  showMsg(
    `Imported: ${newSubs.length} subreddit${newSubs.length!==1?'s':''}, ${newUsers.length} user${newUsers.length!==1?'s':''}. ` +
    `Skipped: ${importedSubs.length-newSubs.length} subreddit${(importedSubs.length-newSubs.length)!==1?'s':''}, ${importedUsers.length-newUsers.length} user${(importedUsers.length-newUsers.length)!==1?'s':''} (already in your list).`
  );
};

document.getElementById('urt-export-btn').onclick = function() {
  const subsSort = document.getElementById('urt-sort-subs').value;
  const usersSort = document.getElementById('urt-sort-users').value;
  // Export the saved list, not the (possibly filtered) boxes
  const subreddits = sortList(loadLists().subreddits, subsSort);
  const users = sortList(loadLists().users, usersSort);
  const txt = `Subreddits:\n${prefixList(subreddits, 'subreddit').join('\n')}\n\nUsers:\n${prefixList(users, 'user').join('\n')}`;
  const blob = new Blob([txt], {type: 'text/plain'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.style.display = 'none';
  a.href = url;
  a.download = 'uncanny-reddit-tales-list.txt';
  document.body.appendChild(a);
  a.click();
  setTimeout(()=>{ document.body.removeChild(a); URL.revokeObjectURL(url); }, 1000);
  showMsg('Your list was exported as a .txt file!');
};

document.getElementById('urt-sort-subs').onchange = function() { refreshTextAreas(); };
document.getElementById('urt-sort-users').onchange = function() { refreshTextAreas(); };

document.getElementById('urt-subreddits').onblur = () => saveBox('subreddits');
document.getElementById('urt-users').onblur = () => saveBox('users');

document.getElementById('urt-file').onchange = function(evt) {
  const file = evt.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function(e) {
    document.getElementById('urt-import').value = e.target.result;
    document.getElementById('urt-file').value = '';
  };
  reader.readAsText(file);
};

document.getElementById('urt-random-story').onclick = async function() {
  const { subreddits, users } = pickLists(); // ignores the search boxes
  const all = [...subreddits.map(s => `r/${s}`), ...users.map(u => `user/${u}/submitted`)];
  if (!all.length) return showMsg('Nothing to pick from. Check your list or "Pick from".');
  try {
    // Try up to 5 different entries until one has posts
    let chosen, posts = [];
    for (let i = 0; i < 5 && all.length && !posts.length; i++) {
      chosen = all.splice(Math.floor(Math.random() * all.length), 1)[0];
      const resp = await fetch(`https://www.reddit.com/${chosen}.json?limit=100`);
      if (resp.status === 429) return showMsg('Reddit rate limit hit. Wait a bit and retry.');
      const json = resp.ok ? await resp.json() : null; // null: private, banned or missing
      // Skip pinned posts only in subreddits; authors often pin their own best stories
      posts = (json?.data?.children || []).map(p => p.data)
        .filter(p => p.permalink && !(chosen.startsWith('r/') && (p.stickied || p.pinned)))
        // Skip official mod posts and announcement-type flairs
        .filter(p => p.distinguished !== 'moderator' &&
          !/\b(announcement|meta|mod post|update from mods|rules)\b/i.test(p.link_flair_text || ''));
      if (!posts.length && i < 4 && all.length) {
        showMsg(`Nothing to open in ${chosen}, skipping and trying another...`);
        await new Promise(done => setTimeout(done, 1500)); // time to read it
      }
    }
    if (!posts.length) return showMsg(`No posts found, last tried ${chosen}.`);
    // Prefer stories not opened recently (remembers the last 50)
    const recent = JSON.parse(localStorage.getItem('urt-recent') || '[]');
    const fresh = posts.filter(p => !recent.includes(p.permalink));
    const pool = fresh.length ? fresh : posts;
    const post = pool[Math.floor(Math.random() * pool.length)];
    localStorage.setItem('urt-recent', JSON.stringify([post.permalink, ...recent].slice(0, 50)));
    window.location.href = `https://www.reddit.com${post.permalink}`;
  } catch (e) {
    showMsg('Could not fetch a story. Check your connection.');
  }
};

document.getElementById('urt-random-link').onclick = function() {
  const { subreddits: subs, users } = pickLists(); // ignores the search boxes
  const all = [...subs.map(s=>({type:'subreddit',name:s})), ...users.map(u=>({type:'user',name:u}))];
  if (!all.length) return showMsg('Nothing to pick from. Check your list or "Pick from".');
  const chosen = all[Math.floor(Math.random()*all.length)];
  if (chosen.type === 'subreddit') {
    window.location.href = `https://www.reddit.com/r/${chosen.name}`;
  } else {
    window.location.href = `https://www.reddit.com/user/${chosen.name}`;
  }
};

// --- Modal Show/Hide circle button ---
const circleBtn = document.createElement('div');
circleBtn.id = 'urt-circle-btn';
circleBtn.title = 'Uncanny Reddit Tales';
circleBtn.innerHTML = `<img src="https://raw.githubusercontent.com/Myst1cX/uncanny-reddit-tales/main/Readdit.png"
    style="width:100%;height:100%;object-fit:contain;display:block;" />`;
document.body.appendChild(circleBtn);

circleBtn.onclick = () => {
  const modal = document.getElementById('urt-modal');
  if (modal.style.display === 'flex') {
    modal.style.display = 'none';
  } else {
    modal.style.display = 'flex';
    refreshTextAreas();
    document.getElementById('urt-msg').style.display = 'none';
  }
};

document.getElementById('urt-close').onclick = function() {
  document.getElementById('urt-modal').style.display = 'none';
};

// --- Floating, Draggable Modal with bounds ---
// Move the box itself; #urt-modal covers the whole screen, so it can't move
document.getElementById('urt-modal-container').onpointerdown = function(e) {
  if (!e.target.closest('#urt-title-row') || e.target.closest('button')) return;
  const box = this;
  const rect = box.getBoundingClientRect();
  const dx = e.clientX - rect.left, dy = e.clientY - rect.top;
  Object.assign(box.style, { position: 'fixed', width: rect.width + 'px', left: rect.left + 'px', top: rect.top + 'px' });
  document.body.style.userSelect = 'none';
  document.onpointermove = ev => {
    box.style.left = Math.max(0, Math.min(window.innerWidth - rect.width, ev.clientX - dx)) + 'px';
    box.style.top = Math.max(0, Math.min(window.innerHeight - rect.height, ev.clientY - dy)) + 'px';
  };
  document.onpointerup = document.onpointercancel = () => {
    document.onpointermove = document.onpointerup = document.onpointercancel = null;
    document.body.style.userSelect = '';
  };
};

refreshTextAreas();

})();
