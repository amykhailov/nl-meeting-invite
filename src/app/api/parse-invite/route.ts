import { NextRequest, NextResponse } from "next/server";
import { parseMeetingDetails } from "@/lib/llm";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { prompt } = body;

    if (!prompt || typeof prompt !== "string") {
      return NextResponse.json({ error: "A prompt string is required." }, { status: 400 });
    }

    const currentTimeString = new Date().toISOString();
    const result = await parseMeetingDetails(prompt, currentTimeString);

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Error parsing meeting details:", error);
    return NextResponse.json(
      { error: "Failed to parse meeting details.", details: error.message },
      { status: 500 }
    );
  }
}
