import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { Command } from 'commander';
import { registerPlanCommands, initCommand, validateCommand, archiveCommand } from '../src/index';

// Mock chalk to avoid color codes in tests
vi.mock('chalk', () => ({
    default: {
        green: (s: string) => s,
        red: (s: string) => s,
        yellow: (s: string) => s,
        blue: (s: string) => s,
        dim: (s: string) => s,
    }
}));

// Mock node:fs/promises
vi.mock('node:fs/promises', () => ({
    rename: vi.fn().mockResolvedValue(undefined),
    mkdir: vi.fn().mockResolvedValue(undefined),
    readFile: vi.fn().mockResolvedValue('# Status'),
    writeFile: vi.fn().mockResolvedValue(undefined),
}));

// Mock the riotplan module
const mockCreatePlan = vi.fn();
const mockValidatePlan = vi.fn();
const mockLoadPlan = vi.fn();
const mockGenerateStatus = vi.fn();

vi.mock('@riotprompt/riotplan', () => ({
    createPlan: (...args: unknown[]) => mockCreatePlan(...args),
    validatePlan: (...args: unknown[]) => mockValidatePlan(...args),
    loadPlan: (...args: unknown[]) => mockLoadPlan(...args),
    generateStatus: (...args: unknown[]) => mockGenerateStatus(...args),
}));

