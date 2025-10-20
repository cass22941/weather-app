const cityInput = document.querySelector('.city-input');
const searchBtn = document.querySelector('.search-btn');

const notFoundSection = document.querySelector('.not-found');
const searchCitySection = document.querySelector('.search-city');
const weatherInfoSection = document.querySelector('.weather-info');

const countyTxt = document.querySelector('.country-txt');
const tempTxt = document.querySelector('.temp-txt');
const conditionTxt = document.querySelector('.condition-txt');
const humidityTxt = document.querySelector('.humidity-value-txt');
const windTxt = document.querySelector('.wind-value-txt');
const weatherSummaryImg = document.querySelector('.weather-summary-img');
const currentDateTxt = document.querySelector('.current-date-txt');

const forecastItemscontainer = document.querySelector('.forecast-items-container');

const apiKey = 'e2bac4cf8a47842c48ef51e1119b0a20';

searchBtn.addEventListener('click', () => {
    if (cityInput.value.trim() !== '') {
        updateWeatherInfo(cityInput.value);
        cityInput.value = '';
        cityInput.blur();
    }
});

cityInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && cityInput.value.trim() !== '') {
        updateWeatherInfo(cityInput.value);
        cityInput.value = '';
        cityInput.blur();
    }
});

// 🟩 FIXED — Now supports all South African villages & towns
// Replace your existing getCoordinates with this function
async function getCoordinates(city) {
    // Try OpenStreetMap (Nominatim) first — it has broader coverage for small places
    try {
        const encodedCity = encodeURIComponent(city);
        const preferredTypes = ['village', 'hamlet', 'town', 'suburb', 'locality', 'isolated_dwelling'];

        const osmUrl = `https://nominatim.openstreetmap.org/search?format=json&limit=3&countrycodes=za&q=${encodedCity}`;
        let response = await fetch(osmUrl);
        let data = await response.json();

        if (Array.isArray(data) && data.length > 0) {
            // prefer results that match common small-place types
            let found = data.find(d => preferredTypes.includes(d.type));
            if (!found) found = data[0];
            return {
                lat: found.lat,
                lon: found.lon,
                name: (found.display_name || found.name || city).split(',')[0]
            };
        }

        // Fallback: Try OpenWeatherMap geocoding limited to South Africa
        const geoUrl = `https://api.openweathermap.org/geo/1.0/direct?q=${encodedCity},ZA&limit=1&appid=${apiKey}`;
        response = await fetch(geoUrl);
        data = await response.json();

        if (Array.isArray(data) && data.length > 0) {
            return { lat: data[0].lat, lon: data[0].lon, name: data[0].name };
        }

        return null;
    } catch (err) {
        console.error('getCoordinates error:', err);
        return null;
    }
}

// 🟩 fetch weather using coordinates
async function getWeatherData(lat, lon) {
    const apiUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
    const response = await fetch(apiUrl);
    return response.json();
}

// 🟩 fetch forecast using coordinates
async function getForecastData(lat, lon) {
    const apiUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
    const response = await fetch(apiUrl);
    return response.json();
}

function getWeatherIcon(id) {
    if (id <= 232) return 'thunderstorm.png';
    if (id <= 321) return 'drizzle.png';
    if (id <= 531) return 'rain.png';
    if (id <= 622) return 'snow.svg';
    if (id <= 781) return 'atmosphere.png';
    if (id === 800) return 'clear.png';
    return 'clouds.png';
}

function getCurrentDate() {
    const currentDate = new Date();
    const options = {
        weekday: 'short',
        day: '2-digit',
        month: 'short'
    };
    return currentDate.toLocaleDateString('en-GB', options);
}

