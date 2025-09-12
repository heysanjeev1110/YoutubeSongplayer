const SETS = {
  spiritual: [
    { name: "Spiritual #1", url: "https://www.youtube.com/watch?v=R9s2n3a3V9M&list=RDR9s2n3a3V9M&start_radio=1" },
    { name: "Spiritual #2", url: "https://www.youtube.com/watch?v=Qt2LXuzFKko&list=RDQt2LXuzFKko&start_radio=1" },
    { name: "Spiritual #3", url: "https://www.youtube.com/watch?v=eTEiDoDZp4w" },
    { name: "Spiritual #4", url: "https://www.youtube.com/watch?v=tBgNpc39FJk&list=RDtBgNpc39FJk&start_radio=1" },
    { name: "Spiritual #5", url: "https://www.youtube.com/watch?v=mY1CWAo8GOo&list=RDmY1CWAo8GOo&start_radio=1" },
    { name: "Spiritual #6", url: "https://www.youtube.com/watch?v=X9W_vZTdmT4&list=RDX9W_vZTdmT4&start_radio=1" }
  ],
  kishore: [
    { name: "Kishore #1", url: "https://www.youtube.com/watch?v=c_my5B15ENU&list=RDc_my5B15ENU&start_radio=1" },
    { name: "Kishore #2", url: "https://www.youtube.com/watch?v=rBqmGVp_XKw&list=RDrBqmGVp_XKw&start_radio=1" },
    { name: "Kishore #3 (Playlist)", url: "https://www.youtube.com/watch?v=j7TM2ccOGbU&list=PLUOEf-vLOCSkxWY5z9cjS4OT3oZ9D8suk" },
    { name: "Kishore #4", url: "https://www.youtube.com/watch?v=x50-kXC54yU&list=RDx50-kXC54yU&start_radio=1" },
    { name: "Kishore #5", url: "https://www.youtube.com/watch?v=5VexNID24A4&list=RD5VexNID24A4&start_radio=1" },
    { name: "Kishore #6", url: "https://www.youtube.com/watch?v=kJIidWqWjUs&list=RDkJIidWqWjUs&start_radio=1" }
  ],
  rock: [
    { name: "Rock #1", url: "https://www.youtube.com/watch?v=NV9Wc0bxeVo&list=RDNV9Wc0bxeVo&start_radio=1" },
    { name: "Rock #2 (Playlist)", url: "https://www.youtube.com/watch?v=lDK9QqIzhwk&list=PLVQ7g3e6O27cH8KG9mktLWH8zcqiwTntP" },
    { name: "Rock #3", url: "https://www.youtube.com/watch?v=vx2u5uUu3DE&list=RDvx2u5uUu3DE&start_radio=1" }
  ],
  romance: [
    { name: "Hindi Romance #1 (Playlist)", url: "https://www.youtube.com/watch?v=atVof3pjT-I&list=PL9bw4S5ePsEGpT9PdWJYN8joMa2eWAxJf" },
    { name: "Hindi Romance #2", url: "https://www.youtube.com/watch?v=zeVWTY31Vn8&list=RDzeVWTY31Vn8&start_radio=1" },
    { name: "Hindi Romance #3", url: "https://www.youtube.com/watch?v=SI3cjQISDqs&list=RDSI3cjQISDqs&start_radio=1" }
  ]
};

const $ = sel => document.querySelector(sel);

function getISTNow() {
  const now = new Date();
  // IST is UTC+5:30
  const utc = now.getTime() + (now.getTimezoneOffset() * 60000);
  const ist = new Date(utc + (3600000 * 5.5));
  return ist;
}

function getDefaultSlot(hour) {
  if (hour >= 4 && hour < 8) return "spiritual";
  if (hour >= 8 && hour < 12) return "kishore";
  if (hour >= 12 && hour < 16) return "rock";
  if (hour >= 16 && hour < 24) return "romance";
  return "spiritual";
}

function getSongSet(category) {
  if (category === "spiritual") return SETS.spiritual;
  if (category === "kishore") return SETS.kishore;
  if (category === "rock") return SETS.rock;
  if (category === "romance") return SETS.romance;
  return SETS.spiritual;
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function saveOverride(start, end, category) {
  chrome.storage.local.set({ override: { start, end, category } });
}

function clearOverride() {
  chrome.storage.local.remove("override");
}

function getOverride(cb) {
  chrome.storage.local.get("override", (data) => {
    cb(data.override);
  });
}

function playSong(category) {
  const set = getSongSet(category);
  const song = pickRandom(set);
  chrome.runtime.sendMessage({ type: "playNow", forceUrl: song.url, durationMinutes: 60 }, (resp) => {
    if (resp?.ok) {
      $("#status").textContent = `Playing: ${song.name}`;
    } else {
      $("#status").textContent = "Failed to play song.";
    }
  });
}

function getCurrentCategory(cb) {
  getOverride((override) => {
    if (override) {
      const now = getISTNow();
      const nowStr = now.toTimeString().slice(0,5);
      if (nowStr >= override.start && nowStr < override.end) {
        cb(override.category);
        return;
      }
    }
    const now = getISTNow();
    cb(getDefaultSlot(now.getHours()));
  });
}

document.addEventListener("DOMContentLoaded", () => {
  // Set default values
  getOverride((override) => {
    if (override) {
      $("#startTime").value = override.start;
      $("#endTime").value = override.end;
      $("#category").value = override.category;
    }
  });

  $("#saveOverride").addEventListener("click", () => {
    const start = $("#startTime").value;
    const end = $("#endTime").value;
    const category = $("#category").value;
    if (start && end && category) {
      saveOverride(start, end, category);
      $("#status").textContent = `Override saved: ${category} from ${start} to ${end}`;
    } else {
      $("#status").textContent = "Please select all fields.";
    }
  });

  $("#clearOverride").addEventListener("click", () => {
    clearOverride();
    $("#status").textContent = "Override cleared.";
  });

  $("#playButton").addEventListener("click", () => {
    getCurrentCategory((category) => {
      playSong(category);
    });
  });
});