import { upsertBookmarkFromPage } from './storage/bookmarkActions';
import { updateState } from './storage/chromeStorage';

async function setTemporaryBadge(text: string): Promise<void> {
  await chrome.action.setBadgeText({ text });
  window.setTimeout(() => {
    void chrome.action.setBadgeText({ text: '' });
  }, 1200);
}

chrome.action.onClicked.addListener(async (tab) => {
  if (
    !tab.url ||
    tab.url.startsWith('chrome://') ||
    tab.url.startsWith('edge://')
  ) {
    await setTemporaryBadge('Nope');
    return;
  }

  try {
    await updateState((state) =>
      upsertBookmarkFromPage(state, {
        title: tab.title,
        url: tab.url as string,
        favIconUrl: tab.favIconUrl,
      }),
    );
    await setTemporaryBadge('Saved');
  } catch {
    await setTemporaryBadge('Error');
  }
});
