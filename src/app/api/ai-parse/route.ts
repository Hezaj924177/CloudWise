import { NextResponse } from 'next/server';
import { parseWorkloadHeuristically } from '@/lib/ai-parser';
import { aiParseSchema, workloadSchema } from '@/lib/validation';

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsedInput = aiParseSchema.safeParse(body);
  if (!parsedInput.success) {
    return NextResponse.json(
      { error: parsedInput.error.flatten().fieldErrors.prompt?.[0] || 'Invalid prompt.' },
      { status: 400 }
    );
  }

  const prompt = parsedInput.data.prompt;
  const hfToken = process.env.HF_API_TOKEN?.trim();
  const hfModel = process.env.HF_MODEL_ID?.trim() || 'mistralai/Mistral-7B-Instruct-v0.3';

  if (hfToken) {
    try {
      const instruction = `Convert this startup workload description into STRICT JSON ONLY (no markdown, no explanation):
{
  "name": string,
  "description": string,
  "workloadType": "College ERP" | "Food Delivery" | "E-commerce" | "Learning Management System" | "Custom Workload",
  "users": integer >= 1,
  "trafficCurve": array of EXACTLY 24 non-negative numbers (requests/sec for hours 00:00..23:00),
  "storageGb": number >= 0,
  "dataOutGb": number >= 0,
  "osControlRequired": boolean,
  "dataOnCampus": boolean,
  "sharedConsortium": boolean
}
Description: ${prompt}
JSON:`;

      const res = await fetch(`https://api-inference.huggingface.co/models/${hfModel}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${hfToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inputs: instruction,
          parameters: { max_new_tokens: 450, temperature: 0.1, return_full_text: false },
        }),
        signal: AbortSignal.timeout(12_000),
      });

      if (res.ok) {
        const data = await res.json();
        const rawText = Array.isArray(data)
          ? String(data[0]?.generated_text ?? '')
          : String(data?.generated_text ?? '');
        const match = rawText.match(/\{[\s\S]*\}/);
        if (match) {
          const validated = workloadSchema.safeParse(JSON.parse(match[0]));
          if (validated.success) {
            return NextResponse.json({
              workload: validated.data,
              source: 'huggingface',
              model: hfModel,
            });
          }
        }
      }
    } catch (err) {
      console.warn('Hugging Face inference unavailable; using deterministic fallback:', err);
    }
  }

  return NextResponse.json({
    workload: parseWorkloadHeuristically(prompt),
    source: 'heuristic_fallback',
    note: hfToken
      ? 'Hugging Face response could not be validated; used built-in parser.'
      : 'HF_API_TOKEN is not set; used built-in keyword parser. Add a free Hugging Face token to enable LLM mode.',
  });
}
