const status = document.getElementById('status');
function run(type) { status.textContent = 'Working…'; chrome.runtime.sendMessage({ type }, result => { status.textContent = chrome.runtime.lastError ? 'Could not complete that action.' : type === 'suspend-others' ? `${result?.count || 0} tab(s) tucked away.` : `${result?.count || 0} tab(s) restored.`; }); }
document.getElementById('suspend').addEventListener('click', () => run('suspend-others'));
document.getElementById('restore').addEventListener('click', () => run('restore-all'));
document.getElementById('settings').addEventListener('click', () => chrome.runtime.openOptionsPage());