// 🟩 FULL FIX — update weather info with village fallback
async function updateWeatherInfo(city) {
    const coords = await getCoordinates(city); // 🟩 find village coordinates
    if (!coords) {
        showDisplaySection(notFoundSection);
        return;
    }
    try {
        let weatherData = await getWeatherData(coords.lat, coords.lon);

        // Normalize cod to number if present as string
        const codNum = weatherData && weatherData.cod ? Number(weatherData.cod) : null;

        // Fallback to nearest weather station if village has no direct data or response shape is unexpected
        if (!weatherData || (codNum && codNum !== 200) || !weatherData.main || !Array.isArray(weatherData.weather)) {
            const nearbyUrl = `https://api.openweathermap.org/data/2.5/find?lat=${coords.lat}&lon=${coords.lon}&cnt=1&appid=${apiKey}&units=metric`;
            const nearbyResponse = await fetch(nearbyUrl);
            const nearbyData = await nearbyResponse.json();
            if (nearbyData && Array.isArray(nearbyData.list) && nearbyData.list.length > 0) {
                weatherData = nearbyData.list[0];
            } else {
                showDisplaySection(notFoundSection);
                return;
            }
        }

        // Safe extraction with guards
        const name = (weatherData.name) ? weatherData.name : coords.name;
        const temp = weatherData.main && typeof weatherData.main.temp !== 'undefined' ? weatherData.main.temp : null;
        const humidity = weatherData.main && typeof weatherData.main.humidity !== 'undefined' ? weatherData.main.humidity : null;
        const weatherArr = Array.isArray(weatherData.weather) ? weatherData.weather : [];
        const id = weatherArr[0] ? weatherArr[0].id : 800;
        const mainCond = weatherArr[0] ? weatherArr[0].main : '';
        const speed = weatherData.wind && typeof weatherData.wind.speed !== 'undefined' ? weatherData.wind.speed : null;

        if (temp === null || humidity === null || speed === null) {
            // missing critical fields — show not found
            showDisplaySection(notFoundSection);
            return;
        }

        countyTxt.textContent = name;
        tempTxt.textContent = Math.round(temp) + '°C';
        conditionTxt.textContent = mainCond;
        humidityTxt.textContent = humidity + '%';
        windTxt.textContent = speed + ' M/s';
        currentDateTxt.textContent = getCurrentDate();
        weatherSummaryImg.src = `assets/weather/${getWeatherIcon(id)}`;

        await updateForecastsInfo(coords.lat, coords.lon);
        showDisplaySection(weatherInfoSection);
    } catch (err) {
        console.error('updateWeatherInfo error:', err);
        showDisplaySection(notFoundSection);
    }
}


// Replace your existing updateForecastsInfo with this function
async function updateForecastsInfo(lat, lon) {
    try {
        let forecastData = await getForecastData(lat, lon);

        // 🟩 Fallback: nearest station if no forecast or unexpected shape
        if (!forecastData || !Array.isArray(forecastData.list) || forecastData.list.length === 0) {
            const nearbyUrl = `https://api.openweathermap.org/data/2.5/find?lat=${lat}&lon=${lon}&cnt=1&appid=${apiKey}&units=metric`;
            const nearbyResponse = await fetch(nearbyUrl);
            const nearbyData = await nearbyResponse.json();
            if (nearbyData && Array.isArray(nearbyData.list) && nearbyData.list.length > 0) {
                const station = nearbyData.list[0];
                forecastData = {
                    list: [{
                        dt_txt: new Date().toISOString().replace('T', ' '),
                        weather: station.weather || [],
                        main: station.main || {}
                    }]
                };
            } else {
                // nothing to show
                forecastItemscontainer.innerHTML = '';
                return;
            }
        }

        const timeTaken = '12:00:00';
        const todayDate = new Date().toISOString().split('T')[0];

        forecastItemscontainer.innerHTML = '';
        for (const forecastWeather of forecastData.list) {
            if (!forecastWeather || typeof forecastWeather.dt_txt !== 'string') continue;
            if (forecastWeather.dt_txt.includes(timeTaken) && !forecastWeather.dt_txt.includes(todayDate)) {
                updateForecastItems(forecastWeather);
            }
        }
    } catch (err) {
        console.error('updateForecastsInfo error:', err);
        // Clear forecast UI on error instead of throwing
        forecastItemscontainer.innerHTML = '';
    }
}
// Replace your existing updateForecastItems with this function
function updateForecastItems(weatherData) {
    if (!weatherData) return;

    const date = typeof weatherData.dt_txt === 'string' ? weatherData.dt_txt : new Date().toISOString();
    const weatherArr = Array.isArray(weatherData.weather) ? weatherData.weather : [];
    const id = weatherArr[0] && typeof weatherArr[0].id !== 'undefined' ? weatherArr[0].id : 800;
    const temp = weatherData.main && typeof weatherData.main.temp !== 'undefined' ? weatherData.main.temp : null;

    if (temp === null) return;

    const dateTaken = new Date(date);
    const dateOptions = { day: '2-digit', month: 'short' };
    const dateResult = dateTaken.toLocaleDateString('en-US', dateOptions);

    const forecastItem = `
        <div class="forecast-item">
            <h5 class="forecast-item-date-txt regular-txt">${dateResult}</h5>
            <img src="assets/weather/${getWeatherIcon(id)}" class="forecast-item-date-img">
            <h5 class="forecast-day-temp-txt">${Math.round(temp)}°C</h5>
        </div>
    `;
    forecastItemscontainer.insertAdjacentHTML('beforeend', forecastItem);
}

function showDisplaySection(section) {
    [weatherInfoSection, searchCitySection, notFoundSection]
        .forEach(sec => {
            if (sec) sec.style.display = 'none';
        });
    if (section) section.style.display = 'flex';
}
