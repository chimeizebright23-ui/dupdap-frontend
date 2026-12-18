# Security Policy

## Supported Scope

This repository covers the Dupdub frontend application (Next.js App Router) and its client-side code. Security reports are in scope for:

- Authentication and session handling in the frontend
- Payment flow UI and customer-facing payment pages
- API key handling and storage in the browser
- CSRF token handling and state-changing requests
- Any client-side vulnerability that could expose merchant or customer data

Out of scope: vulnerabilities in third-party dependencies (report upstream), social engineering, and denial-of-service attacks against hosted infrastructure.

## Reporting a Vulnerability

**Please do not open a public GitHub issue for security vulnerabilities.**

Report vulnerabilities privately using one of the following:

1. **GitHub Security Advisories** — use the [Report a vulnerability](https://github.com/dupdub/dupdub-frontend/security/advisories/new) button on the repository's Security tab (preferred).
2. **Email** — send details to `security@dupdub.example` with the subject line `Security Report`.

Please include:

- A description of the vulnerability and its potential impact
- Steps to reproduce (proof-of-concept or screenshots if applicable)
- Affected version, commit, or URL
- Any suggested remediation

## Disclosure Process

1. You submit a report privately via GitHub Security Advisories or email.
2. We acknowledge receipt and begin triage.
3. We investigate, confirm the issue, and develop a fix.
4. We coordinate a disclosure timeline with you (default: 90 days from acknowledgement, or sooner if a fix is released).
5. We publish a GitHub Security Advisory and credit you (unless you prefer to remain anonymous).

We ask that you do not publicly disclose the vulnerability until a fix has been released or the coordinated disclosure date has passed.

## Response SLA

| Stage | Target |
|-------|--------|
| Acknowledgement of report | Within 3 business days |
| Initial triage and severity assessment | Within 7 business days |
| Fix or mitigation for critical/high issues | Within 30 days |
| Fix or mitigation for medium/low issues | Within 90 days |

## PGP Key

A PGP key is not currently published for this repository. If you need to send sensitive details by email, please use GitHub Security Advisories instead, which encrypts the report in transit and keeps it private to maintainers.

## GitHub Security Advisories

GitHub Security Advisories must be enabled in the repository settings (Settings → Security → Private vulnerability reporting) so researchers can report privately. This is a repository-settings action and cannot be configured via code.
