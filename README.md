# @riotprompt/riotplan-commands-plan

Plan management commands for RiotPlan CLI.

## Installation

```bash
npm install @riotprompt/riotplan-commands-plan
```

## Usage

This package is designed to be used by `@riotprompt/riotplan-cli`:

```typescript
import { Command } from 'commander';
import { registerPlanCommands } from '@riotprompt/riotplan-commands-plan';

const program = new Command();
registerPlanCommands(program);
program.parse();
```

## Commands

### `plan init <name>`

Create a new plan.

```bash
riotplan plan init my-feature
riotplan plan init my-feature --description "Implement new feature"
riotplan plan init my-feature --steps 5
```

### `plan validate [path]`

Validate plan structure.

```bash
riotplan plan validate
riotplan plan validate ./my-plan
riotplan plan validate --strict
riotplan plan validate --json
```

### `plan archive [path]`

Archive a completed plan.

```bash
riotplan plan archive
riotplan plan archive ./my-plan --target ./archive
riotplan plan archive --force
riotplan plan archive --mark-complete
```

## License

Apache-2.0

<!-- v1.0.0 -->
