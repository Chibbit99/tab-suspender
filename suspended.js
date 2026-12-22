const params = new URLSearchParams(location.search); const tabId = Number(params.get('tabId'));
chrome.runtime.sendMessage({ type: 'get-suspended', tabId }, result => { const item = result?.item; if (item) { document.getElementById('title').textContent = item.title || 'This tab is tucked away'; try { document.getElementById('description').textContent = new URL(item.url).hostname + ' is suspended to free up memory.'; } catch {} } });
document.getElementById('restore').addEventListener('click', () => chrome.runtime.sendMessage({ type: 'restore', tabId }));
