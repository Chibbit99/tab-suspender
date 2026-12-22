const DEFAULTS = { enabled: true, idleMinutes: 30, skipAudible: true, skipPinned: true, skipActive: true, allowlist: [] };
const KEY = 'suspendedTabs';

async function settings() { return { ...DEFAULTS, ...(await chrome.storage.sync.get(DEFAULTS)) }; }
async function records() { return (await chrome.storage.local.get(KEY))[KEY] || {}; }
async function saveRecords(value) { await chrome.storage.local.set({ [KEY]: value }); }
function canSuspendUrl(url) { return !!url && !url.startsWith('chrome://') && !url.startsWith('chrome-extension://') && !url.startsWith('devtools://'); }
function matchesException(url, list) {
  try { const host = new URL(url).hostname.toLowerCase(); return list.some(entry => { const rule = entry.trim().toLowerCase().replace(/^\*\./, ''); return rule && (host === rule || host.endsWith('.' + rule)); }); }
  catch { return false; }
}
async function suspendTab(tab, options = {}) {
  if (!tab?.id || !canSuspendUrl(tab.url) || tab.url.includes('/suspended.html?tabId=')) return false;
  const cfg = await settings();
  if (!options.force && ((cfg.skipPinned && tab.pinned) || (cfg.skipAudible && tab.audible) || (cfg.skipActive && tab.active) || matchesException(tab.url, cfg.allowlist))) return false;
  const all = await records();
  all[tab.id] = { url: tab.url, title: tab.title || '', favIconUrl: tab.favIconUrl || '', suspendedAt: Date.now() };
  await saveRecords(all);
  await chrome.tabs.update(tab.id, { url: chrome.runtime.getURL(`suspended.html?tabId=${tab.id}`) });
  return true;
}
async function restoreTab(id) {
  const all = await records(); const item = all[id]; if (!item) return false;
  delete all[id]; await saveRecords(all);
  try { await chrome.tabs.update(Number(id), { url: item.url, active: true }); return true; }
  catch { return false; }
}
async function suspendHighlighted(clickedTab) {
  const tabs = await chrome.tabs.query({ currentWindow: true });
  const selected = tabs.filter(t => t.highlighted && t.id !== clickedTab?.id);
  const targets = clickedTab && selected.length ? [...selected, clickedTab] : [clickedTab];
  for (const tab of targets) await suspendTab(tab);
}
chrome.runtime.onInstalled.addListener(async () => {
  await chrome.storage.sync.set({ ...(await settings()) });
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({ id: 'suspend-tab', title: 'Suspend this tab', contexts: ['tab'] });
    chrome.contextMenus.create({ id: 'suspend-selected', title: 'Suspend selected tabs', contexts: ['tab'] });
  });
  chrome.alarms.create('auto-suspend', { periodInMinutes: 1 });
});
chrome.runtime.onStartup.addListener(() => chrome.alarms.create('auto-suspend', { periodInMinutes: 1 }));
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === 'suspend-tab') await suspendTab(tab);
  if (info.menuItemId === 'suspend-selected') await suspendHighlighted(tab);
});
chrome.alarms.onAlarm.addListener(async alarm => {
  if (alarm.name !== 'auto-suspend') return;
  const cfg = await settings(); if (!cfg.enabled || !cfg.idleMinutes) return;
  const tabs = await chrome.tabs.query({}); const now = Date.now();
  for (const tab of tabs) {
    if (!tab.id || tab.active || tab.pinned || tab.audible || !canSuspendUrl(tab.url) || matchesException(tab.url, cfg.allowlist)) continue;
    const last = tab.lastAccessed || now;
    if (now - last >= cfg.idleMinutes * 60000) await suspendTab(tab);
  }
});
chrome.tabs.onRemoved.addListener(async id => { const all = await records(); delete all[id]; await saveRecords(all); });
chrome.runtime.onMessage.addListener((msg, _sender, respond) => {
  (async () => {
    if (msg?.type === 'restore') respond({ ok: await restoreTab(msg.tabId) });
    else if (msg?.type === 'suspend') respond({ ok: await suspendTab(await chrome.tabs.get(msg.tabId), { force: !!msg.force }) });
    else if (msg?.type === 'get-suspended') respond({ item: (await records())[msg.tabId] || null });
    else if (msg?.type === 'suspend-others') {
      const tabs = await chrome.tabs.query({}); let count = 0;
      for (const tab of tabs) if (!tab.active && await suspendTab(tab, { force: true })) count++;
      respond({ count });
    } else if (msg?.type === 'restore-all') {
      const all = await records(); let count = 0;
      for (const id of Object.keys(all)) if (await restoreTab(id)) count++;
      respond({ count });
    }
  })(); return true;
});
