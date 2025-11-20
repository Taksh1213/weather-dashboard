import React, { useEffect, useState, useMemo } from "react";
import axios from "axios";
import { FaSun, FaMoon } from "react-icons/fa";

/* ----------------- Helpers ----------------- */
const validIcons = [
  "01d","01n","02d","02n","03d","03n","04d","04n",
  "09d","09n","10d","10n","11d","11n","13d","13n","50d","50n"
];

const getBgColor = (condition = "clear", isDay = true) => {
  const c = condition.toLowerCase();
  if (c.includes("clear")) return isDay ? "#0ea5e9" : "#071428";
  if (c.includes("cloud")) return isDay ? "#94a3b8" : "#0e2233";
  if (c.includes("rain") || c.includes("drizzle")) return isDay ? "#2563eb" : "#07263a";
  if (c.includes("snow")) return isDay ? "#e6f0ff" : "#10202a";
  if (c.includes("thunder")) return isDay ? "#374151" : "#050505";
  if (c.includes("mist") || c.includes("fog") || c.includes("haze")) return isDay ? "#cbd5e1" : "#1f2b2f";
  return isDay ? "#60a5fa" : "#071428";
};

const formatDay = (ts) => {
  try { return new Date(ts * 1000).toLocaleDateString(undefined, { weekday: "short" }); }
  catch { return "N/A"; }
};

const safeIconUrl = (code) => validIcons.includes(code) 
  ? `https://openweathermap.org/img/wn/${code}@4x.png` 
  : "https://i.ibb.co/YT3S2kJ/default-weather.png";

/* ----------------- Components ----------------- */
const SearchBar = ({ onSearch }) => {
  const [q, setQ] = useState("");
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); if(q.trim()) onSearch(q.trim()); setQ(""); }}
      className="flex items-center justify-center gap-2"
    >
      <input
        className="px-3 py-2 rounded-l-lg border border-gray-300 dark:border-gray-700 focus:outline-none"
        placeholder="Enter city"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      <button className="px-4 py-2 bg-indigo-600 text-white rounded-r-lg hover:bg-indigo-700">Search</button>
    </form>
  );
};

const DetailCard = ({ title, value }) => (
  <div className="bg-white/90 dark:bg-gray-800/90 rounded-2xl shadow p-4 text-center transition-colors duration-700 ease-in-out">
    <div className="text-sm text-gray-700 dark:text-gray-300">{title}</div>
    <div className="mt-2 text-xl font-semibold text-gray-900 dark:text-white">{value}</div>
  </div>
);

const DailyCard = ({ day, icon, weather, tempMin, tempMax, isToday }) => (
  <div className={`rounded-2xl shadow p-3 text-center transition transform hover:-translate-y-1 hover:scale-105 duration-300
    ${isToday ? "bg-yellow-400/60 dark:bg-yellow-500/60" : "bg-white/90 dark:bg-gray-800/90"}`}>
    <div className="text-sm font-medium">{day}</div>
    <img src={safeIconUrl(icon)} alt={weather} className="mx-auto w-16 h-16" />
    <div className="text-sm mt-1 capitalize">{weather}</div>
    <div className="mt-2 text-lg font-semibold">{Math.round(tempMax)}° / {Math.round(tempMin)}°</div>
  </div>
);

const NewsSection = ({ articles }) => {
  if (!articles || articles.length === 0) return (
    <div className="p-4 bg-white/20 dark:bg-gray-800 rounded-2xl text-center text-white/80">
      No news available for this city.
    </div>
  );

  return (
    <div className="flex space-x-3 overflow-x-auto py-2">
      {articles.map((a, i) => (
        <a
          key={i}
          href={a.url || "#"}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-shrink-0 w-64 rounded overflow-hidden bg-white/80 dark:bg-gray-700 transition-colors duration-700 ease-in-out hover:bg-white/90 hover:scale-105 transform"
        >
          {a.urlToImage && (
            <img src={a.urlToImage} alt={a.title} className="w-full h-32 object-cover"/>
          )}
          <div className="p-2 text-sm font-medium text-gray-900 dark:text-white">{a.title}</div>
        </a>
      ))}
    </div>
  );
};

const ThemeToggle = ({ themeDark, setThemeDark }) => (
  <button
    onClick={() => setThemeDark(prev => !prev)}
    className={`relative w-16 h-8 flex items-center rounded-full p-1 transition-all duration-500
      ${themeDark ? "bg-gray-700" : "bg-yellow-400"}`}
  >
    <div
      className={`absolute w-6 h-6 bg-white rounded-full shadow transform transition-transform duration-500 ease-in-out
        ${themeDark ? "translate-x-0" : "translate-x-8"}`}
    >
      <div className="flex items-center justify-center w-full h-full">
        {themeDark 
          ? <FaMoon size={16} className="text-gray-800 transition-transform duration-500 transform rotate-0" />
          : <FaSun size={16} className="text-yellow-500 transition-transform duration-500 transform rotate-180" />
        }
      </div>
    </div>
  </button>
);

