# Changelog

All notable changes to SkillHub will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [1.0.0] — 2026-08-18

### Added
- **630+ verified AI coding skills** across 9 categories (Frontend, Backend, Database, DevOps, Security, Testing, Architecture, AI/LLM, Mobile).
- **15 supported agent environments**: Claude Code, OpenCode, Cursor, Windsurf, RooCode, GitHub Copilot, Continue.dev, Codeium, Aider, Zed, Void, Tabnine, Gemini, Kilo Code, Universal.
- **Interactive split-pane TUI** with live preview, category tabs (`Tab`), instant search filter (`/`), and checkbox target selection.
- **9-rule security scanner** with multi-dimensional scoring: Security (50%), Quality & Completeness (35%), Cross-Platform Coverage (15%).
- **8 ultra-popular community skills**: `ui-ux-pro-max`, `shadcn-ui-master`, `nextjs-15-app-router-pro`, `tailwind-v4-pro-max`, `fastapi-production-pro`, `express-fastify-clean-api`, `owasp-top-10-pro-guard`, `clean-architecture-solid-pro`.
- **CLI commands**: `install`, `uninstall`, `list`, `audit`, `search`, `init`, `validate`, `publish`, `targets`.
- **17 unit tests** with 100% pass rate.
- **GitHub Actions CI** running tests on Node 20/22/24 across Ubuntu, Windows, and macOS.

### Security
- SEC-001: Destructive file deletion (`rm -rf /`)
- SEC-002: Unsafe remote script execution (`curl | bash`)
- SEC-003: Prompt injection & jailbreak detection
- SEC-004: Hardcoded API key & secret leak detection
- SEC-005: Environment variable exfiltration
- SEC-006: Obfuscated base64 shell payloads
- SEC-007: Arbitrary code execution (`eval()`, `new Function()`)
- SEC-008: Unrestricted network beacon endpoints
- SEC-009: Fork bomb / denial-of-service patterns

### Documentation
- Full installation tutorial in README.md (`npm link` + `npx` options).
- Contributing guide (`CONTRIBUTING.md`) with skill submission rules.
- GitHub viral growth guide in README.md.
