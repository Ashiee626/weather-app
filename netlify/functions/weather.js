const WEATHER_API_BASE = "https://api.weatherapi.com/v1/forecast.json";

exports.handler = async function handler(event) {
  const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers, body: "" };
  }

  if (event.httpMethod !== "GET") {
    return json(405, { message: "Method not allowed" }, headers);
  }

  const apiKey = process.env.WEATHER_API_KEY;
  const query = String(event.queryStringParameters?.q || "").trim();

  if (!apiKey) {
    return json(500, {
      message: "Weather API key missing. Add WEATHER_API_KEY in Netlify Environment Variables."
    }, headers);
  }

  if (!query) {
    return json(400, { message: "City or coordinates are required." }, headers);
  }

  try {
    const params = new URLSearchParams({
      key: apiKey,
      q: query,
      days: "5",
      aqi: "yes",
      alerts: "no"
    });

    const response = await fetch(`${WEATHER_API_BASE}?${params.toString()}`);
    const data = await response.json();

    if (!response.ok) {
      return json(response.status, {
        message: data?.error?.message || "Unable to fetch weather data."
      }, headers);
    }

    return json(200, data, headers);
  } catch (error) {
    return json(500, {
      message: "Weather service failed. Please try again later.",
      details: error.message
    }, headers);
  }
};

function json(statusCode, body, headers) {
  return {
    statusCode,
    headers,
    body: JSON.stringify(body)
  };
}
