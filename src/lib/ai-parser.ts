import type { WorkloadType } from '@/config/cloudConfig';
import type { WorkloadInputData } from '@/types/cloudwise';

/**
 * Deterministic keyword-based natural language fallback parser.
 * Used when HF_API_TOKEN is not configured or the external API times out.
 */
export function parseWorkloadHeuristically(prompt: string): WorkloadInputData {
  const lower = prompt.toLowerCase();

  let users = 150;
  const usersMatch = lower.match(
    /(\d[\d,]*)\s*(?:users?|students?|employees?|members?|people|customers?|staff)/
  );
  if (usersMatch) {
    users = Math.min(1_000_000, Math.max(1, parseInt(usersMatch[1].replace(/,/g, ''), 10)));
  }

  let storageGb = 250;
  const storageTbMatch = lower.match(
    /(\d+(?:\.\d+)?)\s*tb\s*(?:of\s*)?(?:storage|data|disk|database|db|files?)?/
  );
  const storageGbMatch = lower.match(
    /(\d+(?:\.\d+)?)\s*gb\s*(?:of\s*)?(?:storage|disk|database|db|files?)/
  );
  if (storageTbMatch) {
    storageGb = Math.round(parseFloat(storageTbMatch[1]) * 1024);
  } else if (storageGbMatch) {
    storageGb = Math.round(parseFloat(storageGbMatch[1]));
  }

  let dataOutGb = Math.round(Math.max(100, storageGb * 0.6));
  const egressMatch = lower.match(
    /(\d+(?:\.\d+)?)\s*(tb|gb)\s*(?:of\s*)?(?:data[\s-]*out|egress|bandwidth|transfer|traffic out)/
  );
  if (egressMatch) {
    const val = parseFloat(egressMatch[1]);
    dataOutGb = Math.round(egressMatch[2] === 'tb' ? val * 1024 : val);
  }

  let peakRps = Math.max(80, Math.round(users * 0.35));
  const rpsMatch = lower.match(
    /(\d[\d,]*)\s*(?:req(?:uests?)?\/s|rps|requests?\s+per\s+second)/
  );
  if (rpsMatch) {
    peakRps = Math.min(50_000, Math.max(1, parseInt(rpsMatch[1].replace(/,/g, ''), 10)));
  }

  const osControlRequired =
    /\b(os|root|kernel|custom linux|ssh|docker host|bare metal|driver|nginx|redis|windows server|full control)\b/.test(
      lower
    ) && !/\bno os\b|\bwithout os\b|\bmanaged\b/.test(lower);

  const dataOnCampus =
    /\b(on[\s-]*campus|on[\s-]*prem|local server|in[\s-]*house|compliance|confidential|stay on campus|residency|college server)\b/.test(
      lower
    ) && !/\bno residency\b|\bpublic cloud\b/.test(lower);

  const sharedConsortium =
    /\b(consortium|partner colleges?|shared across|multiple colleges?|inter[\s-]*college|community cloud)\b/.test(
      lower
    );

  let workloadType: WorkloadType = 'Custom Workload';
  let curveShape: number[];

  if (/\b(food|delivery|lunch|dinner|restaurant|canteen|meal)\b/.test(lower)) {
    workloadType = 'Food Delivery';
    curveShape = [
      0.06, 0.04, 0.03, 0.02, 0.02, 0.04, 0.07, 0.12, 0.16, 0.2, 0.26, 0.58,
      0.9, 0.72, 0.3, 0.2, 0.24, 0.35, 0.62, 1.0, 0.94, 0.55, 0.28, 0.14,
    ];
  } else if (/\b(erp|college|university|campus|attendance|exam)\b/.test(lower)) {
    workloadType = 'College ERP';
    curveShape = [
      0.04, 0.03, 0.02, 0.02, 0.03, 0.07, 0.15, 0.32, 0.65, 0.92, 1.0, 0.94,
      0.78, 0.85, 0.9, 0.82, 0.58, 0.38, 0.25, 0.17, 0.12, 0.09, 0.06, 0.05,
    ];
  } else if (/\b(lms|learning|course|lecture|quiz|education|classroom)\b/.test(lower)) {
    workloadType = 'Learning Management System';
    curveShape = [
      0.08, 0.06, 0.04, 0.03, 0.04, 0.06, 0.13, 0.23, 0.42, 0.58, 0.68, 0.65,
      0.48, 0.53, 0.61, 0.56, 0.52, 0.63, 0.81, 0.94, 1.0, 0.77, 0.39, 0.16,
    ];
  } else if (/\b(e-?commerce|shop|store|flash|sale|spike|burst|checkout)\b/.test(lower)) {
    workloadType = 'E-commerce';
    curveShape = [
      0.07, 0.05, 0.04, 0.03, 0.03, 0.04, 0.07, 0.11, 0.16, 0.22, 0.26, 0.28,
      0.29, 0.27, 0.25, 0.28, 0.34, 0.45, 0.65, 0.92, 1.0, 0.68, 0.32, 0.14,
    ];
  } else {
    curveShape = [
      0.18, 0.15, 0.14, 0.14, 0.16, 0.22, 0.35, 0.52, 0.74, 0.9, 0.96, 1.0,
      0.92, 0.94, 0.98, 0.95, 0.85, 0.72, 0.6, 0.5, 0.42, 0.34, 0.26, 0.21,
    ];
  }

  const trafficCurve = curveShape.map((ratio) => Math.max(1, Math.round(peakRps * ratio)));
  const words = prompt.replace(/[^a-zA-Z0-9\s-]/g, ' ').trim().split(/\s+/).slice(0, 5).join(' ');
  const name = words.length >= 3 ? `${words.charAt(0).toUpperCase()}${words.slice(1)}` : 'AI Parsed Workload';

  return {
    name: name.slice(0, 80),
    description: prompt.trim().slice(0, 400),
    workloadType,
    users,
    trafficCurve,
    storageGb: Math.max(1, storageGb),
    dataOutGb: Math.max(0, dataOutGb),
    osControlRequired,
    dataOnCampus,
    sharedConsortium,
  };
}
