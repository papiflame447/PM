import OpenAI from "openai";

export async function getAssistantResponse(input: { message: string; systemPrompt: string }) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    return `Acknowledged. ${input.message}. Please contact your assigned worker for urgent issues.`;
  }

  const client = new OpenAI({ apiKey: key });
  const completion = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: input.systemPrompt },
      { role: "user", content: input.message }
    ]
  });

  return completion.choices[0]?.message?.content ?? "I am sorry, I could not answer right now.";
}
