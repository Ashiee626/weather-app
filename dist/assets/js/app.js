const els = {
  searchForm: document.getElementById("searchForm"),
  cityInput: document.getElementById("cityInput"),
  currentCard: document.getElementById("currentCard"),
  forecastList: document.getElementById("forecastList"),
  updatedAt: document.getElementById("updatedAt"),
  locationBtn: document.getElementById("locationBtn"),
  unitToggle: document.getElementById("unitToggle"),
  themeToggle: document.getElementById("themeToggle"),
  themeIcon: document.getElementById("themeIcon"),
  localTime: document.getElementById("localTime"),
  savedCity: document.getElementById("savedCity"),
  weatherTip: document.getElementById("weatherTip"),
  recentWrap: document.getElementById("recentWrap"),
  toast: document.getElementById("toast")
};

const WEATHER_ENDPOINT = "/.netlify/functions/weather";

const state = {
  unit: localStorage.getItem("skycast-unit") || "C",
  recent: JSON.parse(localStorage.getItem("skycast-recent") || "[]"),
  lastWeather: null,
  clockTimer: null
};

function init() {
  const savedTheme = localStorage.getItem("skycast-theme");
  if (savedTheme === "light") {
    document.body.classList.add("light-mode");
    els.themeIcon.textContent = "☀️";
  }

  renderRecentCities();
  tickGlobalClock();
  setInterval(tickGlobalClock, 1000);

  const lastCity = localStorage.getItem("skycast-last-city") || "Lucknow";
  els.cityInput.value = lastCity;
  fetchWeatherByCity(lastCity);
}

els.searchForm.addEventListener("submit", event => {
  event.preventDefault();
  const city = els.cityInput.value.trim();
  if (!city) return showToast("Please enter a city name.");
  fetchWeatherByCity(city);
});

els.locationBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    showToast("Geolocation is not supported in this browser.");
    return;
  }

  setLoading("Finding your location...");
  navigator.geolocation.getCurrentPosition(
    position => {
      const { latitude, longitude } = position.coords;
      fetchWeatherByCoords(latitude, longitude);
    },
    () => {
      setError("Location blocked", "Please allow location permission or search by city name.");
    },
    { enableHighAccuracy: true, timeout: 9000, maximumAge: 120000 }
  );
});

els.unitToggle.addEventListener("click", () => {
  state.unit = state.unit === "C" ? "F" : "C";
  localStorage.setItem("skycast-unit", state.unit);
  showToast(`Temperature changed to °${state.unit}`);
  if (state.lastWeather) renderWeather(state.lastWeather);
});

els.themeToggle.addEventListener("click", () => {
  document.body.classList.toggle("light-mode");
  const isLight = document.body.classList.contains("light-mode");
  localStorage.setItem("skycast-theme", isLight ? "light" : "dark");
  els.themeIcon.textContent = isLight ? "☀️" : "🌙";
});

async function fetchWeatherByCity(city) {
  setLoading(`Fetching weather for ${city}...`);
  try {
    const data = await getWeather(city);
    afterSuccessfulFetch(data);
  } catch (error) {
    handleWeatherError(error);
  }
}

async function fetchWeatherByCoords(lat, lon) {
  setLoading("Fetching weather for your location...");
  try {
    const data = await getWeather(`${lat},${lon}`);
    afterSuccessfulFetch(data);
  } catch (error) {
    handleWeatherError(error);
  }
}

async function getWeather(query) {
  const params = new URLSearchParams({ q: query });
  return requestJson(`${WEATHER_ENDPOINT}?${params.toString()}`);
}

async function requestJson(url) {
  let response;
  try {
    response = await fetch(url);
  } catch {
    throw new Error("Weather service is not reachable. On your PC, run it with Netlify Dev. After Netlify deployment, it will work through the serverless function.");
  }

  const data = await safeJson(response);

  if (!response.ok) {
    throw new Error(data?.error?.message || data?.message || "Unable to fetch weather data.");
  }

  return data;
}

