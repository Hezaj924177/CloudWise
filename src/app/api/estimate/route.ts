import { NextResponse } from 'next/server';
import { calculateEstimate } from '@/calculations/costCalculator';
import { estimateRequestSchema } from '@/lib/validation';

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = estimateRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: 'Validation failed. Please check the workload input fields.',
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const estimate = calculateEstimate(parsed.data);
  return NextResponse.json(estimate, { status: 200 });
}
