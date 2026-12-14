import type { DB } from '../db/connection.js';
import type { Category, TemplateField } from '../domain/types.js';

interface CategoryRow {
  id: number;
  slug: string;
  name: string;
  description: string;
  sla_days: number;
  form_schema: string;
  document_template: string;
}

export class CategoryService {
  constructor(private readonly db: DB) {}

  list(): Category[] {
    const rows = this.db
      .prepare('SELECT id, slug, name, description, sla_days, form_schema, document_template FROM categories ORDER BY id ASC')
      .all() as CategoryRow[];

    return rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      name: r.name,
      description: r.description,
      slaDays: r.sla_days,
      formSchema: JSON.parse(r.form_schema || '[]') as TemplateField[],
      documentTemplate: r.document_template,
    }));
  }
}
