import { APP_METADATA } from '@/config/cloudConfig';

export function buildHealthPayload() {
  const rollNo = process.env.ROLL_NO?.trim() || 'YOUR_ROLL_NUMBER';
  const rawCommit =
    process.env.VERCEL_GIT_COMMIT_SHA ||
    process.env.RENDER_GIT_COMMIT ||
    process.env.COMMIT_SHA ||
    'dev';

  return {
    roll_no: rollNo,
    problem: APP_METADATA.problemNumber,
    commit: rawCommit.slice(0, 7),
  };
}
