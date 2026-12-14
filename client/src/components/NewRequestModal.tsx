import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { api, ApiError } from '../api/client';
import type { Category, FormDataValues, Priority, ServiceRequest, TemplateField } from '../types';

interface Props {
  categories: Category[];
  onClose: () => void;
  onCreated: (req: ServiceRequest) => void;
}

function buildInitialFormData(schema: TemplateField[]): FormDataValues {
  const initial: FormDataValues = {};
  for (const field of schema) {
    if (field.type === 'select' && field.options?.length) {
      initial[field.key] = field.options[0];
    } else if (field.type === 'number') {
      initial[field.key] = field.min ?? 1;
    } else {
      initial[field.key] = '';
    }
  }
  return initial;
}

export function NewRequestModal({ categories, onClose, onCreated }: Props) {
  const [categoryId, setCategoryId] = useState<number>(categories[0]?.id ?? 1);
  const selectedCategory = categories.find((c) => c.id === categoryId) ?? categories[0];

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('normal');
  const [formData, setFormData] = useState<FormDataValues>(() =>
    buildInitialFormData(selectedCategory?.formSchema ?? []),
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedCategory) {
      setFormData(buildInitialFormData(selectedCategory.formSchema));
    }
  }, [selectedCategory]);

  function handleFieldChange(field: TemplateField, rawValue: string) {
    setFormData((prev) => ({
      ...prev,
      [field.key]: field.type === 'number' && rawValue !== '' ? Number(rawValue) : rawValue,
    }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.createRequest({
        categoryId,
        title: title.trim() || `${selectedCategory?.name ?? 'Service'} Request`,
        description,
        formData,
        priority,
      });
      onCreated(res.data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to submit request');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="new-req-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="new-req-title">New Service Application</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="modal-body">
          {error && <div className="alert alert-danger">{error}</div>}

          <div className="form-row">
            <label className="form-field">
              <span>Service Template</span>
              <select value={categoryId} onChange={(e) => setCategoryId(Number(e.target.value))}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} (SLA {c.slaDays}d)
                  </option>
                ))}
              </select>
            </label>

            <label className="form-field">
              <span>Priority</span>
              <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
                <option value="low">Low</option>
                <option value="normal">Normal</option>
                <option value="high">High</option>
              </select>
            </label>
          </div>

          {selectedCategory && (
            <div className="template-fields-box">
              <div className="template-box-title">
                Template Options — {selectedCategory.name}
              </div>
              <div className="template-grid">
                {selectedCategory.formSchema.map((field) => (
                  <label key={field.key} className="form-field">
                    <span>
                      {field.label} {field.required && <em className="req-star">*</em>}
                    </span>
                    {field.type === 'select' ? (
                      <select
                        required={field.required}
                        value={String(formData[field.key] ?? '')}
                        onChange={(e) => handleFieldChange(field, e.target.value)}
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
                        placeholder={field.placeholder}
                        value={String(formData[field.key] ?? '')}
                        onChange={(e) => handleFieldChange(field, e.target.value)}
                      />
                    )}
                  </label>
                ))}
              </div>
            </div>
          )}

          <label className="form-field">
            <span>Application Subject / Title (5–160 characters)</span>
            <input
              type="text"
              required
              minLength={5}
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Official English Transcript for Erasmus Exchange"
            />
          </label>

          <label className="form-field">
            <span>Additional Notes for Reviewer (optional)</span>
            <textarea
              rows={3}
              maxLength={5000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Any extra context, deadlines, or instructions..."
            />
          </label>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
