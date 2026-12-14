export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Secure University Student Services Portal API',
    version: '1.0.0',
    description:
      'RESTful API for university student service requests, advisor workflow transitions, comments, RBAC administration, audit logging, and real-time Server-Sent Events.',
  },
  servers: [{ url: 'http://localhost:4000', description: 'Local development server' }],
  components: {
    securitySchemes: {
      cookieAuth: { type: 'apiKey', in: 'cookie', name: 'portal_token' },
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: {
              code: { type: 'string' },
              message: { type: 'string' },
              details: { type: 'object' },
            },
          },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          email: { type: 'string', format: 'email' },
          fullName: { type: 'string' },
          role: { type: 'string', enum: ['student', 'advisor', 'admin'] },
          department: { type: 'string', nullable: true },
        },
      },
      ServiceRequest: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          title: { type: 'string' },
          description: { type: 'string' },
          priority: { type: 'string', enum: ['low', 'normal', 'high'] },
          status: {
            type: 'string',
            enum: ['submitted', 'in_review', 'needs_info', 'approved', 'rejected', 'closed'],
          },
          isOverdue: { type: 'boolean' },
          commentCount: { type: 'integer' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
          resolvedAt: { type: 'string', format: 'date-time', nullable: true },
        },
      },
    },
  },
  security: [{ cookieAuth: [] }, { bearerAuth: [] }],
  paths: {
    '/api/health': {
      get: {
        tags: ['System'],
        summary: 'Health check',
        security: [],
        responses: { '200': { description: 'Service and database status' } },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new student account',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'fullName', 'password'],
                properties: {
                  email: { type: 'string', format: 'email' },
                  fullName: { type: 'string' },
                  password: { type: 'string', minLength: 8 },
                  department: { type: 'string' },
                },
              },
            },
          },
        },
        responses: {
          '201': { description: 'Account created and HttpOnly cookie set' },
          '400': { description: 'Validation error' },
          '409': { description: 'Email already registered' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Sign in and receive HttpOnly JWT cookie',
        security: [],
        responses: {
          '200': { description: 'Authenticated user' },
          '401': { description: 'Invalid credentials' },
          '429': { description: 'Rate limit exceeded' },
        },
      },
    },
    '/api/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Clear session cookie',
        security: [],
        responses: { '200': { description: 'Logged out' } },
      },
    },
    '/api/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Return current authenticated user',
        responses: {
          '200': { description: 'Current user profile' },
          '401': { description: 'Unauthenticated' },
        },
      },
    },
    '/api/categories': {
      get: {
        tags: ['Categories'],
        summary: 'List service categories and SLA targets',
        security: [],
        responses: { '200': { description: 'Category list' } },
      },
    },
    '/api/requests': {
      get: {
        tags: ['Requests'],
        summary: 'List requests with pagination, filters and search',
        parameters: [
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'pageSize', in: 'query', schema: { type: 'integer', default: 10 } },
          { name: 'status', in: 'query', schema: { type: 'string' } },
          { name: 'categoryId', in: 'query', schema: { type: 'integer' } },
          { name: 'priority', in: 'query', schema: { type: 'string' } },
          { name: 'q', in: 'query', schema: { type: 'string' } },
        ],
        responses: { '200': { description: 'Paginated requests' } },
      },
      post: {
        tags: ['Requests'],
        summary: 'Submit a new service request',
        responses: {
          '201': { description: 'Created request' },
          '400': { description: 'Validation error' },
        },
      },
    },
    '/api/requests/stats': {
      get: {
        tags: ['Requests'],
        summary: 'Aggregated request statistics & SLA overdue count',
        responses: { '200': { description: 'Aggregated stats' } },
      },
    },
    '/api/requests/{id}': {
      get: {
        tags: ['Requests'],
        summary: 'Get request details including template formData',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { '200': { description: 'Request detail' }, '403': { description: 'Forbidden' }, '404': { description: 'Not found' } },
      },
      patch: {
        tags: ['Requests'],
        summary: 'Update request title, description, formData or priority',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { '200': { description: 'Updated request' }, '409': { description: 'Locked by workflow status' } },
      },
    },
    '/api/requests/{id}/document': {
      get: {
        tags: ['Requests'],
        summary: 'Render printable official university document with substituted placeholders',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { '200': { description: 'Rendered document text & metadata' }, '403': { description: 'Forbidden' } },
      },
    },
    '/api/requests/{id}/transition': {
      post: {
        tags: ['Requests'],
        summary: 'Transition request status according to workflow state machine',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { '200': { description: 'Transitioned' }, '403': { description: 'Role not allowed' }, '409': { description: 'Invalid transition' } },
      },
    },
    '/api/requests/{id}/assign': {
      post: {
        tags: ['Requests'],
        summary: 'Assign advisor to request (advisor/admin)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { '200': { description: 'Assigned' }, '403': { description: 'Forbidden for students' } },
      },
    },
    '/api/requests/{id}/comments': {
      get: {
        tags: ['Comments'],
        summary: 'List comments for a request (internal notes hidden from students)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { '200': { description: 'Comment list' } },
      },
      post: {
        tags: ['Comments'],
        summary: 'Add public reply or internal advisor note',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { '201': { description: 'Comment added' }, '403': { description: 'Students cannot post internal notes' } },
      },
    },
    '/api/admin/users': {
      get: {
        tags: ['Admin'],
        summary: 'List all portal users (admin only)',
        responses: { '200': { description: 'User list' }, '403': { description: 'Admin required' } },
      },
    },
    '/api/admin/users/{id}': {
      patch: {
        tags: ['Admin'],
        summary: 'Update user role or active status (admin only)',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { '200': { description: 'Updated user' }, '403': { description: 'Admin required' } },
      },
    },
    '/api/admin/audit-logs': {
      get: {
        tags: ['Admin'],
        summary: 'Paginated security & workflow audit log (admin only)',
        responses: { '200': { description: 'Audit log entries' }, '403': { description: 'Admin required' } },
      },
    },
    '/api/events': {
      get: {
        tags: ['Realtime'],
        summary: 'Server-Sent Events (SSE) stream for live request updates',
        responses: { '200': { description: 'text/event-stream' } },
      },
    },
  },
};
