import { z } from 'zod';
import { WORKLOAD_TYPES } from '@/config/cloudConfig';

export const workloadSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Workload name is required.')
    .max(100, 'Workload name must be 100 characters or fewer.'),
  description: z.string().trim().max(500).optional().default(''),
  workloadType: z.enum(WORKLOAD_TYPES).optional().default('Custom Workload'),
  users: z
    .number({ invalid_type_error: 'Number of users must be a number.' })
    .int('Number of users must be a whole number.')
    .min(1, 'At least 1 user is required.')
    .max(1_000_000, 'Users cannot exceed 1,000,000.'),
  trafficCurve: z
    .array(
      z
        .number({ invalid_type_error: 'Each hourly traffic value must be a number.' })
        .finite('Traffic values must be finite numbers.')
        .min(0, 'Traffic (req/s) cannot be negative.')
        .max(100_000, 'Traffic (req/s) cannot exceed 100,000 per hour.')
    )
    .length(24, 'Traffic curve must contain exactly 24 hourly values (00:00 to 23:00).'),
  storageGb: z
    .number({ invalid_type_error: 'Storage must be a number.' })
    .finite('Storage must be a finite number.')
    .min(0, 'Storage cannot be negative.')
    .max(1_000_000, 'Storage cannot exceed 1,000,000 GB.'),
  dataOutGb: z
    .number({ invalid_type_error: 'Data transfer out must be a number.' })
    .finite('Data transfer out must be a finite number.')
    .min(0, 'Data transfer out cannot be negative.')
    .max(1_000_000, 'Data transfer out cannot exceed 1,000,000 GB.'),
  osControlRequired: z.boolean(),
  dataOnCampus: z.boolean(),
  sharedConsortium: z.boolean().optional().default(false),
});

export const estimateRequestSchema = workloadSchema.partial({ name: true }).transform((data) => ({
  ...data,
  name: data.name && data.name.length > 0 ? data.name : 'API Estimate',
}));

export const aiParseSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(8, 'Please describe your workload in at least a short sentence.')
    .max(1200, 'Description must be 1,200 characters or fewer.'),
});
