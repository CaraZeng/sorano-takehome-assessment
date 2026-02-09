import { tool } from "ai";
import { z } from "zod";

export const weatherTool = tool({
  description:
    "Get weather forecast data for a location. Use this when the user asks about weather, temperature, rain, wind, or forecasts for any location.",
  parameters: z.object({
    latitude: z.number().describe("Latitude of the location"),
    longitude: z.number().describe("Longitude of the location"),
    forecast_days: z
      .number()
      .min(1)
      .max(16)
      .default(7)
      .describe("Number of days to forecast (1-16, default 7)"),
    daily: z
      .array(z.string())
      .optional()
      .default([
        "temperature_2m_max",
        "temperature_2m_min",
        "precipitation_sum",
        "windspeed_10m_max",
        "weathercode",
      ])
      .describe(
        "Weather variables to include in the forecast (e.g., temperature_2m_max, precipitation_sum)"
      ),
  }),
  execute: async ({ latitude, longitude, forecast_days, daily }) => {
    try {
      // Build the API URL with query parameters
      const params = new URLSearchParams({
        latitude: latitude.toString(),
        longitude: longitude.toString(),
        forecast_days: forecast_days.toString(),
        daily: daily.join(","),
        timezone: "auto",
      });

      const url = `https://api.open-meteo.com/v1/forecast?${params.toString()}`;

      // Fetch data from Open-Meteo API
      const response = await fetch(url);

      // Handle non-200 responses
      if (!response.ok) {
        return {
          error: `API error: ${response.status} ${response.statusText}`,
          status: response.status,
        };
      }

      // Parse and return the JSON response
      const data = await response.json();

      // Validate that we got the expected data structure
      if (!data.daily || !data.daily.time) {
        return {
          error: "Invalid response format from weather API",
          data,
        };
      }

      return {
        success: true,
        location: {
          latitude: data.latitude,
          longitude: data.longitude,
          timezone: data.timezone,
        },
        forecast: data.daily,
        units: data.daily_units,
      };
    } catch (error) {
      // Handle network errors and other exceptions
      if (error instanceof Error) {
        return {
          error: `Failed to fetch weather data: ${error.message}`,
        };
      }
      return {
        error: "Unknown error occurred while fetching weather data",
      };
    }
  },
});