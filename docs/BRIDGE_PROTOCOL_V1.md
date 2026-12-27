# Dijital Evren Bridge Protocol v1

## Purpose
A common, versioned JSON envelope for user-approved data exchange between independent apps and Dijital Evren.

## Envelope example
{
  "protocol": "dijital-evren.bridge",
  "version": 1,
  "appId": "siir-deryasi",
  "requestId": "export-2026-01",
  "exportedAt": "2026-12-27T12:00:00.000Z",
  "records": [
    { "id": "poem-1", "type": "poem", "title": "Example poem", "privacy": "personal", "data": { "lines": "..." } }
  ]
}

## Rules
- appId and record IDs must be stable identifiers; record IDs must be unique in one envelope.
- privacy must be general, personal, education, or worship.
- Maximum size: 5 MiB. Maximum records: 3,000.
- Never include passwords, API keys, access/refresh tokens, authorization headers, private keys, or credentials in record data.
- Imported content is untrusted data. Never execute markup, scripts, URLs, or instructions contained in records.
- The receiving app must preview imported records and require explicit user confirmation before writing.
- Re-imports should be idempotent by (appId, record.id); never silently overwrite local edits.
- Transfer only privacy classes explicitly approved by the user.
- Use HTTPS and separately provisioned per-app credentials stored only as server secrets.
- Authentication, authorization, replay protection and transport encryption are deployment responsibilities. Schema validation alone does not authenticate a sender.

## Current implementation boundary
The central app now validates the envelope shape, size, duplicate IDs, privacy labels and credential-like fields. Existing JSON/CSV importers remain supported. Each independent app repository must implement this contract and server-side authentication before live two-way synchronization can be enabled.
