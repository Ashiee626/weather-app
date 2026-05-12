# SkyCast Weather App

SkyCast is a clean, responsive weather dashboard built with **HTML, CSS, JavaScript, WeatherAPI.com, and Netlify Functions**.

## Features

- Search weather by city
- Use current location
- Current temperature, humidity, wind, pressure, visibility, UV index, rain chance, sunrise, and sunset
- 5-day forecast
- Celsius / Fahrenheit toggle
- Dark / light mode
- Recent city chips
- Mobile responsive UI
- Secure Netlify Function so the API key is not exposed in frontend JavaScript

## Folder Structure

```txt
skycast-weatherapi-netlify/
├── assets/
│   ├── css/
│   │   └── styles.css
│   └── js/
│       └── app.js
├── netlify/
│   └── functions/
│       └── weather.js
├── dist/
├── .env
├── .env.example
├── .gitignore
├── build.js
├── index.html
├── LICENSE
├── netlify.toml
├── package.json
└── README.md
```

## API Setup

Your local `.env` file should contain:

```env
WEATHER_API_KEY=your_weatherapi_key_here
```

The `.env` file is already added to `.gitignore`, so it will not be pushed to GitHub.

## Run Locally

Install Node.js first, then run:

```bash
npm install
npm run build
```

For full local testing with the Netlify Function, run:

```bash
npm run dev
```

Then open the local Netlify URL shown in the terminal.

Do not open `index.html` directly for final testing because this project uses a Netlify Function at:

```txt
/.netlify/functions/weather
```

## Push to GitHub

Use a fresh extracted folder, not the old folder that was stuck in rebase conflicts.

```bash
git init
git add .
git commit -m "Initial weather app project"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
git push -u origin main
```

If `origin already exists`, run:

```bash
git remote remove origin
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git
git push -u origin main
```

## Deploy on Netlify

1. Push this project to GitHub.
2. Open Netlify.
3. Click **Add new site**.
4. Click **Import an existing project**.
5. Select your GitHub repo.
6. Netlify should auto-detect this from `netlify.toml`:

```txt
Build command: npm run build
Publish directory: dist
Functions directory: netlify/functions
```

7. In Netlify, go to:

```txt
Site settings → Environment variables
```

8. Add this variable:

```txt
WEATHER_API_KEY = your_weatherapi_key_here
```

9. Redeploy the site.

After deployment, the API will work through the Netlify Function.

## Important

Do not push your real `.env` file to GitHub. Keep using Netlify Environment Variables for the deployed website.
