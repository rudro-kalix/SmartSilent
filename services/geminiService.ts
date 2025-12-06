import { GoogleGenAI, Type } from "@google/genai";
import { ScheduleEvent, EventType, DayOfWeek } from "../types";

// Helper to generate IDs
const generateId = () => Math.random().toString(36).substr(2, 9);

const commonJsonPrompt = `
    Return a list of events with start and end times in HH:mm 24-hour format.
    Map days of the week to integers: Sunday=0, Monday=1, ..., Saturday=6.
    Determine the type based on context (CLASS for school subjects, PRAYER for religious times, OTHER for else).
    If no end time is specified, assume a duration of 1 hour for classes and 20 minutes for prayers.
`;

export const parseScheduleWithAI = async (input: string): Promise<ScheduleEvent[]> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  const prompt = `
    Extract schedule events from the following text: "${input}".
    ${commonJsonPrompt}
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              startTime: { type: Type.STRING, description: "HH:mm format 24h" },
              endTime: { type: Type.STRING, description: "HH:mm format 24h" },
              days: { 
                type: Type.ARRAY, 
                items: { type: Type.INTEGER },
                description: "Array of integers 0-6 representing days of week"
              },
              type: { 
                type: Type.STRING, 
                enum: ["CLASS", "PRAYER", "OTHER"] 
              },
            },
            required: ["name", "startTime", "endTime", "days", "type"],
          },
        },
      },
    });

    const jsonText = response.text;
    if (!jsonText) return [];

    const parsedData = JSON.parse(jsonText);
    
    // Transform to internal type and add IDs
    return parsedData.map((item: any) => ({
      id: generateId(),
      name: item.name,
      startTime: item.startTime,
      endTime: item.endTime,
      days: item.days as DayOfWeek[],
      type: item.type as EventType,
    }));

  } catch (error) {
    console.error("Error parsing schedule with AI:", error);
    throw error;
  }
};

export const fetchPrayerTimesWithAI = async (location: string): Promise<ScheduleEvent[]> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Strictly request ONLY name and startTime to prevent the model from generating malformed fields like "days":,
  const prompt = `
    Find the prayer times (Fajr, Dhuhr, Asr, Maghrib, Isha) in ${location} for today using Google Search.
    
    Output a JSON array of objects. 
    Each object must ONLY have these two keys:
    1. "name"
    2. "startTime" (in 24-hour HH:mm format)

    WARNING: Do NOT include "days", "type", "endTime", "id" or any other keys.
    Do NOT output markdown.

    Example:
    [{"name": "Fajr", "startTime": "05:23"}, {"name": "Dhuhr", "startTime": "12:30"}]
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        tools: [{ googleSearch: {} }],
      },
    });

    let text = response.text || "";
    let parsedData: any[] = [];

    // Attempt 1: Standard JSON parsing
    try {
        const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
        const startIndex = cleanText.indexOf('[');
        const endIndex = cleanText.lastIndexOf(']');
        
        if (startIndex !== -1 && endIndex !== -1) {
             const jsonString = cleanText.substring(startIndex, endIndex + 1);
             parsedData = JSON.parse(jsonString);
        } else {
             throw new Error("No JSON array found");
        }
    } catch (e) {
        console.warn("Standard JSON parse failed, attempting regex fallback.", e);
        // Attempt 2: Regex Fallback
        // This handles cases where the model hallucinates keys like "days":, by just extracting what we need.
        // It looks for "name": "Value", ... "startTime": "HH:MM"
        const regex = /"name"\s*:\s*"([^"]+)"(?:.|[\r\n])*?"startTime"\s*:\s*"(\d{1,2}:\d{2})"/g;
        let match;
        while ((match = regex.exec(text)) !== null) {
            parsedData.push({ name: match[1], startTime: match[2] });
        }
    }

    if (parsedData.length === 0) {
        throw new Error("Could not parse prayer times data.");
    }

    // Helper to add minutes to 24h time string
    const addMinutes = (time: string, mins: number): string => {
        try {
            const [h, m] = time.split(':').map(Number);
            const date = new Date();
            date.setHours(h, m + mins);
            return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
        } catch (e) {
            return time; // Fallback
        }
    };

    const allDays: DayOfWeek[] = [0, 1, 2, 3, 4, 5, 6];

    return parsedData.map((item: any) => ({
      id: generateId(),
      name: item.name,
      startTime: item.startTime,
      endTime: addMinutes(item.startTime, 20), // Default 20 mins prayer duration
      days: allDays,
      type: EventType.PRAYER,
    }));

  } catch (error) {
    console.error("Error fetching prayer times:", error);
    throw new Error("Could not fetch prayer times. Please try again or check your connection.");
  }
};
