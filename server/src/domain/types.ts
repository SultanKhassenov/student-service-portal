export const ROLES = ['student', 'advisor', 'admin'] as const;
export type Role = (typeof ROLES)[number];

export const REQUEST_STATUSES = [
  'submitted',
  'in_review',
  'needs_info',
  'approved',
  'rejected',
  'closed',
] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

export const OPEN_STATUSES: readonly RequestStatus[] = ['submitted', 'in_review', 'needs_info'];

export const PRIORITIES = ['low', 'normal', 'high'] as const;
export type Priority = (typeof PRIORITIES)[number];

export interface TemplateField {
  key: string;
  label: string;
  type: 'text' | 'select' | 'number' | 'date';
  required: boolean;
  options?: string[];
  min?: number;
  max?: number;
  placeholder?: string;
}

export type FormDataValues = Record<string, string | number>;

export interface User {
  id: number;
  email: string;
  fullName: string;
  role: Role;
  department: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface Category {
  id: number;
  slug: string;
  name: string;
  description: string;
  slaDays: number;
  formSchema: TemplateField[];
  documentTemplate: string;
}

export interface ServiceRequest {
  id: number;
  title: string;
  description: string;
  priority: Priority;
  status: RequestStatus;
  formData: FormDataValues;
  category: { id: number; name: string; slug: string; slaDays: number; formSchema: TemplateField[] };
  student: { id: number; fullName: string; email: string; department: string | null };
  advisor: { id: number; fullName: string } | null;
  commentCount: number;
  isOverdue: boolean;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
}

export interface RenderedDocument {
  requestId: number;
  documentTitle: string;
  content: string;
  generatedAt: string;
}

export interface Comment {
  id: number;
  requestId: number;
  author: { id: number; fullName: string; role: Role };
  body: string;
  isInternal: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: number;
  actor: { id: number; fullName: string } | null;
  action: string;
  entityType: string;
  entityId: number | null;
  details: Record<string, unknown> | null;
  ip: string | null;
  createdAt: string;
}

export interface Paginated<T> {
  data: T[];
  meta: { page: number; pageSize: number; total: number; totalPages: number };
}

export function paginate<T>(data: T[], total: number, page: number, pageSize: number): Paginated<T> {
  return {
    data,
    meta: { page, pageSize, total, totalPages: Math.max(1, Math.ceil(total / pageSize)) },
  };
}
