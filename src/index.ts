/**
 * @riotprompt/riotplan-commands-plan
 * 
 * Plan management commands for RiotPlan CLI
 */

import { Command } from "commander";
import { initCommand } from "./init";
import { validateCommand } from "./validate";
import { archiveCommand } from "./archive";

export { initCommand } from "./init";
export { validateCommand } from "./validate";
export { archiveCommand } from "./archive";

/**
 * Register all plan commands on a Commander program
 */
export function registerPlanCommands(program: Command): void {
    const planCmd = program
        .command("plan")
        .description("Plan management commands");

    planCmd.addCommand(initCommand());
    planCmd.addCommand(validateCommand());
    planCmd.addCommand(archiveCommand());
}
