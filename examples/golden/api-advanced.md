# Compiled Prompt

- **Domain:** Backend and API Development (backend)
- **Level:** advanced

## Goal

Build a REST API

## Role

Backend engineer

## Requirements

- Include authentication
- Include rate limiting
- Use Node.js
- Use PostgreSQL

## Constraints

- Do not use an ORM

## Suggested Additions (inferred, optional)

- Validate all external input at the API boundary
- Return consistent error responses with appropriate status codes
- Handle authentication and authorization explicitly when relevant
- Keep API contracts explicit and documented
- Do not expose secrets or internal error details
- Keep operations idempotent where retries are possible

## Deliverables (suggested)

- Implemented service or API changes
- Tests and example requests or API contract notes

## Edge Cases

- Malformed or missing input
- Concurrent or duplicate requests
- Dependency timeouts and partial failures

## Acceptance Criteria

- Endpoints behave as specified with clear error responses
- Input validation rejects invalid requests safely
- Sensitive data and secrets are not leaked

## Validation

- Run automated tests for success and failure paths
- Verify error responses and authorization boundaries
