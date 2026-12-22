# Tab Tuck

A lightweight Manifest V3 Chrome extension for suspending tabs and restoring them on demand.

## Install
1. Open `chrome://extensions` in Chrome.
2. Enable **Developer mode**.
3. Choose **Load unpacked** and select this folder.

## Use
- Right-click a tab and choose **Suspend this tab**. If multiple tabs are selected with Ctrl/Cmd-click or Shift-click, use **Suspend selected tabs** to suspend them together.
- Open the extension popup for **Suspend all other tabs** and **Unsuspend all tabs**.
- Open **Settings** from the popup to choose an inactivity timeout, toggle automatic suspension, and configure exceptions for audio, pinned tabs, the active tab, and domains.

Suspended pages reload from their original URL when restored. Auto-suspension skips the active, pinned, audible, and allowlisted tabs.
