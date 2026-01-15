# AI Agent Guide: riotplan-commands-plan

**Role**: You are an AI assistant working with `@riotprompt/riotplan-commands-plan`.

**Goal**: Understand and extend plan management commands for the RiotPlan CLI.

## Core Capabilities

This package provides plan management commands:
- `plan init <name>` - Create a new plan
- `plan validate [path]` - Validate plan structure
- `plan archive [path]` - Archive completed plans

## Quick Start

```typescript
import { Command } from 'commander';
import { registerPlanCommands } from '@riotprompt/riotplan-commands-plan';

const program = new Command();
registerPlanCommands(program);
program.parse();
```

## Architecture

This is a **command package** that provides CLI commands. The actual plan operations are implemented in `@riotprompt/riotplan` core.

```
riotplan-cli (thin shell)
    └── imports from
        └── @riotprompt/riotplan-commands-plan
            └── uses
                └── @riotprompt/riotplan (core)
```

## Adding New Commands

To add a new plan command:

1. Create a new command file (e.g., `src/export.ts`)
2. Export a function that returns a `Command`
3. Register it in `src/index.ts`
4. Add tests in `tests/`
5. Run `npm run precommit` to verify

## Links

- [RiotPlan Core](../riotplan/)
- [RiotPlan CLI](../riotplan-cli/)
