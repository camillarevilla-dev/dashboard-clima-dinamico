const searchForm = document.getElementById('searchForm');
const cityInput = document.getElementById('cityInput');
const statusMessage = document.getElementById('statusMessage');

const canvas = document.getElementById('weatherCanvas');
const ctx = canvas.getContext('2d');
let particles = [];
let particleMode = 'none'; // 'rain', 'snow', 'stars', 'none'

function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Configura partículas conforme o clima
function setParticles(mode) {
  particleMode = mode;
  particles = [];
  if (mode === 'none') return;

  const count = mode === 'rain' ? 140 : 90;
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      speedY: mode === 'rain' ? Math.random() * 9 + 10 : mode === 'snow' ? Math.random() * 2 + 1 : 0,
      speedX: mode === 'rain' ? -1.5 : mode === 'snow' ? Math.random() * 1 - 0.5 : 0,
      size: mode === 'rain' ? Math.random() * 12 + 8 : Math.random() * 3 + 1,
      alpha: Math.random() * 0.6 + 0.3
    });
  }
}

function animateParticles() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  particles.forEach(p => {
    if (particleMode === 'rain') {
      ctx.strokeStyle = `rgba(186, 230, 253, ${p.alpha})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.speedX, p.y + p.size);
      ctx.stroke();
    } else if (particleMode === 'snow' || particleMode === 'stars') {
      ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    p.x += p.speedX;
    p.y += p.speedY;

    if (p.y > canvas.height) {
      p.y = -10;
      p.x = Math.random() * canvas.width;
    }
    if (p.x < 0) p.x = canvas.width;
  });

  requestAnimationFrame(animateParticles);
}
animateParticles();

// Traduz códigos meteorológicos da API Open-Meteo
function interpretWeather(code, isDay) {
  if (code === 0) {
    return {
      label: 'Céu Limpo',
      icon: isDay ? '☀️' : '🌙',
      theme: isDay ? 'clear-day' : 'clear-night',
      particles: isDay ? 'none' : 'stars'
    };
  }
  if ([1, 2, 3].includes(code)) {
    return {
      label: 'Parcialmente Nublado',
      icon: isDay ? '⛅' : '☁️',
      theme: 'cloudy',
      particles: 'none'
    };
  }
  if ([45, 48].includes(code)) {
    return {
      label: 'Neblina',
      icon: '🌫️',
      theme: 'cloudy',
      particles: 'none'
    };
  }
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) {
    return {
      label: 'Chuva',
      icon: '🌧️',
      theme: 'rainy',
      particles: 'rain'
    };
  }
  if ([71, 73, 75, 77, 85, 86].includes(code)) {
    return {
      label: 'Neve',
      icon: '❄️',
      theme: 'snowy',
      particles: 'snow'
    };
  }
  if ([95, 96, 99].includes(code)) {
    return {
      label: 'Tempestade',
      icon: '⛈️',
      theme: 'rainy',
      particles: 'rain'
    };
  }
  return {
    label: 'Nublado',
    icon: '☁️',
    theme: 'cloudy',
    particles: 'none'
  };
}

async function fetchWeather(city) {
  try {
    statusMessage.classList.add('hidden');

    // 1. Busca coordenadas da cidade
    const geoRes = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=pt&format=json`
    );
    const geoData = await geoRes.json();

    if (!geoData.results || geoData.results.length === 0) {
      throw new Error('Cidade não encontrada. Tente verificar a ortografia.');
    }

    const place = geoData.results[0];

    // 2. Busca dados meteorológicos atuais
    const weatherRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,weather_code,wind_speed_10m`
    );
    const weatherData = await weatherRes.json();
    const current = weatherData.current;

    const info = interpretWeather(current.weather_code, current.is_day === 1);

    // Atualiza textos na tela
    document.getElementById('cityName').textContent = place.name;
    document.getElementById('countryName').textContent = `${place.admin1 ? place.admin1 + ', ' : ''}${place.country || ''}`;
    document.getElementById('weatherBadge').textContent = info.label;
    document.getElementById('weatherIcon').textContent = info.icon;
    document.getElementById('temperature').textContent = Math.round(current.temperature_2m);
    document.getElementById('apparentTemp').textContent = `${Math.round(current.apparent_temperature)} °C`;
    document.getElementById('humidity').textContent = `${current.relative_humidity_2m}%`;
    document.getElementById('windSpeed').textContent = `${Math.round(current.wind_speed_10m)} km/h`;

    // Atualiza tema e animação de fundo
    document.body.className = info.theme;
    setParticles(info.particles);
  } catch (err) {
    statusMessage.textContent = err.message;
    statusMessage.classList.remove('hidden');
  }
}

searchForm.addEventListener('submit', e => {
  e.preventDefault();
  const city = cityInput.value.trim();
  if (city) {
    fetchWeather(city);
    cityInput.value = '';
  }
});

// Carrega São Paulo como cidade inicial
fetchWeather('São Paulo');
