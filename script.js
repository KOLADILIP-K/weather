// Elements
const loadingOverlay = document.getElementById('loading-overlay');
const searchForm = document.getElementById('search-form');
const searchInput = document.getElementById('search-input');
const searchResults = document.getElementById('search-results');

const locationNameEl = document.getElementById('location-name');
const locationDateEl = document.getElementById('location-date');
const currentTempEl = document.getElementById('current-temp');
const currentConditionEl = document.getElementById('current-condition');
const currentWindEl = document.getElementById('current-wind');
const weatherIconEl = document.getElementById('weather-icon');
const forecastListEl = document.getElementById('forecast-list');

// Default Location: Bangalore, IN
let currentLat = 12.9716;
let currentLon = 77.5946;
let currentName = 'Bengaluru, IN';

// Weather Codes Mapping (WMO codes to text + icons)
const weatherMap = {
  0: { text: 'Clear Sky', icon: '01d' },
  1: { text: 'Mainly Clear', icon: '01d' },
  2: { text: 'Partly Cloudy', icon: '02d' },
  3: { text: 'Overcast', icon: '03d' },
  45: { text: 'Fog', icon: '50d' },
  48: { text: 'Depositing Rime Fog', icon: '50d' },
  51: { text: 'Light Drizzle', icon: '09d' },
  53: { text: 'Moderate Drizzle', icon: '09d' },
  55: { text: 'Dense Drizzle', icon: '09d' },
  61: { text: 'Slight Rain', icon: '10d' },
  63: { text: 'Moderate Rain', icon: '10d' },
  65: { text: 'Heavy Rain', icon: '10d' },
  71: { text: 'Slight Snow', icon: '13d' },
  73: { text: 'Moderate Snow', icon: '13d' },
  75: { text: 'Heavy Snow', icon: '13d' },
  95: { text: 'Thunderstorm', icon: '11d' }
};

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  initApp();
  setupEventListeners();
});

function initApp() {
  updateDate();
  fetchWeatherData(currentLat, currentLon, currentName);
}

function setupEventListeners() {
  // Mobile Menu Toggle
  const mobileBtn = document.querySelector('.mobile-menu-btn');
  const navLinks = document.querySelector('.nav-links');
  
  mobileBtn.addEventListener('click', () => {
    navLinks.style.display = navLinks.style.display === 'flex' ? 'none' : 'flex';
    navLinks.style.flexDirection = 'column';
    navLinks.style.position = 'absolute';
    navLinks.style.top = '70px';
    navLinks.style.left = '0';
    navLinks.style.width = '100%';
    navLinks.style.background = 'var(--bg-panel)';
    navLinks.style.padding = '1rem 0';
  });

  // Search Logic
  let debounceTimeout;
  searchInput.addEventListener('input', (e) => {
    clearTimeout(debounceTimeout);
    const query = e.target.value.trim();
    
    if (query.length < 2) {
      searchResults.classList.add('hidden');
      return;
    }
    
    debounceTimeout = setTimeout(() => {
      searchCity(query);
    }, 500);
  });

  searchForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const firstResult = searchResults.querySelector('.search-result-item');
    if (firstResult) {
      firstResult.click();
    }
  });

  // FAQ Accordion
  const faqQuestions = document.querySelectorAll('.faq-question');
  faqQuestions.forEach(btn => {
    btn.addEventListener('click', () => {
      const active = btn.classList.contains('active');
      // Reset all
      faqQuestions.forEach(q => {
        q.classList.remove('active');
        q.nextElementSibling.style.maxHeight = null;
      });
      // Activate clicked if it wasn't active
      if (!active) {
        btn.classList.add('active');
        const answer = btn.nextElementSibling;
        answer.style.maxHeight = answer.scrollHeight + "px";
      }
    });
  });

  // Contact Form Stub
  const contactForm = document.querySelector('.contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const btn = contactForm.querySelector('button');
      const originalText = btn.textContent;
      btn.textContent = 'Sending...';
      setTimeout(() => {
        btn.textContent = 'Message Sent ✓';
        contactForm.reset();
        setTimeout(() => btn.textContent = originalText, 3000);
      }, 1500);
    });
  }
}

