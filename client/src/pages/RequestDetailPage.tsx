import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useOutletContext, useParams } from 'react-router-dom';
import { X } from 'lucide-react';
import { api, ApiError } from '../api/client';
import { PriorityBadge, RoleBadge, StatusBadge } from '../components/Badges';
import { useAuth } from '../context/AuthContext';
import type {
  Comment,
  FormDataValues,
  Priority,
  RenderedDocument,
  RequestStatus,
  ServiceRequest,
  User,
} from '../types';
import { formatRelativeDate, getAllowedTransitions } from '../utils/workflow';

export function RequestDetailPage() {
  const { id } = useParams();
  const requestId = Number(id);
  const { user } = useAuth();
  const { eventTick } = useOutletContext<{ eventTick: number }>();

  const [item, setItem] = useState<ServiceRequest | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [advisors, setAdvisors] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [commentBody, setCommentBody] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [transitionNote, setTransitionNote] = useState('');
  const [busy, setBusy] = useState(false);

  // Printable document modal state
  const [docModal, setDocModal] = useState<RenderedDocument | null>(null);

  // Inline Edit state
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPriority, setEditPriority] = useState<Priority>('normal');
  const [editFormData, setEditFormData] = useState<FormDataValues>({});

  const load = useCallback(async () => {
    if (!Number.isInteger(requestId) || requestId <= 0) {
      setError('Invalid request ID');
      setLoading(false);
      return;
    }

    try {
      setError(null);
      const [reqRes, commRes] = await Promise.all([
        api.getRequest(requestId),
        api.listComments(requestId),
      ]);
      setItem(reqRes.data);
      setComments(commRes.data);

      if (user && user.role !== 'student') {
        const advRes = await api.listAdvisors();
        setAdvisors(advRes.data);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to load request details');
    } finally {
      setLoading(false);
    }
  }, [requestId, user]);

  useEffect(() => {
    void load();
  }, [load, eventTick]);

  function startEditing() {
    if (!item) return;
    setEditTitle(item.title);
    setEditDesc(item.description);
    setEditPriority(item.priority);
    setEditFormData({ ...item.formData });
    setEditing(true);
  }

  async function handleSaveEdit(e: FormEvent) {
    e.preventDefault();
    setActionError(null);
    setBusy(true);
    try {
      const res = await api.updateRequest(requestId, {
        title: editTitle,
        description: editDesc,
        priority: editPriority,
        formData: editFormData,
      });
      setItem(res.data);
      setEditing(false);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Failed to save changes');
    } finally {
      setBusy(false);
    }
  }

  async function handleOpenDocument() {
    setActionError(null);
    setBusy(true);
    try {
      const res = await api.getRequestDocument(requestId);
      setDocModal(res.data);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Failed to generate document');
    } finally {
      setBusy(false);
    }
  }

  async function handleTransition(nextStatus: RequestStatus) {
    setActionError(null);
    setBusy(true);
    try {
      const res = await api.transitionRequest(requestId, nextStatus, transitionNote.trim() || undefined);
      setItem(res.data);
      setTransitionNote('');
      const commRes = await api.listComments(requestId);
      setComments(commRes.data);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Status transition failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleAssign(advisorId: number) {
    if (!advisorId) return;
    setActionError(null);
    setBusy(true);
    try {
      const res = await api.assignAdvisor(requestId, advisorId);
      setItem(res.data);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Failed to assign advisor');
    } finally {
      setBusy(false);
    }
  }

  async function handleAddComment(e: FormEvent) {
    e.preventDefault();
    if (!commentBody.trim()) return;
    setActionError(null);
    setBusy(true);
    try {
      const res = await api.addComment(requestId, commentBody.trim(), isInternal);
      setComments((prev) => [...prev, res.data]);
      setCommentBody('');
      setIsInternal(false);
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Failed to post comment');
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <div className="state-box">Loading request details...</div>;
  if (error || !item) {
    return (
      <div className="state-box error">
        <p>{error ?? 'Request not found'}</p>
        <Link to="/requests" className="btn btn-secondary btn-sm">
          ← Back to Requests
        </Link>
      </div>
    );
  }

  const transitions = user ? getAllowedTransitions(item.status, user.role) : [];
  const canEdit =
    user &&
    (user.role !== 'student' || ['submitted', 'needs_info'].includes(item.status));

  return (
    <div className="page-stack">
      <div className="detail-topbar-row no-print">
        <div className="breadcrumb">
          <Link to="/requests">Service Requests</Link> / <span>#{item.id}</span>
        </div>
        <div className="detail-top-actions">
          {canEdit && !editing && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={startEditing}>
              Edit Application
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={busy}
            onClick={() => void handleOpenDocument()}
          >
            Official Document / Print
          </button>
        </div>
      </div>

      {actionError && <div className="alert alert-danger no-print">{actionError}</div>}

      <div className="detail-grid no-print">
        <div className="page-stack">
          <section className="card">
            {editing ? (
              <form onSubmit={handleSaveEdit} className="page-stack">
                <div className="card-header">
                  <h2>Edit Application</h2>
                </div>
                <div className="form-row">
                  <label className="form-field">
                    <span>Subject / Title</span>
                    <input
                      type="text"
                      required
                      minLength={5}
                      maxLength={160}
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                    />
                  </label>
                  <label className="form-field">
                    <span>Priority</span>
                    <select
                      value={editPriority}
                      onChange={(e) => setEditPriority(e.target.value as Priority)}
                    >
                      <option value="low">Low</option>
                      <option value="normal">Normal</option>
                      <option value="high">High</option>
                    </select>
                  </label>
                </div>

                {item.category.formSchema.length > 0 && (
                  <div className="template-grid">
                    {item.category.formSchema.map((field) => (
                      <label key={field.key} className="form-field">
                        <span>{field.label}</span>
                        {field.type === 'select' ? (
                          <select
                            required={field.required}
                            value={String(editFormData[field.key] ?? '')}
                            onChange={(e) =>
                              setEditFormData((prev) => ({ ...prev, [field.key]: e.target.value }))
                            }
                          >
                            {field.options?.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type={field.type}
                            required={field.required}
                            min={field.min}
                            max={field.max}
                            step={field.type === 'number' ? 'any' : undefined}
                            value={String(editFormData[field.key] ?? '')}
                            onChange={(e) =>
                              setEditFormData((prev) => ({
                                ...prev,
                                [field.key]:
                                  field.type === 'number' && e.target.value !== ''
                                    ? Number(e.target.value)
                                    : e.target.value,
                              }))
                            }
                          />
                        )}
                      </label>
                    ))}
                  </div>
                )}

                <label className="form-field">
                  <span>Additional Notes</span>
                  <textarea
                    rows={3}
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                  />
                </label>

                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setEditing(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                    Save Changes
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="detail-badges">
                  <StatusBadge status={item.status} />
                  <PriorityBadge priority={item.priority} />
                  {item.isOverdue && <span className="overdue-tag">SLA Overdue</span>}
                </div>
                <h1 className="detail-title">{item.title}</h1>
                {item.description && <p className="detail-description">{item.description}</p>}

                {item.category.formSchema.length > 0 && (
                  <div className="params-section">
                    <h3>Submitted Template Parameters</h3>
                    <dl className="params-grid">
                      {item.category.formSchema.map((field) => (
                        <div key={field.key} className="param-item">
                          <dt>{field.label}</dt>
                          <dd>{String(item.formData[field.key] ?? '—')}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}
              </>
            )}
          </section>

          <section className="card">
            <div className="card-header">
              <h2>Conversation &amp; Notes ({comments.length})</h2>
            </div>

            <div className="comment-list">
              {comments.length === 0 ? (
                <p className="empty-text">No comments posted yet.</p>
              ) : (
                comments.map((c) => (
                  <div key={c.id} className={`comment-item ${c.isInternal ? 'comment-internal' : ''}`}>
                    <div className="comment-top">
                      <strong>{c.author.fullName}</strong>
                      <RoleBadge role={c.author.role} />
                      {c.isInternal && <span className="badge internal-badge">Internal Staff Note</span>}
                      <span className="comment-time">{formatRelativeDate(c.createdAt)}</span>
                    </div>
                    <p className="comment-body">{c.body}</p>
                  </div>
                ))
              )}
            </div>

            <form onSubmit={handleAddComment} className="comment-form">
              <textarea
                rows={3}
                required
                placeholder="Write a reply or status update..."
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
              />
              <div className="comment-form-footer">
                {user?.role !== 'student' ? (
                  <label className="checkbox-label">
                    <input
                      type="checkbox"
                      checked={isInternal}
                      onChange={(e) => setIsInternal(e.target.checked)}
                    />
                    <span>Internal staff note (hidden from student)</span>
                  </label>
                ) : (
                  <span />
                )}
                <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                  Post Comment
                </button>
              </div>
            </form>
          </section>
        </div>

        <aside className="page-stack">
          <section className="card">
            <div className="card-header">
              <h2>Request Metadata</h2>
            </div>
            <dl className="meta-list">
              <div>
                <dt>Student</dt>
                <dd>{item.student.fullName}</dd>
              </div>
              <div>
                <dt>Department</dt>
                <dd>{item.student.department ?? '—'}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{item.student.email}</dd>
              </div>
              <div>
                <dt>Service Template</dt>
                <dd>
                  {item.category.name} (SLA {item.category.slaDays}d)
                </dd>
              </div>
              <div>
                <dt>Assigned Advisor</dt>
                <dd>{item.advisor?.fullName ?? 'Unassigned'}</dd>
              </div>
              <div>
                <dt>Created</dt>
                <dd>{new Date(item.createdAt).toLocaleString()}</dd>
              </div>
              {item.resolvedAt && (
                <div>
                  <dt>Resolved</dt>
                  <dd>{new Date(item.resolvedAt).toLocaleString()}</dd>
                </div>
              )}
            </dl>
          </section>

          {user && user.role !== 'student' && (
            <section className="card">
              <div className="card-header">
                <h2>Advisor Assignment</h2>
              </div>
              <select
                value={item.advisor?.id ?? ''}
                disabled={busy}
                onChange={(e) => void handleAssign(Number(e.target.value))}
              >
                <option value="" disabled>
                  Select advisor...
                </option>
                {advisors.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.fullName} ({a.role})
                  </option>
                ))}
              </select>
            </section>
          )}

          {transitions.length > 0 && (
            <section className="card">
              <div className="card-header">
                <h2>Workflow Actions</h2>
              </div>
              <input
                type="text"
                placeholder="Optional note for transition..."
                value={transitionNote}
                onChange={(e) => setTransitionNote(e.target.value)}
                style={{ marginBottom: 10 }}
              />
              <div className="workflow-buttons">
                {transitions.map((t) => (
                  <button
                    key={t.to}
                    type="button"
                    disabled={busy}
                    className={`btn btn-sm ${
                      t.to === 'approved' ? 'btn-primary' : t.to === 'rejected' ? 'btn-danger' : 'btn-secondary'
                    }`}
                    onClick={() => void handleTransition(t.to)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </section>
          )}
        </aside>
      </div>

      {docModal && (
        <div className="modal-backdrop print-modal-wrap" role="dialog" aria-modal="true">
          <div className="modal-card modal-wide">
            <div className="modal-header no-print">
              <h2>{docModal.documentTitle}</h2>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setDocModal(null)}
                aria-label="Close document preview"
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <div className="print-sheet">
                <div className="print-sheet-header">
                  <div>
                    <div className="print-uni">UNIVERSITY STUDENT SERVICES</div>
                    <div className="print-sub">Generated Document · {new Date(docModal.generatedAt).toLocaleString()}</div>
                  </div>
                  <div className="print-stamp">
                    STATUS: {item.status.toUpperCase().replace('_', ' ')}
                  </div>
                </div>
                <pre className="print-content">{docModal.content}</pre>
                <div className="print-signatures">
                  <div>
                    <span>Applicant Signature</span>
                    <div className="sig-line">{item.student.fullName}</div>
                  </div>
                  <div>
                    <span>Authorized Officer</span>
                    <div className="sig-line">{item.advisor?.fullName ?? 'Pending Review'}</div>
                  </div>
                </div>
              </div>
              <div className="modal-footer no-print">
                <button type="button" className="btn btn-secondary" onClick={() => setDocModal(null)}>
                  Close
                </button>
                <button type="button" className="btn btn-primary" onClick={() => window.print()}>
                  Print / Save PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
