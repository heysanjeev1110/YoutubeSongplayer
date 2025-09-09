// --- IST helper ---
function nowInIST() {
  // Get an object { hour: 0-23, minute: 0-59 } in IST
  const dtf = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour12: false,
    hour: "2-digit",
    minute: "2-digit"
  });
  const parts = dtf.formatToParts(new Date());
  const hour = parseInt(parts.find(p => p.type === "hour").value, 10);
  const minute = parseInt(parts.find(p => p.type === "minute").value, 10);
  return { hour, minute };
}

// --- URL sets provided by you ---
const SETS = {
  spiritual: [
    "https://www.youtube.com/watch?v=eTEiDoDZp4w",
    "https://www.youtube.com/watch?v=2KifUDUPJpM&list=RD2KifUDUPJpM&start_radio=1",
    "https://www.youtube.com/watch?v=tBgNpc39FJk&list=RDtBgNpc39FJk&start_radio=1",
    "https://www.youtube.com/watch?v=mY1CWAo8GOo&list=RDmY1CWAo8GOo&start_radio=1",
    "https://www.youtube.com/watch?v=X9W_vZTdmT4&list=RDX9W_vZTdmT4&start_radio=1"
  ],
  kishore: [
    "https://www.youtube.com/watch?v=c_my5B15ENU&list=RDc_my5B15ENU&start_radio=1",
    "https://www.youtube.com/watch?v=rBqmGVp_XKw&list=RDrBqmGVp_XKw&start_radio=1",
    "https://www.youtube.com/watch?v=j7TM2ccOGbU&list=PLUOEf-vLOCSkxWY5z9cjS4OT3oZ9D8suk",
    "https://www.youtube.com/watch?v=x50-kXC54yU&list=RDx50-kXC54yU&start_radio=1",
    "https://www.youtube.com/watch?v=5VexNID24A4&list=RD5VexNID24A4&start_radio=1",
    "https://www.youtube.com/watch?v=kJIidWqWjUs&list=RDkJIidWqWjUs&start_radio=1"
  ],
  rock: [
    "https://www.youtube.com/watch?v=NV9Wc0bxeVo&list=RDNV9Wc0bxeVo&start_radio=1",
    "https://www.youtube.com/watch?v=lDK9QqIzhwk&list=PLVQ7g3e6O27cH8KG9mktLWH8zcqiwTntP",
    "https://www.youtube.com/watch?v=vx2u5uUu3DE&list=RDvx2u5uUu3DE&start_radio=1"
  ],
  hindiRomance: [
    "https://www.youtube.com/watch?v=atVof3pjT-I&list=PL9bw4S5ePsEGpT9PdWJYN8joMa2eWAxJf",
    "https://www.youtube.com/watch?v=zeVWTY31Vn8&list=RDzeVWTY31Vn8&start_radio=1",
    "https://www.youtube.com/watch?v=SI3cjQISDqs&list=RDSI3cjQISDqs&start_radio=1"
  ]
};

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function currentSlotIST() {
  const { hour } = nowInIST();
  // Morning 04:00–07:59 — Spiritual
  if (hour >= 4 && hour < 8) return "spiritual";
  // 08:00–11:59 — Kishore (user-selectable item within the set)
  if (hour >= 8 && hour < 12) return "kishore";
  // 12:00 onwards — Rock or Hindi Romance (user can choose which)
  return "postNoon"; // handled by popup preference: "rock" OR "hindiRomance"
}

// Keep track of the playback tab and alarm
async function getState() {
  const { musicState = {} } = await chrome.storage.local.get("musicState");
  return musicState;
}

async function setState(patch) {
  const cur = await getState();
  const next = { ...cur, ...patch };
  await chrome.storage.local.set({ musicState: next });
  return next;
}

async function openOrUpdateYouTube(url) {
  const autoplayUrl = url.includes("autoplay=1") ? url : (url + (url.includes("?") ? "&" : "?") + "autoplay=1&mute=1");
  const state = await getState();

  if (state.tabId) {
    try {
      await chrome.tabs.update(state.tabId, { url: autoplayUrl, active: true });
      return state.tabId;
    } catch {
      // If tab no longer exists, create new
    }
  }

  const tab = await chrome.tabs.create({ url: autoplayUrl, active: true }); // user click triggers gesture
  await setState({ tabId: tab.id });
  return tab.id;
}

async function scheduleStop(minutes) {
  // Clear old alarm and set a new one
  await chrome.alarms.clear("stopPlayback");
  const when = Date.now() + minutes * 60 * 1000;
  await chrome.alarms.create("stopPlayback", { when });
  await setState({ stopAt: when });
}

async function stopPlayback() {
  const state = await getState();
  if (state.tabId) {
    try { await chrome.tabs.remove(state.tabId); } catch {}
  }
  await chrome.alarms.clear("stopPlayback");
  await setState({ tabId: null, stopAt: null, playing: false });
}

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === "stopPlayback") {
    await stopPlayback();
  }
});

// Messages from popup
chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    if (msg.type === "getState") {
      const state = await getState();
      sendResponse({ ok: true, state, slot: currentSlotIST(), ist: nowInIST() });
    }

    if (msg.type === "playNow") {
      const slot = currentSlotIST();
      const { durationMinutes, forceUrl, postNoonChoice } = msg;

      let url;

      if (forceUrl) {
        url = forceUrl;
      } else if (slot === "spiritual") {
        url = pickRandom(SETS.spiritual);
      } else if (slot === "kishore") {
        // default to random if none chosen
        url = msg.kishoreChoice || pickRandom(SETS.kishore);
      } else {
        // postNoon: choose between rock or hindiRomance
        const bucket = postNoonChoice === "hindiRomance" ? SETS.hindiRomance : SETS.rock;
        url = msg.postNoonUrl || pickRandom(bucket);
      }

      const tabId = await openOrUpdateYouTube(url);

      // try to unmute after navigation (user clicked "Play Now" => gesture)
      try {
        await chrome.scripting.executeScript({
          target: { tabId },
          func: () => {
            const tryUnmute = () => {
              const v = document.querySelector("video");
              if (v) {
                v.muted = false;
                v.volume = 1;
                v.play().catch(() => {});
              }
              const btn = document.querySelector(".ytp-mute-button");
              if (btn && btn.getAttribute("aria-label")?.toLowerCase().includes("unmute")) {
                btn.click();
              }
            };
            setTimeout(tryUnmute, 800);
          }
        });
      } catch {}

      await scheduleStop(durationMinutes || 60);
      await setState({ playing: true, lastUrl: url });

      sendResponse({ ok: true });
    }

    if (msg.type === "stop") {
      await stopPlayback();
      sendResponse({ ok: true });
    }
  })();

  // indicate async response
  return true;
});