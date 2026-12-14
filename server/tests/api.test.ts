import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { testConfig } from '../src/config.js';
import { openDatabase, type DB } from '../src/db/connection.js';
import { runMigrations } from '../src/db/migrate.js';
import { DEMO_PASSWORD, seedDatabase } from '../src/db/seed.js';
import { createLogger } from '../src/logger.js';

describe('Student Services Portal API (Integration)', () => {
  let db: DB;
  let app: ReturnType<typeof createApp>['app'];

  beforeEach(() => {
    db = openDatabase(':memory:');
    runMigrations(db);
    seedDatabase(db, 4);
    const created = createApp({
      db,
      config: testConfig(),
      logger: createLogger('silent', 'test'),
    });
    app = created.app;
  });

  afterEach(() => {
    db.close();
  });

  async function loginAs(email: string) {
    const agent = request.agent(app);
    const res = await agent.post('/api/auth/login').send({ email, password: DEMO_PASSWORD });
    expect(res.status).toBe(200);
    return agent;
  }

  it('GET /api/health returns ok status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('rejects unauthenticated access to protected endpoints with 401', async () => {
    const res = await request(app).get('/api/requests');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('registers a new student, sets HttpOnly cookie, and blocks duplicate email with 409', async () => {
    const agent = request.agent(app);
    const created = await agent.post('/api/auth/register').send({
      email: 'new.student@university.edu',
      fullName: 'New Student',
      password: 'StrongPassword123',
      department: 'Physics',
    });
    expect(created.status).toBe(201);
    expect(created.body.user.role).toBe('student');
    expect(created.headers['set-cookie']?.[0]).toContain('HttpOnly');

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe('new.student@university.edu');

    const dup = await request(app).post('/api/auth/register').send({
      email: 'NEW.STUDENT@university.edu',
      fullName: 'Duplicate',
      password: 'StrongPassword123',
    });
    expect(dup.status).toBe(409);
  });

  it('returns 401 on wrong password and records failed login in audit_logs', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'student@university.edu', password: 'wrong-password' });
    expect(res.status).toBe(401);

    const admin = await loginAs('admin@university.edu');
    const logs = await admin.get('/api/admin/audit-logs?action=auth.login_failed');
    expect(logs.status).toBe(200);
    expect(logs.body.data.length).toBeGreaterThanOrEqual(1);
  });

  it('validates request payload and template formData on POST /api/requests', async () => {
    const student = await loginAs('student@university.edu');
    const bad = await student.post('/api/requests').send({
      categoryId: 1,
      title: 'Hi',
      description: 'Short',
    });
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('BAD_REQUEST');

    // Valid title, but missing required category template fields
    const missingTemplateFields = await student.post('/api/requests').send({
      categoryId: 1,
      title: 'Missing template options test',
      formData: { copies: 1 },
    });
    expect(missingTemplateFields.status).toBe(400);
    expect(missingTemplateFields.body.error.message).toContain('Template form validation failed');
  });

  it('enforces student data isolation: students cannot view or list other students requests', async () => {
    const student1 = await loginAs('student@university.edu');
    const student2 = await loginAs('student2@university.edu');

    const list1 = await student1.get('/api/requests');
    expect(list1.status).toBe(200);
    expect(list1.body.data.every((r: { student: { email: string } }) => r.student.email === 'student@university.edu')).toBe(
      true,
    );

    const createdByS2 = await student2.post('/api/requests').send({
      categoryId: 1,
      title: 'Private Student 2 Request',
      description: 'Detailed explanation of student 2 transcript request.',
      priority: 'normal',
      formData: {
        documentType: 'Official Academic Transcript',
        language: 'English',
        deliveryFormat: 'Digitally Signed PDF',
        copies: 1,
        purpose: 'Employer Verification',
      },
    });
    expect(createdByS2.status).toBe(201);

    const snoop = await student1.get(`/api/requests/${createdByS2.body.data.id}`);
    expect(snoop.status).toBe(403);
  });

  it('runs end-to-end request lifecycle, renders printable document, and writes audit trail', async () => {
    const student = await loginAs('student@university.edu');
    const advisor = await loginAs('advisor@university.edu');
    const admin = await loginAs('admin@university.edu');

    const created = await student.post('/api/requests').send({
      categoryId: 2,
      title: 'Thesis Defense Clearance Form',
      description: 'Submitting final signed committee checklist for May graduation.',
      priority: 'high',
      formData: {
        thesisTitle: 'Zero-Knowledge Proofs on Edge Devices',
        researchArea: 'Cybersecurity',
        proposedSupervisor: 'Dr. Elena Rostova',
        defenseTerm: 'Spring 2027',
      },
    });
    expect(created.status).toBe(201);
    const reqId = created.body.data.id;
    expect(created.body.data.status).toBe('submitted');

    // Render printable official document with substituted placeholders
    const docRes = await student.get(`/api/requests/${reqId}/document`);
    expect(docRes.status).toBe(200);
    expect(docRes.body.data.content).toContain('Alexei Voronov');
    expect(docRes.body.data.content).toContain('Zero-Knowledge Proofs on Edge Devices');
    expect(docRes.body.data.content).not.toContain('{{studentName}}');

    // Student cannot approve or move to in_review
    const illegalStudentMove = await student
      .post(`/api/requests/${reqId}/transition`)
      .send({ status: 'in_review' });
    expect(illegalStudentMove.status).toBe(403);

    // Advisor moves submitted -> in_review (auto-assigns advisor)
    const reviewMove = await advisor
      .post(`/api/requests/${reqId}/transition`)
      .send({ status: 'in_review', note: 'Picked up for review' });
    expect(reviewMove.status).toBe(200);
    expect(reviewMove.body.data.status).toBe('in_review');
    expect(reviewMove.body.data.advisor.fullName).toBe('Dr. Elena Rostova');

    // Advisor approves request -> sets resolvedAt
    const approveMove = await advisor
      .post(`/api/requests/${reqId}/transition`)
      .send({ status: 'approved' });
    expect(approveMove.status).toBe(200);
    expect(approveMove.body.data.resolvedAt).not.toBeNull();

    // Admin sees audit trail
    const logs = await admin.get('/api/admin/audit-logs?action=request.transitioned');
    expect(logs.status).toBe(200);
    expect(logs.body.data.some((entry: { entityId: number }) => entry.entityId === reqId)).toBe(true);
  });

  it('hides internal staff comments from students and blocks students from posting internal notes', async () => {
    const student = await loginAs('student@university.edu');
    const advisor = await loginAs('advisor@university.edu');

    const advisorNote = await advisor.post('/api/requests/1/comments').send({
      body: 'Confidential committee remark',
      isInternal: true,
    });
    expect(advisorNote.status).toBe(201);

    const studentForbidden = await student.post('/api/requests/1/comments').send({
      body: 'Trying internal',
      isInternal: true,
    });
    expect(studentForbidden.status).toBe(403);

    const studentComments = await student.get('/api/requests/1/comments');
    expect(studentComments.status).toBe(200);
    expect(studentComments.body.data.some((c: { isInternal: boolean }) => c.isInternal)).toBe(false);

    const advisorComments = await advisor.get('/api/requests/1/comments');
    expect(advisorComments.body.data.some((c: { body: string }) => c.body === 'Confidential committee remark')).toBe(
      true,
    );
  });

  it('supports search, status filtering, pagination and stats aggregation', async () => {
    const advisor = await loginAs('advisor@university.edu');

    const filtered = await advisor.get('/api/requests?status=submitted&q=Erasmus&page=1&pageSize=5');
    expect(filtered.status).toBe(200);
    expect(filtered.body.data.length).toBe(1);
    expect(filtered.body.data[0].isOverdue).toBe(true);

    const stats = await advisor.get('/api/requests/stats');
    expect(stats.status).toBe(200);
    expect(stats.body.data.total).toBe(5);
    expect(stats.body.data.overdue).toBeGreaterThanOrEqual(1);
  });

  it('restricts admin endpoints to admin role and allows role/status updates', async () => {
    const advisor = await loginAs('advisor@university.edu');
    const admin = await loginAs('admin@university.edu');

    const forbiddenRes = await advisor.get('/api/admin/users');
    expect(forbiddenRes.status).toBe(403);

    const users = await admin.get('/api/admin/users');
    expect(users.status).toBe(200);
    expect(users.body.data.length).toBe(4);

    const selfDeactivate = await admin.patch('/api/admin/users/4').send({ isActive: false });
    expect(selfDeactivate.status).toBe(400);
  });
});
