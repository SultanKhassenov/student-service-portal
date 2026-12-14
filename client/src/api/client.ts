import type {
  AuditLogEntry,
  Category,
  Comment,
  FormDataValues,
  Paginated,
  PortalStats,
  Priority,
  RenderedDocument,
  RequestStatus,
  Role,
  ServiceRequest,
  User,
} from '../types';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as {
      error?: { code?: string; message?: string; details?: unknown };
    } | null;
    throw new ApiError(
      res.status,
      body?.error?.code ?? 'HTTP_ERROR',
      body?.error?.message ?? `Request failed with status ${res.status}`,
      body?.error?.details,
    );
  }

  return (await res.json()) as T;
}

export const api = {
  me: () => requestJson<{ user: User }>('/api/auth/me'),

  login: (email: string, password: string) =>
    requestJson<{ user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (payload: { email: string; fullName: string; password: string; department?: string }) =>
    requestJson<{ user: User }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () => requestJson<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  changePassword: (currentPassword: string, newPassword: string) =>
    requestJson<{ ok: boolean }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  listCategories: () => requestJson<{ data: Category[] }>('/api/categories'),

  listRequests: (params: {
    page?: number;
    pageSize?: number;
    status?: string;
    categoryId?: string;
    priority?: string;
    q?: string;
    assignedToMe?: boolean;
  }) => {
    const sp = new URLSearchParams();
    if (params.page) sp.set('page', String(params.page));
    if (params.pageSize) sp.set('pageSize', String(params.pageSize));
    if (params.status) sp.set('status', params.status);
    if (params.categoryId) sp.set('categoryId', params.categoryId);
    if (params.priority) sp.set('priority', params.priority);
    if (params.q) sp.set('q', params.q);
    if (params.assignedToMe) sp.set('assignedToMe', 'true');
    return requestJson<Paginated<ServiceRequest>>(`/api/requests?${sp.toString()}`);
  },

  getStats: () => requestJson<{ data: PortalStats }>('/api/requests/stats'),

  getRequest: (id: number) => requestJson<{ data: ServiceRequest }>(`/api/requests/${id}`),

  getRequestDocument: (id: number) =>
    requestJson<{ data: RenderedDocument }>(`/api/requests/${id}/document`),

  createRequest: (payload: {
    categoryId: number;
    title: string;
    description?: string;
    formData: FormDataValues;
    priority: Priority;
  }) =>
    requestJson<{ data: ServiceRequest }>('/api/requests', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateRequest: (
    id: number,
    payload: { title?: string; description?: string; formData?: FormDataValues; priority?: Priority },
  ) =>
    requestJson<{ data: ServiceRequest }>(`/api/requests/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  transitionRequest: (id: number, status: RequestStatus, note?: string) =>
    requestJson<{ data: ServiceRequest }>(`/api/requests/${id}/transition`, {
      method: 'POST',
      body: JSON.stringify({ status, ...(note ? { note } : {}) }),
    }),

  assignAdvisor: (id: number, advisorId: number) =>
    requestJson<{ data: ServiceRequest }>(`/api/requests/${id}/assign`, {
      method: 'POST',
      body: JSON.stringify({ advisorId }),
    }),

  listComments: (id: number) => requestJson<{ data: Comment[] }>(`/api/requests/${id}/comments`),

  addComment: (id: number, body: string, isInternal = false) =>
    requestJson<{ data: Comment }>(`/api/requests/${id}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body, isInternal }),
    }),

  listAdvisors: () => requestJson<{ data: User[] }>('/api/admin/advisors'),

  listUsers: () => requestJson<{ data: User[] }>('/api/admin/users'),

  updateUser: (id: number, payload: { role?: Role; isActive?: boolean }) =>
    requestJson<{ data: User }>(`/api/admin/users/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  listAuditLogs: (page = 1, action = '') => {
    const sp = new URLSearchParams({ page: String(page), pageSize: '20' });
    if (action) sp.set('action', action);
    return requestJson<Paginated<AuditLogEntry>>(`/api/admin/audit-logs?${sp.toString()}`);
  },
};
