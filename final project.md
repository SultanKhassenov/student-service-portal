Advanced Web-Technologies
1. Purpose and expected competencies
Master students are expected to design, implement, test and explain a modern full-stack web application and apply engineering 
judgment to architecture, security, scalability and delivery. The practical project demonstrates these skills; the written exam assesses 
integrated conceptual and applied reasoning.
• Explain web architecture, HTTP/HTTPS, browser/server responsibilities, APIs, caching and request-response behavior.
• Implement a responsive, component-based client using modern JavaScript or TypeScript with clear state and data-flow 
management.
• Design secure server-side services and RESTful APIs with validation, predictable error handling and usable documentation.
• Integrate a persistent SQL or NoSQL database with appropriate data modeling, transactions and access-control boundaries.
• Apply authentication, authorization, secure coding, automated tests, performance analysis and deployment practices.
• Justify trade-offs across monolithic, microservice and serverless architecture, and present reproducible technical evidence.
2. Official examination format and assessment
2.1. Written final examination (official format)
The syllabus specifies a written final examination. Its five sample question areas are: (1) Web Architecture and Protocols; (2) Front￾End Engineering; (3) Back-End, APIs and Data; (4) Security, Testing and Performance; and (5) Deployment and Distributed Web 
Systems. Assessment considers conceptual correctness, architectural reasoning, solution quality and security, appropriate technology 
selection, and clarity of the written answer.
Recommended written-paper implementation (instructor guidance, not an official syllabus weighting): five integrated questions worth 
20 points each. Require concise diagrams, justified architecture choices, sample API schemas or pseudocode, error/security 
considerations and evidence-based trade-off discussion as appropriate.
Suggested written-answer criterion Proposed points What an examiner should see
Technical correctness and terminology 30 Accurate protocol, API, language, database, and security 
concepts.
Architecture and engineering reasoning 25 Justified design choices and explanation of trade-offs.
Security, reliability and solution quality 20 Safe design, testing strategy, failure handling and performance 
awareness.
Selection of methods and technologies 15 Appropriate technology stack for the problem and constraints.
Structure, precision and clarity 10 Coherent, readable answers with useful technical examples.
TOTAL 100 Recommended marking guidance; not a replacement for 
institutional rules.
2.2. Capstone and coursework (separate component)
The syllabus lists an “Advanced Web Capstone Project” assessed through a project and presentation, alongside Code Quality and
Security evaluated through a repository/report. The detailed project criteria below are an expanded, instructor-adaptable specification. 
A capstone oral demonstration may be required for the project, but it must not be described as the official final written examination.
2.3. Course grade and academic conduct
Overall grade = (0.30 × First Attestation) + (0.30 × Second Attestation) + (0.40 × Final Examination). The syllabus also states that 
absence exceeding 20% results in an F, with institutional conditions applying. Submit original work, credit libraries and data sources, 
and declare AI assistance in accordance with the instructor’s policy.
3. Capstone project selection and scope
3.1. Eligible project formats
• A full-stack application with a substantive browser client, backend services, persistent storage, authentication and tested business
workflows.
• A modular information system exposing documented REST APIs and a responsive user interface for at least two user roles.
• A real-time or event-driven application (for example, monitoring, booking, helpdesk or collaboration) with appropriate 
concurrency and failure handling.
• A data-intensive portal or dashboard using real public data, provided web architecture, API delivery, security, persistence and 
software testing remain the principal work.
3.2. Work that is insufficient on its own
• A static HTML page, copied template, screenshot-only prototype or purely front-end interface with no credible back-end 
functionality.
• A notebook that only analyzes Kaggle data without a functioning web application, data pipeline and API.
• A tutorial clone whose design and major implementation decisions cannot be explained by the student.
• A project that omits source control, setup instructions, testing, role/access policy or security discussion.
• A design presentation without executable code or independently reproducible demonstration.
3.3. Suggested engineering baseline (recommended, adjustable)
• Responsive web interface with at least four purposeful pages/views and consistent navigation, validation and accessible 
interaction states.
• At least two meaningful user roles or permission levels; secured protected routes and a documented authentication flow.
• Persistent relational or document database with at least three meaningful entities/collections, explicit relationships and data 
constraints.
• At least eight documented API endpoints covering relevant CRUD workflows plus filtering, search, pagination or aggregation 
where appropriate.
• At least twelve automated tests across unit, integration and/or end-to-end layers, including authorization, invalid input and failure 
cases.
• A working CI workflow; a repeatable deployment or Docker-based run; environmental configuration and safe secret-handling.
• At least one measurable performance/quality investigation (e.g., p95 API latency, bundle size, accessibility, load test or database 
query performance).
• Real-time updates (WebSocket/SSE), event processing, an external API integration, or another advanced feature appropriate to 
the chosen problem.
4. Required engineering workflow and evidence
4.1. Problem statement and requirements
Identify users, stakeholders, pain points, functional/nonfunctional requirements, success indicators, user stories and acceptance 
criteria. Explain why a web solution is appropriate.
4.2. Architecture and technology selection
Include context, component and deployment views; compare at least two architecture or technology choices and explain cost, security, 
scalability and maintainability trade-offs.
4.3. Front-end engineering
Show reusable components, TypeScript/JavaScript conventions, routes, state management, asynchronous API consumption, 
loading/error/empty states and responsive layout.
4.4. Backend and REST APIs
Specify resource naming, methods/status codes, schema validation, centralized error handling, access rules, pagination/filters and 
OpenAPI or equivalent documentation.
4.5. Data modeling and persistence
Include an ER diagram or document schema, constraints/indexes, migration or initialization scripts, test data, safe query practices and 
data-protection considerations.
4.6. Authentication, authorization and security
Document authentication (secure session/token choices), role-based permissions, input validation, injection and XSS mitigation, 
CSRF/CORS as applicable, secrets management and dependency checks.
4.7. Asynchronous and real-time behavior
Where relevant, implement WebSockets/SSE, polling, background work or external integrations; describe reconnection, retries, 
consistency and error handling.
4.8. Testing and code quality
Include automated tests with clear expected results, lint/format rules, code review evidence, CI pipeline and a short security/quality 
check report.
4.9. Performance and scalability
Measure an initial baseline and an improved condition using a repeatable scenario; discuss caching, indexing, lazy loading, network 
payloads, bottlenecks and trade-offs.
4.10. Deployment and operations
Provide Dockerfiles or equivalent repeatable setup, environment examples, CI/CD configuration, build instructions, health checks and 
a working demo URL or local demonstration.
4.11. Documentation and reflection
Explain known limitations, design decision records, test results, performance evidence, future improvements and individual 
contributions to the project.
5. Submission package and specifications
Deliverable Expected evidence
Git repository Full source, traceable commits, .gitignore, README, license/attributions, environment-example file, 
install/build/test/run commands.
Requirements and architecture Problem statement, user stories, acceptance criteria, component diagram, data model, deployment view 
and decisions/trade-offs.
Working web application Functional front end, backend, persistent database and integrated user workflows; demo credentials for 
restricted test accounts.
API and database assets OpenAPI/Swagger or equivalent endpoint reference, sample requests/responses, schema/migrations and 
safe sample data.
Testing and security evidence Unit/integration/E2E tests, CI run logs, authentication/authorization cases, input validation and 
OWASP-oriented review.
Deployment and performance Docker or equivalent setup, deployment/health evidence, baseline/performance measurements and 
reproducible methodology.
Technical report Recommended 12–20 pages excluding appendices: objectives, architecture, implementation, security, 
validation, measurements and limitations.
Presentation / project defense Recommended 10–12 slides, 5-minute live demonstration, and answers to questions about 
implementation and design choices.
6. Proposed project assessment rubric — 100 points
The syllabus provides qualitative capstone assessment dimensions but does not prescribe these exact numerical project weights. The following rubric is 
proposed for consistent grading of practical projects; institutional or instructor-approved weighting takes precedence.
Assessment criterion Weight Evidence of strong performance
Problem definition and requirements 10% Well-scoped use case; testable user stories and measurable 
acceptance criteria.
Architecture and technology justification 15% Clear component/data/deployment diagrams; evaluated alternatives 
and trade-offs.
Front-end engineering and user experience 15% Responsive, accessible interface; reusable components; correct state 
and error handling.
Backend, APIs and database integration 20% Reliable server services, documented APIs, correct persistence and 
data validation.
Security and access control 10% Sound login/session strategy, permission enforcement, secure 
handling of inputs/secrets.
Testing, code quality and reproducibility 15% Automated tests, clear Git history, successful CI and straightforward 
repeatable setup.
Deployment, performance and scalability 10% Working deployment plus meaningful measurement/optimization and 
constraints.
Documentation, presentation and demonstration 5% Coherent report, concise presentation, functional demo and justified 
answers.
TOTAL 100% Supplementary practical-project rubric.
7. Written final examination: five syllabus-aligned sample questions
1. Web Architecture and Protocols
Explain monolithic and distributed web application architectures; describe HTTP/HTTPS, request-response lifecycle, cookies and 
caching. Draw a browser-to-API interaction and justify security/performance choices for an example service.
2. Front-End Engineering
Explain modern JavaScript/TypeScript, component-based architecture, state management, routing and asynchronous API 
consumption. Design the client of a multi-role application and discuss maintainability, error handling and performance.
3. Back-End, APIs and Data
Design a RESTful service for a selected domain. Define resources, HTTP methods, request/response schemas, error handling, 
authorization, SQL/NoSQL data modeling, transactions, data validation and API documentation.
4. Security, Testing and Performance
Explain authentication vs authorization, principal OWASP web risks, secure coding, testing at unit/integration/end-to-end layers, 
performance profiling, caching and scalability. Propose a defensible verification plan.
5. Deployment and Distributed Web Systems
Compare Docker-based deployment, CI/CD, microservices and serverless designs. Propose a secure, scalable deployment architecture 
for a selected application, explain failure handling and justify design decisions.
Suggested marking: 20 points per question (100 total). The five question domains and written format derive from the syllabus; equal per-question 
weighting and the detailed question wording are instructor recommendations.
8. Suggested master’s-level capstone project topics
Topics are examples and require a real full-stack implementation. The optional Kaggle data below is for data-driven web applications; 
a Kaggle dataset is not mandatory for general web-development projects. Cite source, license and data limitations if used.
1. Secure University Student Services Portal
Develop a multi-role system for students and administrative staff with appointment booking, documents, status tracking, RBAC, 
protected APIs, audit trail and deployed CI-tested application.
2. Scalable E-Commerce Storefront with Order Management
Build catalog, cart, checkout simulation (no real payment credentials), customer accounts and administrator workflows. Demonstrate 
REST APIs, inventory consistency, test coverage and caching.
3. Real-Time Collaborative Project Management Platform
Develop task boards with team roles, comment streams and live status updates via WebSockets/SSE. Assess concurrency, 
authorization, optimistic UI and reconnection behavior.
4. Role-Based Clinic Appointment Booking System
Implement practitioner scheduling, patient booking, conflicts validation, notification simulation and protected clinical administrative 
workflows using synthetic or de-identified data.
5. IoT Device Telemetry and Alert Dashboard
Design a browser dashboard consuming MQTT/HTTP-translated device messages; implement time-series storage, alert rules, real￾time updates, rate controls and resilient API behavior.
6. Web-Based Cybersecurity Incident Management Portal
Build an incident registry with analyst/manager roles, priority workflows, comment history, search and audit events. Model security 
permissions and secure reporting/export.
7. Learning Management System with Adaptive Assessments
Create teacher/student/admin interfaces, question banks, assignment submissions, timed assessments, analytics and protected grade 
access. Address scalability and secure sessions.
8. City Service Request and Maintenance Tracking Portal
Implement citizen reports, service categories, attachments, geographic filtering, employee dispatch and status updates, with accessible 
UI and reliable asynchronous operations.
9. Document Collaboration and Approval Workflow
Develop file metadata management, roles, versioning, approval steps, document status transitions and event notifications; focus on 
secure access, indexing and tests.
10. E-Commerce Analytics Dashboard Using Real Order Data
Create an administrator portal with ETL/import jobs, interactive order trends, shipping analytics, SQL-backed filtering and fast API 
aggregation. Explain anonymization and reproducible import. Dataset: Kaggle dataset
11. Rental Listings Explorer and Geospatial Analytics Portal
Build a searchable listings site with map/filter UI, server-side sorting and pagination, geospatial summaries, indexed queries and 
caching; clarify that the source is historical 2019 listings. Dataset: Kaggle dataset
12. Customer Retention Monitoring Web Application
Create a data-upload/admin dashboard to explore subscriber attributes and churn outcomes; implement secure upload validation, 
backend analytics and role-based reports. Any ML prediction is optional and subordinate to the web engineering requirements. 
Dataset: Kaggle dataset
9. Recommended workflow, defense and integrity checks
Stage Recommended instructor checkpoint
Proposal and scope Approved topic, stakeholder/use-case explanation, minimum features and dataset/source permissions if 
applicable.
Architecture review UI wireframes, API contract, chosen stack, database schema, threats, Git repository and backlog.
Implementation midpoint Deployed or locally runnable vertical slice: authenticated UI → API → database, plus baseline tests.
Engineering validation Security testing, CI evidence, API documentation, performance measurements and accessible error 
handling.
Submission and presentation Report, Git link, setup guide, demo environment, slides and documented limitations.
Recommended project presentation logistics (not prescribed as the written examination): 10 minutes for architecture and results, 5 
minutes for working demonstration, and 5–10 minutes of technical questioning. The instructor may adapt these durations and 
submission milestones.
• All dependencies, datasets, API services and third-party templates must be cited; avoid sharing secrets or real personal/medical 
data.
• Code borrowed from tutorials, GitHub or AI tools must be declared as required, understood, validated, and materially extended
by the student.
• During project presentation students should be able to run tests, explain one protected API endpoint, show database access, trace 
a request from UI to persistence, and discuss one performance/security trade-off.
• If using Kaggle, verify current license and reuse rights at download time. Kaggle files do not replace backend, architecture,
testing or deployment requirements.