# Security baseline
- Synthetic data only.
- JWT secret must be long, random, private, and rotated; local fallback is not suitable for deployment.
- API rate limit and Helmet are enabled.
- Server-side input schemas and role checks are used on implemented routes.
- Never return password hashes or salary components from employee directory routes.
- Production requirements still include short-lived access tokens, refresh-token rotation/revocation, CSRF strategy for cookies if used, tenant isolation, object-level authorization, encrypted document storage, secret manager, TLS, audit retention and security scanning.
- AI must use allowlisted tools, retrieval authorization filters, redaction, bounded token/cost limits, and human confirmation for consequential actions.
