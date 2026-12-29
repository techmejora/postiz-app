const baseInput = document.getElementById('base');

chrome.storage.local.get(['base'], (stored) => {
  baseInput.value = stored.base || 'http://localhost:4200';
});

function baseUrl() {
  const value = baseInput.value.replace(/\/$/, '');
  chrome.storage.local.set({ base: value });
  return value;
}

document.getElementById('open').onclick = () => {
  chrome.tabs.create({ url: `${baseUrl()}/launches` });
};

document.getElementById('send').onclick = () => {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs[0] || {};
    const url = new URL(`${baseUrl()}/launches`);
    if (tab.url) url.searchParams.set('shareUrl', tab.url);
    if (tab.title) url.searchParams.set('shareTitle', tab.title);
    chrome.tabs.create({ url: url.toString() });
  });
};
