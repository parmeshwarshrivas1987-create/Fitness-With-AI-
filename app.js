
const $ = id => document.getElementById(id);

let workouts = JSON.parse(localStorage.getItem("workouts") || "[]");
let runs = JSON.parse(localStorage.getItem("runs") || "[]");
let foods = JSON.parse(localStorage.getItem("foods") || "[]");
let water = Number(localStorage.getItem("water") || 0);

let language = "en";
let watchId = null;
let lastPosition = null;
let distance = 0;

const translations = {
  en: {
    welcome: "YOUR PERSONAL FITNESS COMPANION",
    subtitle: "Your daily fitness dashboard",
    workoutLabel: "Workouts",
    waterLabel: "Water Glasses",
    runLabel: "Running KM",
    homeTitle: "Your Fitness Dashboard",
    homeText: "Build healthy habits at your own pace.",
    workoutTitle: "Workout Planner",
    runningTitle: "Running Tracker",
    foodTitle: "Nutrition Diary"
  },
  hi: {
    welcome: "आपका निजी फिटनेस साथी",
    subtitle: "आपका दैनिक फिटनेस डैशबोर्ड",
    workoutLabel: "वर्कआउट",
    waterLabel: "पानी के गिलास",
    runLabel: "दौड़ की दूरी",
    homeTitle: "आपका फिटनेस डैशबोर्ड",
    homeText: "अपनी गति से अच्छी आदतें बनाएँ।",
    workoutTitle: "वर्कआउट प्लानर",
    runningTitle: "रनिंग ट्रैकर",
    foodTitle: "पोषण डायरी"
  }
};

function saveData() {
  localStorage.setItem("workouts", JSON.stringify(workouts));
  localStorage.setItem("runs", JSON.stringify(runs));
  localStorage.setItem("foods", JSON.stringify(foods));
  localStorage.setItem("water", water);
}

function render() {
  $("workoutCount").textContent = workouts.length;
  $("waterCount").textContent = water + "/8";
  $("waterDisplay").textContent = water + " / 8";
  $("runCount").textContent = runs.reduce((sum, r) => sum + r, 0).toFixed(2);

  $("workoutList").innerHTML = workouts.map(w =>
    `<div class="entry">${escapeHTML(w.name)} — ${w.sets} Sets × ${w.reps} Reps</div>`
  ).join("");

  $("foodList").innerHTML = foods.map(f =>
    `<div class="entry">${escapeHTML(f.name)} — ${escapeHTML(f.type)}</div>`
  ).join("");

  $("runList").innerHTML = runs.map(r =>
    `<div class="entry">${r.toFixed(2)} km</div>`
  ).join("");
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

$("workoutForm").addEventListener("submit", e => {
  e.preventDefault();

  workouts.unshift({
    name: $("exercise").value.trim(),
    sets: $("sets").value,
    reps: $("reps").value
  });

  saveData();
  $("workoutForm").reset();
  render();
});

$("foodForm").addEventListener("submit", e => {
  e.preventDefault();

  foods.unshift({
    name: $("food").value.trim(),
    type: $("mealType").value
  });

  saveData();
  $("foodForm").reset();
  render();
});

$("addWater").onclick = () => {
  water = Math.min(30, water + 1);
  saveData();
  render();
};

$("resetWater").onclick = () => {
  water = 0;
  saveData();
  render();
};

function calculateDistance(a, b) {
  const R = 6371000;
  const rad = x => x * Math.PI / 180;

  const dLat = rad(b.latitude - a.latitude);
  const dLon = rad(b.longitude - a.longitude);

  const x = Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) *
    Math.cos(rad(b.latitude)) *
    Math.sin(dLon / 2) ** 2;

  return 2 * R * Math.asin(Math.sqrt(x));
}

$("startRun").onclick = () => {
  if (!navigator.geolocation) {
    $("gpsStatus").textContent = "GPS not supported.";
    return;
  }

  if (watchId !== null) return;

  lastPosition = null;
  distance = 0;

  $("distance").textContent = "0.00 km";
  $("gpsStatus").textContent = "Waiting for GPS...";

  watchId = navigator.geolocation.watchPosition(
    position => {
      const current = position.coords;

      if (lastPosition) {
        const gap = calculateDistance(lastPosition, current);

        if (gap < 100 && gap > 0) {
          distance += gap;
        }
      }

      lastPosition = current;
      $("distance").textContent = (distance / 1000).toFixed(2) + " km";
      $("gpsStatus").textContent = "GPS tracking active.";
    },
    error => {
      $("gpsStatus").textContent = "GPS unavailable. Check location permission.";
    },
    {
      enableHighAccuracy: true,
      maximumAge: 1000,
      timeout: 15000
    }
  );
};

$("stopRun").onclick = () => {
  if (watchId !== null) {
    navigator.geolocation.clearWatch(watchId);
    watchId = null;
  }

  if (distance > 0) {
    runs.unshift(distance / 1000);
    saveData();
  }

  lastPosition = null;
  distance = 0;
  $("distance").textContent = "0.00 km";
  $("gpsStatus").textContent = "Run saved.";
  render();
};

$("language").onclick = () => {
  language = language === "en" ? "hi" : "en";

  Object.keys(translations[language]).forEach(key => {
    const element = $(key);
    if (element) element.textContent = translations[language][key];
  });

  $("language").textContent = language === "en" ? "हिंदी" : "English";
};

const tips = {
  workout: "Start comfortably, learn correct exercise form and allow recovery time.",
  running: "Begin at an easy pace. Stop if you feel unwell.",
  food: "Enjoy varied meals with vegetables, fruits, grains and protein sources.",
  rest: "Sleep and recovery are important parts of staying active."
};

const hindiTips = {
  workout: "आरामदायक शुरुआत करें, सही तरीके से व्यायाम सीखें और शरीर को आराम दें।",
  running: "धीमी और सहज गति से शुरुआत करें। अस्वस्थ महसूस हो तो रुकें।",
  food: "विविध भोजन करें जिसमें फल, सब्जियाँ, अनाज और प्रोटीन के स्रोत हों।",
  rest: "नींद और आराम सक्रिय रहने का जरूरी हिस्सा हैं।"
};

document.querySelectorAll("[data-tip]").forEach(button => {
  button.onclick = () => {
    const key = button.dataset.tip;
    $("coachMessage").textContent =
      language === "hi" ? hindiTips[key] : tips[key];
  };
});

render();