function updateDate() {
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  locationDateEl.textContent = new Date().toLocaleDateString(undefined, options);
}

// Fetch Open-Meteo Current & Forecast Data
async function fetchWeatherData(lat, lon, name) {
  loadingOverlay.classList.add('active');
  
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&daily=weathercode,temperature_2m_max,temperature_2m_min&timezone=auto`;
    const response = await fetch(url);
    
    if (!response.ok) throw new Error('Failed to fetch weather data');
    
    const data = await response.json();
    populateUI(data, name);
  } catch (error) {
    console.error('API Error:', error);
    currentConditionEl.textContent = 'Failed to load data.';
  } finally {
    // Artificial small delay to show glassmorphism loading state cleanly
    setTimeout(() => {
      loadingOverlay.classList.remove('active');
    }, 500);
  }
}

function populateUI(data, name) {
  // Current Weather Update
  locationNameEl.textContent = name;
  const current = data.current_weather;
  
  currentTempEl.textContent = Math.round(current.temperature) + '°';
  currentWindEl.textContent = current.windspeed + ' km/h';
  
  const wmoCode = current.weathercode;
  const weatherInfo = weatherMap[wmoCode] || { text: 'Unknown', icon: '03d' };
  
  currentConditionEl.textContent = weatherInfo.text;
  weatherIconEl.src = `https://openweathermap.org/img/wn/${weatherInfo.icon}@2x.png`;
  weatherIconEl.style.display = 'block';

  // Forecast Update (Next 5 days)
  const daily = data.daily;
  forecastListEl.innerHTML = '';
  
  for (let i = 1; i <= 5; i++) {
    const dateStr = daily.time[i];
    const maxT = Math.round(daily.temperature_2m_max[i]);
    const minT = Math.round(daily.temperature_2m_min[i]);
    const dCode = daily.weathercode[i];
    
    const dDate = new Date(dateStr);
    const dayName = dDate.toLocaleDateString(undefined, { weekday: 'short' });
    const dInfo = weatherMap[dCode] || { text: 'Unknown', icon: '03d' };
    
    const item = document.createElement('div');
    item.className = 'forecast-item';
    item.innerHTML = `
      <span class="fc-day">${dayName}</span>
      <img class="fc-icon" src="https://openweathermap.org/img/wn/${dInfo.icon}.png" alt="${dInfo.text}" title="${dInfo.text}">
      <span class="fc-temp">${maxT}° / ${minT}°</span>
    `;
    forecastListEl.appendChild(item);
  }
}

// Geocoding API to search cities
async function searchCity(query) {
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Search failed');
    
    const data = await res.json();
    displaySearchResults(data.results);
  } catch (err) {
    console.error('Search error:', err);
  }
}

function displaySearchResults(results) {
  searchResults.innerHTML = '';
  
  if (!results || results.length === 0) {
    searchResults.innerHTML = '<div class="search-result-item text-secondary">No locations found.</div>';
    searchResults.classList.remove('hidden');
    return;
  }
  
  results.forEach(city => {
    const item = document.createElement('div');
    item.className = 'search-result-item';
    
    const adminStr = city.admin1 ? `${city.admin1}, ` : '';
    const cityStr = `${city.name}, ${adminStr}${city.countryCode || city.country}`;
    
    item.textContent = cityStr;
    item.addEventListener('click', () => {
      searchInput.value = '';
      searchResults.classList.add('hidden');
      document.getElementById('dashboard').scrollIntoView({ behavior: 'smooth' });
      fetchWeatherData(city.latitude, city.longitude, cityStr);
    });
    
    searchResults.appendChild(item);
  });
  
  searchResults.classList.remove('hidden');
}

// Close search results when clicking outside
document.addEventListener('click', (e) => {
  if (!searchForm.contains(e.target) && !searchResults.contains(e.target)) {
    searchResults.classList.add('hidden');
  }
});
