# 🤝 Contributing to SkillHub

First off — **thank you** for your interest in contributing! SkillHub is community-driven and every contribution matters.

Whether you're adding a new skill, fixing a bug, improving documentation, or proposing a feature — this guide will help you get started.

---

## 🚀 Quick Start (5 Minutes)

```bash
# 1. Fork & clone the repository
git clone https://github.com/<YOUR_USERNAME>/skillhub.git
cd skillhub

# 2. Install dependencies
npm install

# 3. Link the CLI globally so `skillhub` works in any terminal
npm link

# 4. Run the test suite (must pass 100%)
node --test tests/skillhub.test.js

# 5. Launch the interactive TUI to explore
skillhub
```

---

## 🧩 How to Add a New Skill

SkillHub maintains a catalog of **630+ verified skills** in:
```
packages/registry-api/src/catalog.js
```

### Skill Format
Each skill is a markdown string with YAML frontmatter:

```javascript
'your-skill-id': `---
name: your-skill-id
version: 1.0.0
description: "One-line summary of what your skill does."
author: your-github-username
license: MIT
tags: ["tag1", "tag2", "tag3"]
category: "Frontend"  // or Backend, Database, DevOps, Security, Testing, Architecture, AI / LLM, Mobile
targets: ["opencode", "claude-code", "cursor", "windsurf", "roocode", "copilot", "continue", "zed"]
---

# Your Skill Title

You are a [role] specializing in [domain].

## Core Responsibilities & Directives

1. **Topic**: Specific, actionable instruction...
2. **Topic**: Specific, actionable instruction...
3. **Topic**: Specific, actionable instruction...
4. **Topic**: Specific, actionable instruction...
5. **Topic**: Specific, actionable instruction...
6. **Topic**: Specific, actionable instruction...
`
```

### Rules for Acceptance
1. **ID must be kebab-case** (e.g., `react-hooks-mastery`, not `React Hooks Mastery`).
2. **Description must be 50+ characters** and clearly state what the skill does.
3. **At least 6 numbered directives** with specific, actionable guidance (not generic platitudes).
4. **No prompt injection phrases** — your skill will be rejected by the 9-rule security scanner.
5. **No hardcoded API keys, secrets, or destructive commands.**
6. **Category must match one of the 9 supported categories**:
   - `Frontend`, `Backend`, `Database`, `DevOps`, `Security`, `Testing`, `Architecture`, `AI / LLM`, `Mobile`

---

## 🧪 Testing Your Changes

```bash
# Run all unit tests (must pass 100%)
node --test tests/skillhub.test.js

# Test your skill appears in search
skillhub search your-skill-id

# Audit your skill for security
skillhub audit ./path/to/your/SKILL.md
```

---

## 📋 Pull Request Checklist

Before submitting your PR, verify:

- [ ] `node --test tests/skillhub.test.js` passes with 0 failures
- [ ] Your skill ID is unique and kebab-case
- [ ] Your skill has 6+ actionable directives
- [ ] Your skill passes the security audit (`skillhub audit`)
- [ ] Your skill has the correct `category` field
- [ ] You tested the skill locally with `skillhub install your-skill-id`
- [ ] Your commit message follows Conventional Commits (`feat:`, `fix:`, `docs:`, `chore:`)

---

## 🏗️ Project Structure

```
skillhub/
├── packages/
│   ├── core/                  # Parser, scanner, adapters, resolver
│   │   └── src/
│   │       ├── parser.js      # SKILL.md frontmatter parser
│   │       ├── scanner.js     # 9-rule security scanner + scoring
│   │       ├── adapters/      # 15 agent target adapters
│   │       └── resolver.js    # Environment auto-detection
│   ├── cli/                   # Interactive TUI + CLI commands
│   │   ├── src/
│   │   │   ├── ui.js          # Terminal colors, boxes, live preview
│   │   │   ├── menu.js        # TUI screens (browse, install, audit)
│   │   │   └── cli.js         # CLI command dispatch
│   │   └── bin/skillhub.js    # CLI entrypoint
│   └── registry-api/          # Catalog + HTTP API
│       └── src/catalog.js     # 630+ skill definitions
├── tests/
│   └── skillhub.test.js       # Unit tests (17 tests)
├── scripts/
│   ├── build-full-catalog.js  # Catalog generator
│   └── add-popular-skills.js  # Popular skills injector
└── package.json               # Monorepo root (npm workspaces)
```

---

## 💬 Community

- **Issues**: [Report bugs or request features](https://github.com/Blazkojj/skillhub/issues)
- **Discussions**: [Ask questions, share skills, discuss ideas](https://github.com/Blazkojj/skillhub/discussions)
- **Pull Requests**: Welcome any time! No contribution is too small.

---

## 📄 License

By contributing, you agree that your contributions will be licensed under the Apache-2.0 License.
