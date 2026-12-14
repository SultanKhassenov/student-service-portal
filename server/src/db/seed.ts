import bcrypt from 'bcryptjs';
import type { TemplateField } from '../domain/types.js';
import type { DB } from './connection.js';
import { nowIso } from './connection.js';

export interface SeedResult {
  seeded: boolean;
  users: number;
  categories: number;
  requests: number;
}

export const DEMO_PASSWORD = 'Password123!';

interface CategorySeed {
  slug: string;
  name: string;
  description: string;
  slaDays: number;
  formSchema: TemplateField[];
  documentTemplate: string;
}

const CATEGORIES: CategorySeed[] = [
  {
    slug: 'academic-transcript',
    name: 'Academic Transcript & Enrollment',
    description: 'Official transcripts, enrollment verification, and GPA certificates.',
    slaDays: 3,
    formSchema: [
      { key: 'documentType', label: 'Document Type', type: 'select', required: true, options: ['Official Academic Transcript', 'Enrollment Verification Certificate', 'GPA Standing Letter'] },
      { key: 'language', label: 'Document Language', type: 'select', required: true, options: ['English', 'Russian', 'Bilingual (EN/RU)'] },
      { key: 'deliveryFormat', label: 'Delivery Format', type: 'select', required: true, options: ['Digitally Signed PDF', 'Stamped Paper Copy', 'Both PDF & Paper'] },
      { key: 'copies', label: 'Number of Copies', type: 'number', required: true, min: 1, max: 5 },
      { key: 'purpose', label: 'Submission Purpose', type: 'select', required: true, options: ['International Exchange (Erasmus)', 'Visa / Embassy', 'Employer Verification', 'Scholarship Application'] },
    ],
    documentTemplate: `UNIVERSITY REGISTRAR OFFICE
OFFICIAL APPLICATION FOR ACADEMIC RECORD (#{{requestId}})

Applicant: {{studentName}} ({{studentEmail}})
Department / Program: {{department}}
Submitted: {{createdAt}} | Status: {{status}}

REQUESTED SERVICE PARAMETERS:
- Document Type: {{field.documentType}}
- Language: {{field.language}}
- Delivery Format: {{field.deliveryFormat}}
- Copies Requested: {{field.copies}}
- Purpose: {{field.purpose}}

Additional Applicant Notes:
{{description}}

Reviewed By: {{advisorName}}
Resolution Date: {{resolvedAt}}`,
  },
  {
    slug: 'thesis-approval',
    name: 'Thesis & Research Proposal',
    description: 'Topic registration, supervisor assignment, and defense clearance.',
    slaDays: 5,
    formSchema: [
      { key: 'thesisTitle', label: 'Proposed Thesis Title', type: 'text', required: true, placeholder: 'Full working title of the Master thesis' },
      { key: 'researchArea', label: 'Research Area', type: 'select', required: true, options: ['Distributed Systems', 'Machine Learning & NLP', 'Cybersecurity', 'Software Engineering', 'Data Analytics'] },
      { key: 'proposedSupervisor', label: 'Proposed Supervisor', type: 'text', required: true, placeholder: 'e.g. Dr. Elena Rostova' },
      { key: 'defenseTerm', label: 'Expected Defense Term', type: 'select', required: true, options: ['Spring 2027', 'Summer 2027', 'Fall 2027'] },
    ],
    documentTemplate: `GRADUATE RESEARCH COMMITTEE
THESIS TOPIC REGISTRATION FORM (#{{requestId}})

Candidate: {{studentName}} ({{studentEmail}})
Department: {{department}}
Submission Date: {{createdAt}} | Current Status: {{status}}

THESIS SPECIFICATION:
- Working Title: {{field.thesisTitle}}
- Research Domain: {{field.researchArea}}
- Proposed Supervisor: {{field.proposedSupervisor}}
- Target Defense Term: {{field.defenseTerm}}

Scope & Abstract Summary:
{{description}}

Committee Reviewer: {{advisorName}}
Decision Date: {{resolvedAt}}`,
  },
  {
    slug: 'tuition-scholarship',
    name: 'Scholarship & Tuition Waiver',
    description: 'Merit stipends, grant disbursements, and fee deferrals.',
    slaDays: 7,
    formSchema: [
      { key: 'programType', label: 'Scholarship / Aid Type', type: 'select', required: true, options: ['Graduate Merit Fellowship', 'Research Assistant Stipend', 'Tuition Fee Deferral'] },
      { key: 'semester', label: 'Academic Term', type: 'select', required: true, options: ['Spring 2027', 'Fall 2027'] },
      { key: 'currentGpa', label: 'Current Cumulative GPA (out of 5.0)', type: 'number', required: true, min: 2, max: 5 },
      { key: 'publicationsCount', label: 'Peer-Reviewed Publications', type: 'number', required: true, min: 0, max: 50 },
    ],
    documentTemplate: `FINANCIAL AID & SCHOLARSHIP BOARD
STIPEND & WAIVER APPLICATION (#{{requestId}})

Student: {{studentName}} ({{studentEmail}})
Department: {{department}}
Filed At: {{createdAt}} | Status: {{status}}

FINANCIAL & ACADEMIC DETAILS:
- Aid Program: {{field.programType}}
- Target Term: {{field.semester}}
- Cumulative GPA: {{field.currentGpa}} / 5.0
- Publications Count: {{field.publicationsCount}}

Supporting Justification:
{{description}}

Authorized Reviewer: {{advisorName}}
Approval Date: {{resolvedAt}}`,
  },
  {
    slug: 'dormitory-housing',
    name: 'Campus Housing & Dormitory',
    description: 'Room transfers, maintenance requests, and residence extensions.',
    slaDays: 4,
    formSchema: [
      { key: 'housingAction', label: 'Housing Request Type', type: 'select', required: true, options: ['Room Transfer', 'Residence Contract Extension', 'Quiet Study Wing Allocation'] },
      { key: 'building', label: 'Preferred Building', type: 'select', required: true, options: ['Dormitory Building 1', 'Dormitory Building 2', 'Dormitory Building 3 (Graduate Wing)'] },
      { key: 'roomType', label: 'Room Occupancy', type: 'select', required: true, options: ['Single Study Room', 'Shared Double Room'] },
      { key: 'moveInDate', label: 'Effective Date', type: 'date', required: true },
    ],
    documentTemplate: `CAMPUS HOUSING ADMINISTRATION
RESIDENCE REQUEST SLIP (#{{requestId}})

Resident: {{studentName}} ({{studentEmail}})
Department: {{department}}
Date Filed: {{createdAt}} | Status: {{status}}

ACCOMMODATION PARAMETERS:
- Action Requested: {{field.housingAction}}
- Dormitory Building: {{field.building}}
- Room Type: {{field.roomType}}
- Requested Effective Date: {{field.moveInDate}}

Notes:
{{description}}

Housing Officer: {{advisorName}}
Processed Date: {{resolvedAt}}`,
  },
  {
    slug: 'it-campus-access',
    name: 'IT & Laboratory Access',
    description: 'VPN credentials, GPU cluster quotas, and smart-card access.',
    slaDays: 2,
    formSchema: [
      { key: 'resourceType', label: 'IT / Lab Resource', type: 'select', required: true, options: ['GPU Compute Cluster (A100)', 'University Research VPN', 'Lab Smart-Card Access'] },
      { key: 'projectCode', label: 'Course / Research Project Code', type: 'text', required: true, placeholder: 'e.g. CAPSTONE-2027' },
      { key: 'durationDays', label: 'Requested Access Duration (days)', type: 'number', required: true, min: 7, max: 365 },
      { key: 'accessStart', label: 'Start Date', type: 'date', required: true },
    ],
    documentTemplate: `CAMPUS IT & INFRASTRUCTURE DIRECTORATE
ACCESS PROVISIONING ORDER (#{{requestId}})

Requester: {{studentName}} ({{studentEmail}})
Department: {{department}}
Requested At: {{createdAt}} | Status: {{status}}

PROVISIONING SPECIFICATION:
- Resource: {{field.resourceType}}
- Project Code: {{field.projectCode}}
- Duration (days): {{field.durationDays}}
- Start Date: {{field.accessStart}}

Technical Justification:
{{description}}

Approving Staff: {{advisorName}}
Provisioned Date: {{resolvedAt}}`,
  },
];

