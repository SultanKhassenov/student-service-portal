export type Role = 'student' | 'advisor' | 'admin';

export type RequestStatus =
  | 'submitted'
  | 'in_review'
  | 'needs_info'
  | 'approved'
  | 'rejected'
  | 'closed';

export type Priority = 'low' | 'normal' | 'high';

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
  isActive?: boolean;
  createdAt?: string;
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

export interface PortalStats {
  total: number;
  open: number;
  overdue: number;
  avgResolutionHours: number | null;
  byStatus: Record<RequestStatus, number>;
  byCategory: Array<{ id: number; name: string; count: number }>;
}

export interface PortalEvent {
  type: 'request.created' | 'request.updated' | 'request.transitioned' | 'request.assigned' | 'comment.added';
  requestId: number;
  studentId: number;
  payload: Record<string, unknown>;
  timestamp: string;
}
