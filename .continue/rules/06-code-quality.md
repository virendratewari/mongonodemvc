---
name: Code Quality Standards
description: Core maintainability, error handling, validation, and security standards
globs: ["**/*.js", "*.json", "*.md"]
alwaysApply: false
---

# Code Quality Standards

- Follow the existing project architecture.
- Prefer readable, maintainable, and modular code.
- Avoid unnecessary abstractions and overengineering.
- Use meaningful variable, function, and class names.
- Handle errors explicitly.
- Validate external inputs.
- Follow secure coding practices.
- Avoid introducing breaking API changes without approval.
- Add or update tests (`node:test` via `npm test`) for bug fixes and new features.
- Avoid duplicate code where a sensible reusable solution exists.
- Do not refactor unrelated code.
- Review existing implementations before introducing alternatives.
- Keep functions focused and reasonably small.
- Preserve backward compatibility wherever possible.
