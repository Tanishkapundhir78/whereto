# Whereto — Real-Time Outing Intelligence & Hidden Gem Discovery

A Gen-Z-coded, city-adaptive outing & discovery web app featuring:
- **Strict ≥ 3.0★ Quality Gate** across curated and auto-discovered spots
- **City-Adaptive Visuals & Layouts** (Jaipur, Tokyo, Goa, Mumbai, Bengaluru, Paris + dynamic weather-adaptive layouts for any new place)
- **Live Interactive Map of States, Districts & Cities** with Street, Satellite & Terrain layers + click-anywhere reverse geocoding
- **Smart Estimated Budget Calculator** (adjusts dynamically by people count, duration & order style)
- **Surprise Me**, **The Hidden Gem Discovery**, **Personalised Outing Planner**, and **Shareable Outing & Site Links**
- **Automated Future Place Discovery ("Auto-Radar")** via OpenStreetMap Overpass & Open-Meteo

## Local Development
```bash
npm install
npm run dev
```

## Production Build & Start
```bash
npm run build
npm start
```

## Deploy to Render (24/7 Public Shareable Link)
1. Push this repository to **GitHub**.
2. On [Render](https://render.com), click **New +** → **Blueprint** (uses `render.yaml`) or **Web Service** and connect your repository.
3. Render automatically runs `npm install --include=dev && npm run build` and starts with `npm start`.
4. Share your live `https://<your-app>.onrender.com` link with friends & family!
