# GitHub and Netlify Steps

## Important Fix for Your Current Git Problem

You were stuck in a rebase conflict earlier. For the cleanest result, extract this ZIP into a new folder and push from that fresh folder.

If you are still inside the old folder, run:

```bash
git rebase --abort
```

Then use the new extracted folder.

## Push Commands

```bash
cd path/to/skycast-weatherapi-netlify
npm install
npm run build
git init
git add .
git commit -m "Initial weather app project"
git branch -M main
git remote add origin https://github.com/Ashiee626/weather-app.git
git push -u origin main
```

## If Remote Already Exists

```bash
git remote remove origin
git remote add origin https://github.com/Ashiee626/weather-app.git
git push -u origin main
```

## Netlify Setup

Build command:

```txt
npm run build
```

Publish directory:

```txt
dist
```

Functions directory:

```txt
netlify/functions
```

Environment variable name:

```txt
WEATHER_API_KEY
```

Environment variable value:

```txt
Use your WeatherAPI.com key
```

After adding the environment variable, redeploy the site.
