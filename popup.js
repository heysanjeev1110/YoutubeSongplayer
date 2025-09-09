const SETS = {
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
  hindiRomance: [
    { name: "Hindi Romance #1 (Playlist)", url: "https://www.youtube.com/watch?v=atVof3pjT-I&list=PL9bw4S5ePsEGpT9PdWJYN8joMa2eWAxJf" },
    { name: "Hindi Romance #2", url: "https://www.youtube.com/watch?v=zeVWTY31Vn8&list=RDzeVWTY31Vn8&start_radio=1" },
    { name: "Hindi Romance #3", url: "https://www.youtube.com/watch?v=SI3cjQISDqs&list=RDSI3cjQISDqs&start_radio=1" }
  ]
};

const $ = sel => document.querySelector(sel);

function fmtIST(h, m) {
  const hh = String(h).padStart(2, "0");
  const mm = String(m).padStart(2, "0");
  return `${hh}:${mm}`;
}

function slotLabel(slot) {
  if (slot === "spiritual") return "04:00–08:00 (Spiritual)";
  if (slot === "kishore") return "08:00–12:00 (Kishore)";
  return "12:00–23:59 (Rock or Hindi Romance)";
}

function fillSelect(el, items) {
  el.innerHTML = `<option value="">(Pick one or leave blank for random)</option>`;
  items.forEach(item => {
    const opt = document.createElement("option");
    opt.value = item.url;
    opt.textContent = item.name;
    el.appendChild(opt);
  });
}

function refreshUI() {
  chrome.runtime.sendMessage({ type: "getState" }, (resp) => {
    if (!resp?.ok && !resp?.state) return;

    const { slot, ist } = resp;
    $("#istTime").textContent = fmtIST(ist.hour, ist.minute);
    $("#slotName").textContent = slotLabel(slot);

    // Sections visibility
    $("#kishoreSection").style.display = slot === "kishore" ? "block" : "none";
    $("#postNoonSection").style.display = slot === "postNoon" ? "block" : "none";

    // Populate selects
    if ($("#kishoreSelect").children.length === 0) fillSelect($("#kishoreSelect"), SETS.kishore);

    const group = document.querySelector('input[name="postNoonGroup"]:checked')?.value || "rock";
    fillSelect($("#postNoonSelect"), SETS[group]);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  refreshUI();

  // Update post-noon dropdown when radio changes
  document.querySelectorAll('input[name="postNoonGroup"]').forEach(r => {
    r.addEventListener("change", () => {
      const group = document.querySelector('input[name="postNoonGroup"]:checked')?.value || "rock";
      fillSelect($("#postNoonSelect"), SETS[group]);
    });
  });

  $("#playBtn").addEventListener("click", () => {
    const durationMinutes = parseInt($("#duration").value || "60", 10);

    const payload = { type: "playNow", durationMinutes };

    // Optional selections
    const kishoreUrl = $("#kishoreSelect").value || null;
    if (kishoreUrl) payload.kishoreChoice = kishoreUrl;

    const postChoice = document.querySelector('input[name="postNoonGroup"]:checked')?.value || "rock";
    payload.postNoonChoice = postChoice;

    const postUrl = $("#postNoonSelect").value || null;
    if (postUrl) payload.postNoonUrl = postUrl;

    chrome.runtime.sendMessage(payload, (resp) => {
      if (resp?.ok) window.close();
    });
  });

  $("#stopBtn").addEventListener("click", () => {
    chrome.runtime.sendMessage({ type: "stop" }, () => window.close());
  });
});