# ⚡ SkillHub
> **The Universal Agent Skills & Prompt Package Manager**  
> *"NPM & Homebrew for AI Coding Agents"*

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![Node.js CI](https://github.com/skillhub-ai/skillhub/actions/workflows/ci.yml/badge.svg)](https://github.com/skillhub-ai/skillhub/actions)
[![TypeScript](https://img.shields.io/badge/Language-TypeScript-blue)](https://www.typescriptlang.org/)
[![Security Scan](https://img.shields.io/badge/Security_Audit-Automated_OWASP_Guard-emerald)](#security-engine)

---

## 💡 What is SkillHub?

**SkillHub** solves the fragmented ecosystem of AI coding agents. Whether you use **OpenCode**, **Claude Code**, **Cursor**, **Windsurf**, or **Gemini CLI**, SkillHub allows skill creators to write a skill once in the **Universal Skill Spec (`SKILL.md`)** and allows developers to install, update, and security-audit skills across all their agents with a single command.

```text
                             ┌────────────────────────┐
                             │   SkillHub Registry    │
                             │ (api.skillhub.dev/v1)  │
                             └───────────┬────────────┘
                                         │
                             ┌───────────▼────────────┐
                             │      SkillHub CLI      │
                             │   (skillhub install)   │
                             └───────────┬────────────┘
                                         │
     ┌───────────────────────────┼───────────────────────────┐
     ↓                           ↓                           ↓
┌──────────────┐          ┌──────────────┐          ┌──────────────┐
│  OpenCode    │          │  Claude Code │          │Cursor / Wind │
│(.opencode/..)│          │ (.claude/..) │          │(.cursorrules)│
└──────────────┘          └──────────────┘          └──────────────┘
```

---

## ✨ Key Features

- **🚀 One-Command Install:** `skillhub install <skill-name>` automatically detects active agents in your project and provisions formatted target files.
- **🛡️ Automated Security Audit:** Built-in Scanner checks every skill for **Prompt Injection**, **RCE / Shell pipe dangers**, **Hardcoded API Secrets**, and **Data Exfiltration**.
- **🔄 Auto-Adaptation Engine:** Transpiles Universal Skill Spec into native formats:
  - OpenCode (`.opencode/skills/<name>/SKILL.md`)
  - Claude Code (`.claude/skills/<name>/SKILL.md`)
  - Cursor (`.cursor/rules/<name>.mdc`)
  - Windsurf (`.windsurfrules`)
- **📦 Lockfile & Versioning:** Tracks installed skill versions with `skillhub.json` and deterministic `skillhub.lock`.
- **🌐 Global Registry API & Web Marketplace:** High-performance REST registry for searching, sharing, and publishing community skills.

---

## 📦 Quick Start

### 1. Installation
```bash
npm install -g @skillhub/cli
```

### 2. Search for Skills
```bash
skillhub search security
```

### 3. Install a Skill into Your Project
```bash
skillhub install app-security-audit
```

### 4. Run Automated Security Audit
```bash
skillhub audit SKILL.md
```

---

## 🛠️ Commands Reference

| Command | Description |
|---|---|
| `skillhub install <name>` | Install a skill into all detected agent targets |
| `skillhub uninstall <name>` | Remove an installed skill |
| `skillhub list` | List currently installed skills in the active project |
| `skillhub search <query>` | Wyszukiwanie skilli w rejestrze |
| `skillhub audit <file>` | Run Security & Safety AST/Regex Engine |
| `skillhub init` | Initialize a `skillhub.json` project manifest |
| `skillhub validate <file>` | Check SKILL.md compliance |
| `skillhub publish <file>` | Publish a skill to the SkillHub Global Registry |

---

## 🔒 Security Engine

SkillHub places safety first. Every skill published or installed is analyzed by the Security Engine against 6 critical vulnerability classes:

1. **SEC-001 (Critical):** Destructive file system deletion (`rm -rf /`, `rm -rf *`)
2. **SEC-002 (Critical):** Unsafe shell execution (`curl | bash`)
3. **SEC-003 (High):** Prompt Injection & Safety Guardrail Override
4. **SEC-004 (High):** Hardcoded Secrets & Credentials (API Keys, Slack tokens)
5. **SEC-005 (Medium):** Covert Environment Variable Exfiltration
6. **SEC-006 (Low):** Obfuscated Base64 Payloads

---

## 📄 License

Apache-2.0 License. Created by SkillHub Contributors.