async function safeJson(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function afterSuccessfulFetch(data) {
  state.lastWeather = data;

  const cityLabel = `${data.location.name}${data.location.country ? `, ${data.location.country}` : ""}`;
  els.cityInput.value = data.location.name || "";
  localStorage.setItem("skycast-last-city", data.location.name || "");
  els.savedCity.textContent = data.location.name || "None";
  addRecentCity(data.location.name);
  renderWeather(data);
  showToast(`Updated weather for ${cityLabel}`);
}

function renderWeather(data) {
  const { location, current, forecast } = data;
  const today = forecast?.forecastday?.[0];
  const condition = current.condition || {};
  const temp = getTemp(current.temp_c, current.temp_f);
  const feels = getTemp(current.feelslike_c, current.feelslike_f);
  const min = today?.day ? getTemp(today.day.mintemp_c, today.day.mintemp_f) : "--";
  const max = today?.day ? getTemp(today.day.maxtemp_c, today.day.maxtemp_f) : "--";
  const sunrise = today?.astro?.sunrise || "--";
  const sunset = today?.astro?.sunset || "--";
  const rainChance = today?.day?.daily_chance_of_rain ?? "--";

  els.currentCard.innerHTML = `
    <div class="current-top">
      <div>
        <p class="eyebrow">Current weather</p>
        <h2 class="location-name">${escapeHtml(location.name || "Unknown city")}</h2>
        <p class="weather-desc">${escapeHtml(location.region ? `${location.region}, ${location.country}` : location.country || "")}</p>
        <p class="weather-desc">${escapeHtml(condition.text || "Weather unavailable")}</p>
      </div>
      <div class="weather-icon-wrap">
        <img src="${safeIcon(condition.icon)}" alt="${escapeHtml(condition.text || "Weather icon")}" />
      </div>
    </div>

    <div class="temp-row">
      <div>
        <div class="temperature">${temp}°</div>
        <p class="feels-like">Feels like ${feels}°${state.unit}</p>
      </div>
      <div class="feels-like">${getComfortText(current.humidity, current.temp_c, condition.text)}</div>
    </div>

    <div class="detail-grid">
      ${detailTile("Humidity", `${current.humidity}%`)}
      ${detailTile("Wind", `${Math.round(current.wind_kph)} km/h`)}
      ${detailTile("Pressure", `${current.pressure_mb} mb`)}
      ${detailTile("Visibility", `${current.vis_km} km`)}
      ${detailTile("UV Index", current.uv ?? "--")}
      ${detailTile("Rain chance", `${rainChance}%`)}
      ${detailTile("Sunrise", sunrise)}
      ${detailTile("Sunset", sunset)}
      ${detailTile("Min temp", `${min}°${state.unit}`)}
      ${detailTile("Max temp", `${max}°${state.unit}`)}
    </div>
  `;

  els.updatedAt.textContent = current.last_updated
    ? `Updated ${formatDateTime(current.last_updated)}`
    : `Updated ${new Date().toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}`;

  els.weatherTip.textContent = createWeatherTip(current, today);
  startCityClock(location.tz_id, location.localtime_epoch);
  renderForecast(forecast);
}

function detailTile(label, value) {
  return `
    <div class="detail-tile">
      <span>${label}</span>
      <strong>${value}</strong>
    </div>
  `;
}

function renderForecast(forecast) {
  const forecastDays = forecast?.forecastday || [];

  if (!forecastDays.length) {
    els.forecastList.innerHTML = `<div class="error-box"><h2>No forecast found</h2><p>Try another city.</p></div>`;
    return;
  }

  els.forecastList.innerHTML = forecastDays.map(item => {
    const date = new Date(`${item.date}T12:00:00`);
    const condition = item.day?.condition || {};
    const min = getTemp(item.day.mintemp_c, item.day.mintemp_f);
    const max = getTemp(item.day.maxtemp_c, item.day.maxtemp_f);
    const rain = item.day.daily_chance_of_rain ?? 0;

    return `
      <article class="forecast-card">
        <div>
          <p class="forecast-day">${date.toLocaleDateString([], { weekday: "short" })}</p>
          <p class="forecast-date">${date.toLocaleDateString([], { month: "short", day: "numeric" })}</p>
        </div>
        <img src="${safeIcon(condition.icon)}" alt="${escapeHtml(condition.text || "Forecast icon")}" />
        <p class="forecast-temp">${min}° / ${max}°${state.unit}</p>
        <p class="forecast-desc">${escapeHtml(condition.text || "Forecast")}</p>
        <p class="forecast-desc">Rain ${rain}%</p>
      </article>
    `;
  }).join("");
}

function getTemp(celsius, fahrenheit) {
  const value = state.unit === "F" ? fahrenheit : celsius;
  return Number.isFinite(value) ? Math.round(value) : "--";
}

function safeIcon(iconUrl) {
  if (!iconUrl) return "https://cdn.weatherapi.com/weather/64x64/day/116.png";
  return iconUrl.startsWith("//") ? `https:${iconUrl}` : iconUrl;
}

function formatDateTime(value) {
  const date = new Date(String(value).replace(" ", "T"));
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString([], { dateStyle: "medium", timeStyle: "short" });
}

function startCityClock(timeZone, fallbackEpoch) {
  if (state.clockTimer) clearInterval(state.clockTimer);

  const tick = () => {
    try {
      els.localTime.textContent = new Intl.DateTimeFormat("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
        timeZone
      }).format(new Date());
    } catch {
      const fallbackDate = fallbackEpoch ? new Date(fallbackEpoch * 1000) : new Date();
      els.localTime.textContent = fallbackDate.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true
      });
    }
  };

  tick();
  state.clockTimer = setInterval(tick, 1000);
}