export function seedDatabase(db: DB, bcryptRounds = 10): SeedResult {
  const existingUsers = (db.prepare('SELECT COUNT(*) FROM users').pluck().get() as number) ?? 0;
  if (existingUsers > 0) {
    return { seeded: false, users: existingUsers, categories: 0, requests: 0 };
  }

  const hash = bcrypt.hashSync(DEMO_PASSWORD, bcryptRounds);
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();

  db.transaction(() => {
    const insertUser = db.prepare(`
      INSERT INTO users (email, full_name, password_hash, role, department, is_active, created_at)
      VALUES (?, ?, ?, ?, ?, 1, ?)
    `);

    const s1 = Number(
      insertUser.run('student@university.edu', 'Alexei Voronov', hash, 'student', 'Computer Science', hoursAgo(240))
        .lastInsertRowid,
    );
    const s2 = Number(
      insertUser.run('student2@university.edu', 'Daria Morozova', hash, 'student', 'Data Engineering', hoursAgo(220))
        .lastInsertRowid,
    );
    const adv1 = Number(
      insertUser.run('advisor@university.edu', 'Dr. Elena Rostova', hash, 'advisor', 'Student Academic Office', hoursAgo(300))
        .lastInsertRowid,
    );
    const adm1 = Number(
      insertUser.run('admin@university.edu', 'Marcus Vance', hash, 'admin', 'University Administration', hoursAgo(400))
        .lastInsertRowid,
    );

    const insertCat = db.prepare(`
      INSERT INTO categories (slug, name, description, sla_days, form_schema, document_template)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    const catIds: Record<string, number> = {};
    for (const c of CATEGORIES) {
      catIds[c.slug] = Number(
        insertCat.run(
          c.slug,
          c.name,
          c.description,
          c.slaDays,
          JSON.stringify(c.formSchema),
          c.documentTemplate,
        ).lastInsertRowid,
      );
    }

    const insertReq = db.prepare(`
      INSERT INTO requests (student_id, advisor_id, category_id, title, description, form_data, priority, status, created_at, updated_at, resolved_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const r1 = Number(
      insertReq.run(
        s1,
        adv1,
        catIds['thesis-approval'],
        'Master Thesis Topic Approval: Distributed Consensus',
        'Requesting formal approval for thesis topic under supervision of Prof. Rostova.',
        JSON.stringify({
          thesisTitle: 'Byzantine Fault Tolerant Consensus in Geo-Distributed DAGs',
          researchArea: 'Distributed Systems',
          proposedSupervisor: 'Dr. Elena Rostova',
          defenseTerm: 'Spring 2027',
        }),
        'high',
        'in_review',
        hoursAgo(36),
        hoursAgo(12),
        null,
      ).lastInsertRowid,
    );

    const r2 = Number(
      insertReq.run(
        s1,
        null,
        catIds['academic-transcript'],
        'Official English Transcript for Erasmus Exchange',
        'Needed for partner university submission deadline next Friday.',
        JSON.stringify({
          documentType: 'Official Academic Transcript',
          language: 'English',
          deliveryFormat: 'Both PDF & Paper',
          copies: 2,
          purpose: 'International Exchange (Erasmus)',
        }),
        'high',
        'submitted',
        hoursAgo(96),
        hoursAgo(96),
        null,
      ).lastInsertRowid,
    );

    const r3 = Number(
      insertReq.run(
        s1,
        adv1,
        catIds['it-campus-access'],
        'GPU Cluster Quota Increase for Capstone Training',
        'Running integration benchmarks and SQLite/API latency tests on Lab-B nodes.',
        JSON.stringify({
          resourceType: 'GPU Compute Cluster (A100)',
          projectCode: 'CAPSTONE-2027',
          durationDays: 60,
          accessStart: '2026-12-15',
        }),
        'normal',
        'needs_info',
        hoursAgo(28),
        hoursAgo(6),
        null,
      ).lastInsertRowid,
    );

    const r4 = Number(
      insertReq.run(
        s2,
        adv1,
        catIds['tuition-scholarship'],
        'Graduate Research Merit Stipend Renewal',
        'Submitting updated publication list and GPA confirmation for Spring semester renewal.',
        JSON.stringify({
          programType: 'Graduate Merit Fellowship',
          semester: 'Spring 2027',
          currentGpa: 4.92,
          publicationsCount: 3,
        }),
        'normal',
        'approved',
        hoursAgo(120),
        hoursAgo(24),
        hoursAgo(24),
      ).lastInsertRowid,
    );

    insertReq.run(
      s2,
      adv1,
      catIds['dormitory-housing'],
      'Dormitory Building 3 Quiet Wing Transfer',
      'Requesting single-occupancy study room on 4th floor for thesis writing period.',
      JSON.stringify({
        housingAction: 'Quiet Study Wing Allocation',
        building: 'Dormitory Building 3 (Graduate Wing)',
        roomType: 'Single Study Room',
        moveInDate: '2027-01-10',
      }),
      'low',
      'closed',
      hoursAgo(180),
      hoursAgo(72),
      hoursAgo(72),
    );

    const insertComment = db.prepare(`
      INSERT INTO comments (request_id, author_id, body, is_internal, created_at)
      VALUES (?, ?, ?, ?, ?)
    `);

    insertComment.run(r1, s1, 'Attached preliminary bibliography and architecture outline in department folder.', 0, hoursAgo(30));
    insertComment.run(r1, adv1, 'Reviewed proposal scope; forwarding to committee chair for final sign-off.', 0, hoursAgo(12));
    insertComment.run(r1, adv1, 'Internal note: verify lab GPU allocation before approving.', 1, hoursAgo(11));
    insertComment.run(r3, adv1, 'Please specify your project code and expected runtime hours per job.', 0, hoursAgo(6));
    insertComment.run(r4, adv1, 'All criteria verified. Stipend renewal approved.', 0, hoursAgo(24));

    const insertAudit = db.prepare(`
      INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details, ip, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insertAudit.run(s1, 'request.created', 'request', r1, JSON.stringify({ status: 'submitted' }), '127.0.0.1', hoursAgo(36));
    insertAudit.run(adv1, 'request.transitioned', 'request', r1, JSON.stringify({ from: 'submitted', to: 'in_review' }), '127.0.0.1', hoursAgo(12));
    insertAudit.run(s1, 'request.created', 'request', r2, JSON.stringify({ status: 'submitted' }), '127.0.0.1', hoursAgo(96));
    insertAudit.run(adv1, 'request.transitioned', 'request', r4, JSON.stringify({ from: 'in_review', to: 'approved' }), '127.0.0.1', hoursAgo(24));
    insertAudit.run(adm1, 'system.seeded', 'system', null, JSON.stringify({ version: '001', at: nowIso() }), '127.0.0.1', hoursAgo(1));
  })();

  return { seeded: true, users: 4, categories: CATEGORIES.length, requests: 5 };
}
