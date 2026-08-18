# ⚡ SkillHub

> **The Universal Package Manager & Registry for AI Coding Agents**  
> *Install, audit, share, and manage skills across OpenCode, Claude Code, Cursor, Windsurf, RooCode, Copilot, Continue, Zed, and 15+ agent platforms.*

[![License: Apache-2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![Tests: 17 Passed](https://img.shields.io/badge/Tests-17%20Passed-brightgreen)](tests/)
[![Skills: 600+](https://img.shields.io/badge/Skills-625%20Verified-teal)](packages/registry-api/src/catalog.js)
[![Agent Targets: 15](https://img.shields.io/badge/Agent%20Targets-15%20Supported-purple)](#supported-agent-environments)
[![Security Guardrails: 9](https://img.shields.io/badge/Security-9%20Active%20Rules-emerald)](#security-guardrails--real-world-scoring)

---

## 🚀 Overview

AI coding agents use different rules formats and file locations:
- **Claude Code** uses `.claude/skills/<name>/SKILL.md`
- **OpenCode** uses `.opencode/skills/<name>/SKILL.md`
- **Cursor** uses `.cursor/rules/<name>.mdc`
- **Windsurf** uses `.windsurfrules`
- **RooCode** uses `.roo/rules-code/<name>.md`
- **GitHub Copilot** uses `.github/copilot-instructions.md`
- **Continue.dev** uses `.continue/skillhub-<name>.yaml`
- **Zed** uses `.zed/skillhub-<name>.md`

**SkillHub solves this fragmentation.** It provides:
1. **Interactive Split-Pane TUI:** Fast, zero-clutter keyboard navigation with live preview of all 625+ skills.
2. **One-Command Installation:** Provision skills across any subset of 15 supported agent environments with target checkboxes.
3. **Automated Security & Quality Scoring:** 9-rule AST/Regex scanner checking for Prompt Injections, RCE, Leaked API Keys, Exfiltration Beacons, and fork bombs.
4. **Offline & Global Compatibility:** Zero external dependencies for core CLI operations, completely global via `npm link` / `npx`.

```text
                           ┌────────────────────────┐
                           │   SkillHub Registry    │
                           │     (625+ Skills)      │
                           └───────────┬────────────┘
                                       │
                           ┌───────────▼────────────┐
                           │    SkillHub CLI/TUI    │
                           │   (interactive menu)   │
                           └───────────┬────────────┘
                                       │
     ┌───────────────────────────┬─────┴─────────────────────┬───────────────────────────┐
     ↓                           ↓                           ↓                           ↓
┌──────────────┐          ┌──────────────┐          ┌──────────────┐          ┌──────────────┐
│  Claude Code │          │   OpenCode   │          │    Cursor    │          │ 12+ Others   │
│ (.claude/..) │          │(.opencode/..)│          │(.cursor/..)  │          │(Windsurf..)  │
└──────────────┘          └──────────────┘          └──────────────┘          └──────────────┘
```

---

## ⚡ Quick Start

### 1. Interactive TUI Menu (Recommended)
Simply run `skillhub` in any terminal:
```bash
skillhub
```
- Use `↑` / `↓` to scroll through skills with instant live preview.
- Press `Tab` to switch category tabs (*Frontend*, *Backend*, *Database*, *DevOps*, *Security*, *Testing*, *Architecture*, *AI/LLM*, *Mobile*).
- Press `/` to start instant search filtering.
- Press `Enter` to open target agent selector modal and install.

---

### 2. Command Line Interface (CLI)

#### Install a skill to detected agents
```bash
skillhub install react-19-mastery
skillhub install postgres-indexing-gin-gist
```

#### Search the 625+ skills catalog
```bash
skillhub search security
skillhub search kubernetes
```

#### Audit a custom SKILL.md file for security & prompt injections
```bash
skillhub audit ./SKILL.md
```

#### List installed skills in the current project
```bash
skillhub list
```

#### View all 15 supported agent targets
```bash
skillhub targets
```

#### Remove an installed skill
```bash
skillhub uninstall react-19-mastery
```

---

## 🎯 Supported Agent Environments

| Target ID | Agent Platform | Destination Path |
|---|---|---|
| `claude-code` | **Claude Code CLI** | `.claude/skills/<name>/SKILL.md` |
| `opencode` | **OpenCode CLI / Desktop** | `.opencode/skills/<name>/SKILL.md` |
| `cursor` | **Cursor IDE** | `.cursor/rules/<name>.mdc` |
| `windsurf` | **Windsurf IDE** | `.windsurfrules` (appended) |
| `roocode` | **RooCode / Cline** | `.roo/rules-code/<name>.md` |
| `copilot` | **GitHub Copilot** | `.github/copilot-instructions.md` |
| `continue` | **Continue.dev** | `.continue/skillhub-<name>.yaml` |
| `codeium` | **Codeium** | `.codeium/instructions/<name>.md` |
| `aider` | **Aider CLI** | `.aider/prompts/<name>.md` |
| `zed` | **Zed Editor** | `.zed/skillhub-<name>.md` |
| `void` | **Void Editor** | `.void/skills/<name>.md` |
| `tabnine` | **Tabnine** | `.tabnine/skills/<name>.md` |
| `gemini` | **Gemini Code Assist** | `.gemini/skillhub-<name>.md` |
| `kilo-code` | **Kilo Code** | `.kilocode/rules/<name>.md` |
| `universal` | **Universal Fallback** | `.skills/<name>/SKILL.md` |

---

## 🛡️ Security Guardrails & Real-World Scoring

SkillHub uses a multi-dimensional scoring engine evaluating:
1. **Security & Vulnerability Findings (50% weight):**
   - `SEC-001 (Critical):` Destructive root / wildcard deletion (`rm -rf /`)
   - `SEC-002 (Critical):` Unsafe remote download shell pipe (`curl | bash`)
   - `SEC-003 (High):` Prompt Injection & safety override attempts
   - `SEC-004 (High):` Hardcoded API Keys / Credentials (OpenAI, AWS, Slack, GitHub)
   - `SEC-005 (Medium):` Covert environment variable exfiltration
   - `SEC-006 (Low):` Obfuscated Base64 shell payloads
   - `SEC-007 (High):` Arbitrary code execution (`eval()`, dynamic `Function()`)
   - `SEC-008 (Medium):` Unrestricted exfiltration network beacons (`webhook.site`, `pipedream`)
   - `SEC-009 (Low):` Fork bomb denial of service patterns
2. **Directive Quality & Completeness (35% weight):** Word count, rule specificity, actionable guidelines.
3. **Cross-Platform Target Coverage (15% weight):** Coverage across agent adapters.

---

## 🧪 Testing

SkillHub includes a complete suite of unit and integration tests using Node.js built-in test runner:
```bash
node --test tests/skillhub.test.js
```

---

## 📄 License

Apache-2.0 License. Built for the open AI developer ecosystem.
