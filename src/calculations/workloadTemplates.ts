import type { WorkloadType } from '@/config/cloudConfig';
import type { WorkloadInputData } from '@/types/cloudwise';

export interface WorkloadTemplate {
  id: string;
  label: string;
  workloadType: WorkloadType;
  badge: string;
  summary: string;
  workload: WorkloadInputData;
}

export const WORKLOAD_TEMPLATES: WorkloadTemplate[] = [
  {
    id: 'college-erp',
    label: 'College ERP',
    workloadType: 'College ERP',
    badge: 'Campus',
    summary: 'Heavy 9 AM–4 PM weekday traffic; student records must stay on campus.',
    workload: {
      name: 'ABES College ERP',
      description: 'Attendance, timetable, fee payments, and exam records for students and faculty.',
      workloadType: 'College ERP',
      users: 1200,
      trafficCurve: [
        10, 8, 6, 6, 10, 22, 45, 95, 190, 280, 310, 290,
        240, 260, 275, 250, 180, 120, 80, 55, 42, 30, 20, 14,
      ],
      storageGb: 850,
      dataOutGb: 420,
      osControlRequired: false,
      dataOnCampus: true,
      sharedConsortium: false,
    },
  },
  {
    id: 'food-delivery',
    label: 'Food Delivery',
    workloadType: 'Food Delivery',
    badge: 'Spiky',
    summary: 'Sharp lunch & dinner rushes with quiet late-night hours.',
    workload: {
      name: 'CampusBite Food Delivery',
      description: 'Hyperlocal food ordering app for hostel students with lunch and dinner order spikes.',
      workloadType: 'Food Delivery',
      users: 320,
      trafficCurve: [
        30, 18, 12, 8, 8, 14, 28, 55, 75, 90, 120, 260,
        420, 350, 140, 95, 110, 165, 290, 480, 460, 280, 140, 65,
      ],
      storageGb: 300,
      dataOutGb: 650,
      osControlRequired: false,
      dataOnCampus: false,
      sharedConsortium: false,
    },
  },
  {
    id: 'ecommerce',
    label: 'E-commerce',
    workloadType: 'E-commerce',
    badge: 'High Burst',
    summary: 'Evening flash sale surge requiring OS-level caching & kernel tuning.',
    workload: {
      name: 'Incubation D2C Flash Sale',
      description: 'Direct-to-consumer store running nightly drop sales with custom NGINX/Redis tuning.',
      workloadType: 'E-commerce',
      users: 600,
      trafficCurve: [
        60, 40, 28, 22, 20, 30, 55, 85, 120, 160, 190, 210,
        220, 210, 195, 215, 260, 340, 490, 760, 820, 540, 260, 110,
      ],
      storageGb: 1200,
      dataOutGb: 2400,
      osControlRequired: true,
      dataOnCampus: false,
      sharedConsortium: false,
    },
  },
  {
    id: 'lms',
    label: 'Learning Management System',
    workloadType: 'Learning Management System',
    badge: 'Education',
    summary: 'Lecture video traffic peaks during college labs and evening exam prep.',
    workload: {
      name: 'ABES Smart LMS',
      description: 'Recorded lectures, quizzes, coding assignments, and lab submissions for students.',
      workloadType: 'Learning Management System',
      users: 800,
      trafficCurve: [
        25, 18, 12, 10, 12, 20, 40, 70, 130, 180, 210, 200,
        150, 165, 190, 175, 160, 195, 250, 290, 310, 240, 120, 50,
      ],
      storageGb: 2000,
      dataOutGb: 1800,
      osControlRequired: false,
      dataOnCampus: false,
      sharedConsortium: true,
    },
  },
  {
    id: 'custom',
    label: 'Custom Workload',
    workloadType: 'Custom Workload',
    badge: 'Custom',
    summary: 'Start from a clean baseline and customize all 24 hourly traffic values.',
    workload: {
      name: 'My Startup Workload',
      description: 'Custom hourly request curve for a new startup idea.',
      workloadType: 'Custom Workload',
      users: 100,
      trafficCurve: [
        15, 12, 10, 10, 12, 20, 35, 55, 80, 110, 125, 120,
        105, 115, 125, 120, 100, 85, 70, 60, 48, 35, 25, 18,
      ],
      storageGb: 200,
      dataOutGb: 300,
      osControlRequired: false,
      dataOnCampus: false,
      sharedConsortium: false,
    },
  },
];

export const DEFAULT_WORKLOAD: WorkloadInputData = WORKLOAD_TEMPLATES[1].workload;