describe('commands-plan', () => {
    let consoleSpy: ReturnType<typeof vi.spyOn>;
    let consoleErrorSpy: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
        vi.clearAllMocks();
        consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
        consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.spyOn(process, 'exit').mockImplementation((() => {
            throw new Error('process.exit called');
        }) as never);
        
        // Default mock implementations
        mockCreatePlan.mockResolvedValue({
            plan: { metadata: { name: 'Test Plan' } },
            path: '/test/path',
            filesCreated: ['file1.md', 'file2.md', 'file3.md'],
        });
        mockValidatePlan.mockResolvedValue({
            valid: true,
            errors: [],
            warnings: [],
            info: [],
            fixable: [],
        });
        mockLoadPlan.mockResolvedValue({
            metadata: { name: 'Test Plan' },
            state: { status: 'completed' },
        });
        mockGenerateStatus.mockReturnValue('# Status');
    });

    afterEach(() => {
        consoleSpy.mockRestore();
        consoleErrorSpy.mockRestore();
        vi.restoreAllMocks();
    });

    describe('registerPlanCommands', () => {
        it('should register plan command group on program', () => {
            const program = new Command();
            registerPlanCommands(program);
            
            const planCmd = program.commands.find(cmd => cmd.name() === 'plan');
            expect(planCmd).toBeDefined();
            expect(planCmd?.description()).toBe('Plan management commands');
        });

        it('should register init, validate, and archive subcommands', () => {
            const program = new Command();
            registerPlanCommands(program);
            
            const planCmd = program.commands.find(cmd => cmd.name() === 'plan');
            const subcommands = planCmd?.commands.map(cmd => cmd.name()) ?? [];
            
            expect(subcommands).toContain('init');
            expect(subcommands).toContain('validate');
            expect(subcommands).toContain('archive');
        });
    });

    describe('initCommand', () => {
        it('should create init command with correct options', () => {
            const cmd = initCommand();
            
            expect(cmd.name()).toBe('init');
            expect(cmd.description()).toBe('Create a new plan');
        });

        it('should have required name argument', () => {
            const cmd = initCommand();
            const args = cmd.registeredArguments;
            
            expect(args.length).toBe(1);
            expect(args[0].name()).toBe('name');
            expect(args[0].required).toBe(true);
        });

        it('should call createPlan and output success', async () => {
            const cmd = initCommand();
            await cmd.parseAsync(['node', 'test', 'my-plan']);
            
            expect(mockCreatePlan).toHaveBeenCalledWith(expect.objectContaining({
                code: 'my-plan',
                name: 'My Plan',
            }));
            expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('Created plan'));
        });

        it('should handle errors gracefully', async () => {
            mockCreatePlan.mockRejectedValue(new Error('Creation failed'));
            const cmd = initCommand();
            
            await expect(cmd.parseAsync(['node', 'test', 'my-plan']))
                .rejects.toThrow('process.exit called');
            expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining('Failed to create plan'));
        });

        it('should create plan with many files', async () => {
            mockCreatePlan.mockResolvedValue({
                plan: { metadata: { name: 'Test Plan' } },
                path: '/test/path',
                filesCreated: ['f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7'],
            });
            const cmd = initCommand();
            await cmd.parseAsync(['node', 'test', 'my-plan']);
            
            expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('and 2 more'));
        });
    });

    describe('validateCommand', () => {
        it('should create validate command with correct options', () => {
            const cmd = validateCommand();
            
            expect(cmd.name()).toBe('validate');
            expect(cmd.description()).toBe('Validate plan structure');
        });

        it('should call validatePlan and output success for valid plan', async () => {
            const cmd = validateCommand();
            await cmd.parseAsync(['node', 'test']);
            
            expect(mockValidatePlan).toHaveBeenCalled();
            expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('Plan is valid'));
        });

        it('should output JSON when --json flag is used', async () => {
            const cmd = validateCommand();
            
            await expect(cmd.parseAsync(['node', 'test', '--json']))
                .rejects.toThrow('process.exit called');
            expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('"valid": true'));
        });

        it('should output errors for invalid plan', async () => {
            mockValidatePlan.mockResolvedValue({
                valid: false,
                errors: [{ code: 'ERR001', message: 'Test error' }],
                warnings: [{ code: 'WARN001', message: 'Test warning' }],
                info: [{ message: 'Test info' }],
                fixable: ['fix1'],
            });
            const cmd = validateCommand();
            
            await expect(cmd.parseAsync(['node', 'test']))
                .rejects.toThrow('process.exit called');
            expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('ERR001'));
            expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('WARN001'));
            expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('Test info'));
        });

        it('should handle validation errors', async () => {
            mockValidatePlan.mockRejectedValue(new Error('Validation error'));
            const cmd = validateCommand();
            
            await expect(cmd.parseAsync(['node', 'test']))
                .rejects.toThrow('process.exit called');
            expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining('Validation failed'));
        });
    });

    describe('archiveCommand', () => {
        it('should create archive command with correct options', () => {
            const cmd = archiveCommand();
            
            expect(cmd.name()).toBe('archive');
            expect(cmd.description()).toBe('Archive a completed plan');
        });

        it('should archive completed plan', async () => {
            const cmd = archiveCommand();
            await cmd.parseAsync(['node', 'test']);
            
            expect(mockLoadPlan).toHaveBeenCalled();
            expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('Archived'));
        });

        it('should warn for incomplete plan without force', async () => {
            mockLoadPlan.mockResolvedValue({
                metadata: { name: 'Test Plan' },
                state: { status: 'in_progress' },
            });
            const cmd = archiveCommand();
            
            await expect(cmd.parseAsync(['node', 'test']))
                .rejects.toThrow('process.exit called');
            expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('not completed'));
        });

        it('should have --mark-complete option', () => {
            const cmd = archiveCommand();
            const options = cmd.options.map((o) => o.long);
            expect(options).toContain('--mark-complete');
        });

        it('should archive with --force flag', async () => {
            mockLoadPlan.mockResolvedValue({
                metadata: { name: 'Test Plan' },
                state: { status: 'in_progress' },
            });
            const cmd = archiveCommand();
            await cmd.parseAsync(['node', 'test', '--force']);
            
            expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining('Archived'));
        });

        it('should handle archive errors', async () => {
            mockLoadPlan.mockRejectedValue(new Error('Load failed'));
            const cmd = archiveCommand();
            
            await expect(cmd.parseAsync(['node', 'test']))
                .rejects.toThrow('process.exit called');
            expect(consoleErrorSpy).toHaveBeenCalledWith(expect.stringContaining('Archive failed'));
        });
    });
});