/* ----------------- Main Dashboard ----------------- */
export default function WeatherDashboard() {
  const [city, setCity] = useState("London");
  const [themeDark, setThemeDark] = useState(true);
  const [loadingCity, setLoadingCity] = useState(false);
  const [current, setCurrent] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [news, setNews] = useState([]);
  const [quickCityData, setQuickCityData] = useState({});

  const BACKEND = useMemo(() => process.env.REACT_APP_BACKEND_URL || "http://localhost:5000", []);
  const quickCities = useMemo(() => ["NYC", "Paris", "Tokyo", "Sydney"], []);
  const cityMap = useMemo(() => ({ NYC: "New York", Paris: "Paris", Tokyo: "Tokyo", Sydney: "Sydney" }), []);

  useEffect(() => {
    let isMounted = true;

    const fetchWeather = async (cityName) => {
      const apiCity = cityMap[cityName] || cityName;
      try { const res = await axios.get(`${BACKEND}/weather?city=${encodeURIComponent(apiCity)}`); return res.data || {}; }
      catch { return null; }
    };

    const fetchAll = async () => {
      setLoadingCity(true);
      try {
        const mainData = await fetchWeather(city);
        if (!isMounted) return;
        setCurrent(mainData);

        // Forecast
        try {
          const fRes = await axios.get(`${BACKEND}/forecast?city=${encodeURIComponent(cityMap[city] || city)}`);
          let forecastData = fRes.data?.daily || [];
          if (forecastData.length) {
            const todayData = {
              dt: mainData.dt,
              temp: { min: mainData.main?.temp ?? 0, max: mainData.main?.temp ?? 0 },
              weather: mainData.weather || [{ main: mainData.weather?.[0]?.main ?? "Clear", icon: mainData.weather?.[0]?.icon ?? "01d" }]
            };
            forecastData = [todayData, ...forecastData.slice(1)];
          }
          setForecast(forecastData);
        } catch {
          setForecast(Array(7).fill(0).map((_, i) => ({
            dt: Math.floor(Date.now()/1000) + i*86400,
            temp: { min: 10 + i, max: 15 + i },
            weather: [{ main: "Clouds", icon: "04d" }]
          })));
        }

        // News
        try {
          const nRes = await axios.get(`${BACKEND}/news?city=${encodeURIComponent(cityMap[city] || city)}`);
          const newsData = nRes.data?.articles || [];
          setNews(newsData.length ? newsData : [{ title: "No news available", url: "#" }]);
        } catch {
          setNews([{ title: "No news available", url: "#" }]);
        }

        // Quick cities
        const qcPromises = quickCities.map(async (qc) => [qc, await fetchWeather(qc)]);
        const qcResults = await Promise.all(qcPromises);
        const qcObj = {};
        qcResults.forEach(([qc, data]) => { if (data) qcObj[qc] = data; });
        setQuickCityData(qcObj);

      } catch (err) { console.error(err); }
      finally { if (isMounted) setLoadingCity(false); }
    };

    fetchAll();
    return () => { isMounted = false; };
  }, [city, BACKEND, cityMap, quickCities]);

  const weatherArr = current?.weather || [];
  const cond = (weatherArr[0]?.main || weatherArr[0]?.description || "Clear");
  const desc = weatherArr[0]?.description || "N/A";
  const iconCode = weatherArr[0]?.icon || "01d";
  const temp = current?.main?.temp ?? null;
  const feelsLike = current?.main?.feels_like ?? null;
  const nowTs = current?.dt || Math.floor(Date.now() / 1000);
  const sunrise = current?.sys?.sunrise || 0;
  const sunset = current?.sys?.sunset || 0;
  const isDay = (nowTs >= sunrise && nowTs < sunset) || iconCode.endsWith("d");
  const bgColor = getBgColor(cond, isDay);

  return (
    <div className={`${themeDark ? "dark" : ""}`}>
      <div
        className="min-h-screen transition-all duration-1000 ease-in-out"
        style={{ background: `linear-gradient(180deg, ${bgColor}, ${themeDark ? "#071428" : "#e0f2fe"})` }}
      >
        <div className="max-w-6xl mx-auto p-6">

          {/* Header */}
          <div className="flex flex-col lg:flex-row items-center justify-between mb-6 gap-3">
            <div className="flex flex-col">
              <SearchBar onSearch={setCity} />
              <div className="mt-4 flex items-center gap-2">
                <h1 className="text-4xl font-bold text-white dark:text-white">{city}</h1>
                {loadingCity && <span className="loader border-t-2 border-white rounded-full w-5 h-5 animate-spin"></span>}
              </div>
              <div className="text-white/90 capitalize">{desc}</div>
            </div>
            <div className="flex items-center gap-4 mt-4 lg:mt-0">
              <div className="text-right text-white">
                <div className="text-3xl font-bold">{temp != null ? `${Math.round(temp)}°C` : "N/A"}</div>
                <div className="text-sm">Feels like {feelsLike != null ? `${Math.round(feelsLike)}°C` : "N/A"}</div>
              </div>
              <img src={safeIconUrl(iconCode)} alt={desc} className="w-28 h-28" />
              <ThemeToggle themeDark={themeDark} setThemeDark={setThemeDark} />
            </div>
          </div>

          {/* Main Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left: Forecast + Highlights */}
            <div className="lg:col-span-2 space-y-6">
              {/* 7-Day Forecast */}
              <div className="bg-white/10 dark:bg-black/30 rounded-2xl p-4">
                <h2 className="text-white text-xl font-semibold mb-3">7-Day Forecast</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
                  {forecast.map((d) => (
                    <DailyCard
                      key={d.dt}
                      day={formatDay(d.dt)}
                      icon={d.weather?.[0]?.icon ?? "01d"}
                      weather={d.weather?.[0]?.main ?? "N/A"}
                      tempMin={d.temp?.min ?? d.temp?.night ?? 0}
                      tempMax={d.temp?.max ?? d.temp?.day ?? 0}
                      isToday={d.dt === current?.dt}
                    />
                  ))}
                </div>
              </div>

              {/* Today's Highlights */}
              <div className="bg-white/10 dark:bg-black/30 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <h3 className="text-white font-semibold mb-2">Today Highlights</h3>
                  <div className="grid grid-cols-1 gap-3">
                    <DetailCard title="Humidity" value={`${current?.main?.humidity ?? "N/A"}%`} />
                    <DetailCard title="Pressure" value={`${current?.main?.pressure ?? "N/A"} hPa`} />
                  </div>
                </div>
                <div>
                  <h3 className="text-white font-semibold mb-2">Wind & Visibility</h3>
                  <div className="grid grid-cols-1 gap-3">
                    <DetailCard title="Wind Speed" value={`${current?.wind?.speed ?? "N/A"} m/s`} />
                    <DetailCard title="Visibility" value={`${(current?.visibility ?? 0)/1000} km`} />
                  </div>
                </div>
                <div>
                  <h3 className="text-white font-semibold mb-2">Other</h3>
                  <div className="grid grid-cols-1 gap-3">
                    <DetailCard title="UV Index" value={`${current?.uvi ?? "N/A"}`} />
                    <DetailCard title="Sunrise / Sunset" value={`${new Date((current?.sys?.sunrise||0)*1000).toLocaleTimeString()} / ${new Date((current?.sys?.sunset||0)*1000).toLocaleTimeString()}`} />
                  </div>
                </div>
              </div>
            </div>

            {/* Right: News + Quick Cities */}
            <div className="space-y-6">
              <div className="bg-white/10 dark:bg-black/30 rounded-2xl p-4">
                <h2 className="text-white text-xl font-semibold mb-3">Latest News</h2>
                <NewsSection articles={news} />
              </div>

              {/* Quick city cards */}
              <div className="bg-white/10 dark:bg-black/30 rounded-2xl p-4">
                <h3 className="text-white font-semibold mb-3">Other Cities</h3>
                <div className="grid grid-cols-2 gap-3">
                  {quickCities.map((qc) => {
                    const qcData = quickCityData[qc] || {};
                    const qcIcon = qcData.weather?.[0]?.icon ?? "01d";
                    return (
                      <div
                        key={qc}
                        className="bg-white/80 dark:bg-gray-700 rounded p-3 text-center cursor-pointer hover:bg-white/90 transition-colors duration-700 ease-in-out"
                        onClick={() => setCity(qc)}
                      >
                        <div className="flex flex-col items-center">
                          <img src={safeIconUrl(qcIcon)} alt={qc} className="w-12 h-12" />
                          <span className="mt-1 font-medium">{qc}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Loader CSS */}
      <style>{`
        .loader {
          border-top: 2px solid white;
          border-right: 2px solid transparent;
          border-radius: 50%;
          width: 20px;
          height: 20px;
          animation: spin 0.6s linear infinite;
        }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}