function tickGlobalClock() {
  if (!state.lastWeather) {
    els.localTime.textContent = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });
  }
}

function createWeatherTip(current, today) {
  const conditionText = String(current.condition?.text || "").toLowerCase();
  const temp = current.temp_c;
  const humidity = current.humidity;
  const windKph = current.wind_kph || 0;
  const rainChance = today?.day?.daily_chance_of_rain || 0;

  if (conditionText.includes("rain") || conditionText.includes("drizzle") || rainChance >= 65) return "Carry an umbrella and avoid waterlogged roads.";
  if (conditionText.includes("thunder")) return "Thunderstorm alert: stay indoors if possible.";
  if (temp >= 35) return "Hot day: drink water and avoid direct afternoon sun.";
  if (temp <= 10) return "Cold weather: wear layers before going outside.";
  if (humidity >= 80) return "High humidity: light clothes will feel more comfortable.";
  if (windKph >= 35) return "Windy conditions: secure loose items outdoors.";
  return "Looks manageable. Still check conditions before travelling.";
}

function getComfortText(humidity, temp, condition) {
  const text = String(condition || "").toLowerCase();
  if (text.includes("rain")) return "Rainy mood today 🌧️";
  if (text.includes("thunder")) return "Stormy weather ⚡";
  if (temp >= 35) return "Very hot outside 🔥";
  if (temp <= 12) return "Cold weather ❄️";
  if (humidity >= 80) return "Humid conditions 💧";
  return "Comfortable weather ✨";
}

function addRecentCity(city) {
  if (!city) return;
  state.recent = [city, ...state.recent.filter(item => item.toLowerCase() !== city.toLowerCase())].slice(0, 6);
  localStorage.setItem("skycast-recent", JSON.stringify(state.recent));
  renderRecentCities();
}

function renderRecentCities() {
  if (!state.recent.length) {
    els.recentWrap.innerHTML = "";
    return;
  }

  els.recentWrap.innerHTML = state.recent.map(city => `
    <button class="recent-chip" type="button" data-city="${escapeHtml(city)}">${escapeHtml(city)}</button>
  `).join("");

  els.recentWrap.querySelectorAll(".recent-chip").forEach(button => {
    button.addEventListener("click", () => fetchWeatherByCity(button.dataset.city));
  });
}

function setLoading(message) {
  els.currentCard.innerHTML = `
    <div class="loading-state">
      <div>
        <div class="loader"></div>
        <h2>${escapeHtml(message)}</h2>
      </div>
    </div>
  `;
  els.forecastList.innerHTML = `
    <div class="skeleton-card"></div>
    <div class="skeleton-card"></div>
    <div class="skeleton-card"></div>
    <div class="skeleton-card"></div>
    <div class="skeleton-card"></div>
  `;
}

function setError(title, message) {
  els.currentCard.innerHTML = `
    <div class="error-box">
      <div>
        <h2>${escapeHtml(title)}</h2>
        <p>${escapeHtml(message)}</p>
      </div>
    </div>
  `;
  els.forecastList.innerHTML = "";
}

function handleWeatherError(error) {
  const message = error.message || "Please try again after a few seconds.";
  const lowerMessage = message.toLowerCase();

  if (lowerMessage.includes("api key") || lowerMessage.includes("key is invalid") || lowerMessage.includes("missing")) {
    setError(
      "API key setup needed",
      "Add WEATHER_API_KEY in Netlify environment variables. For local testing, keep it in the root .env file and run with Netlify Dev."
    );
    showToast("Weather API key is missing or invalid.");
    return;
  }

  if (lowerMessage.includes("not reachable") || lowerMessage.includes("failed to fetch")) {
    setError(
      "Run through Netlify",
      "This version uses a Netlify Function. Deploy it on Netlify or run `npx netlify dev` locally."
    );
    showToast("Netlify function is not reachable here.");
    return;
  }

  setError("Could not load weather", message);
  showToast(message || "Weather request failed.");
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => els.toast.classList.remove("show"), 2800);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

init();
