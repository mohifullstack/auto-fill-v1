chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type !== "FILL_ACTIVE_TAB") return;
  const record = message.payload as Record<string, unknown>;

  chrome.tabs.query({ active: true, currentWindow: true }).then(async (tabs) => {
    const tab = tabs[0];
    if (!tab?.id || !tab.url || /^(chrome|edge|about|chrome-extension):\/\//i.test(tab.url)) {
      sendResponse({ ok: false, error: "This page does not allow autofill." });
      return;
    }
    try {
      const frameResults = await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: true },
        func: () => true,
      });
      const frameIds = Array.from(new Set(
        frameResults
          .map((frame) => frame.frameId)
          .filter((frameId): frameId is number => typeof frameId === "number"),
      ));
      const filled = await Promise.all(frameIds.map(async (frameId) => {
        try {
          const result = await chrome.tabs.sendMessage(
            tab.id!,
            { type: "AUTOFILL_RECORD", record },
            { frameId },
          ) as { count?: number } | undefined;
          if (!result || typeof result.count !== "number") {
            return { reachable: false, count: 0 };
          }
          return { reachable: true, count: result.count };
        } catch {
          return { reachable: false, count: 0 };
        }
      }));
      const reachable = filled.filter((frame) => frame.reachable);
      if (!reachable.length) {
        sendResponse({
          ok: false,
          error: "Could not reach any page frames. Reload the page and try again.",
        });
        return;
      }
      sendResponse({
        ok: true,
        count: reachable.reduce((sum, frame) => sum + frame.count, 0),
        frames: reachable.length,
        failedFrames: filled.length - reachable.length,
      });
    } catch (error) {
      sendResponse({
        ok: false,
        error: error instanceof Error ? error.message : "Could not access the page frames.",
      });
    }
  }).catch((error: unknown) => {
    sendResponse({
      ok: false,
      error: error instanceof Error ? error.message : "Could not access the active tab.",
    });
  });
  return true;
});
