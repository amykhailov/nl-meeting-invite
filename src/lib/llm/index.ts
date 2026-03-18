import OpenAI from "openai";
import { z } from "zod";

export const MeetingDetailsSchema = z.object({
  title: z.string().describe("The title or subject of the meeting"),
  startTime: z.string().describe("The start time of the meeting in ISO 8601 format including timezone"),
  endTime: z.string().describe("The end time of the meeting in ISO 8601 format including timezone"),
  description: z.string().optional().describe("A brief description or agenda for the meeting"),
  attendees: z.array(z.string()).optional().describe("A list of attendee names or email addresses"),
});

export type MeetingDetails = z.infer<typeof MeetingDetailsSchema>;

// Initialize OpenAI client pointing to the local LM Studio server
const client = new OpenAI({
  baseURL: "http://127.0.0.1:1234/v1",
  apiKey: "lm-studio", // not really required by LM Studio but needed by the SDK
});

export async function parseMeetingDetails(prompt: string, currentTimeString: string): Promise<MeetingDetails> {
  const systemPrompt = `You are a helpful scheduling assistant. Your job is to extract meeting details from a natural language prompt and return them as structured JSON.
The current time is: ${currentTimeString}. Resolve any relative time references (e.g., 'tomorrow', 'next tuesday') based on this current time.
Ensure the start and end times are in valid ISO 8601 format including the timezone offset. 
If the user does not specify an end time but gives a duration, calculate the end time. 
If neither end time nor duration is provided, assume a 30-minute duration.

You must output ONLY valid JSON matching this schema:
{
  "title": "string",
  "startTime": "string (ISO 8601)",
  "endTime": "string (ISO 8601)",
  "description": "string (optional)",
  "attendees": ["string"] (optional)
}`;

  const requestPayload = {
    model: "local-model", // LM Studio ignores this and uses the currently loaded model
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: prompt },
    ],
    temperature: 0.1,
  };

  console.log("\n[LLM Request] Sending to LM Studio:");
  console.log(JSON.stringify(requestPayload, null, 2));

  const response = await client.chat.completions.create(requestPayload as any);

  const content = response.choices[0].message.content;
  
  console.log("\n[LLM Response] Received from LM Studio:");
  console.log(content);

  if (!content) {
    throw new Error("Failed to get response from LM Studio");
  }

  // Robustly extract JSON if the model wrapped it in markdown code blocks
  let jsonString = content.trim();
  if (jsonString.includes("\`\`\`")) {
    const match = jsonString.match(/\`\`\`(?:json)?\s*([\s\S]*?)\s*\`\`\`/);
    if (match) {
      jsonString = match[1];
    }
  }

  try {
    const parsedJson = JSON.parse(jsonString);
    return MeetingDetailsSchema.parse(parsedJson);
  } catch (error: any) {
    console.error("Raw content from LLM:", content);
    throw new Error("Failed to parse the meeting details: " + error.message);
  }
}
