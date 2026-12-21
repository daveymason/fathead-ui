# Security Policy

## Supported Versions

Security fixes are released on the latest minor version on `main`:

| Version | Supported |
| --- | --- |
| `0.6.x` | Yes |
| `< 0.6.0` | No |

## Reporting a Vulnerability

Please do not open a public GitHub issue for security vulnerabilities.

Open a private vulnerability report via **GitHub Security Advisories** in the Security tab of `daveymason/fathead-ui`. Reports are acknowledged within 3 business days.

## Security Guarantees

- **Zero runtime browser JavaScript:** `dist/fathead-ui.min.css` and `dist/marketing.min.css` ship pure CSS with zero runtime scripts and zero external font or CDN requests.
- **Strict-CSP compatible:** Components operate without inline event handlers or `unsafe-inline` scripts.
- **Subresource Integrity (SRI):** Every build emits verified SHA-384 hashes in `dist/sri.json` and syncs them into `README.md`.
- **Read-only MCP server:** `fathead-ui-mcp` reads only local package CSS/spec files and performs zero network requests or filesystem writes.
