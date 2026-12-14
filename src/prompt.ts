import type { LegacyModel, NormalizedModel, PromptStats, StoredModel } from './types';

export function indentBlock(value: string, spaces: number): string {
    const padding = ' '.repeat(spaces);
    return value
        .split('\n')
        .map(line => `${padding}${line}`)
        .join('\n');
}

export function summarizeContext(context: string, maxLength = 90): string {
    const singleLine = context.replace(/\s+/g, ' ').trim();
    if (singleLine.length <= maxLength) {
        return singleLine;
    }

    return `${singleLine.slice(0, Math.max(0, maxLength - 3))}...`;
}

export function parseTags(rawTags: string): string[] {
    return rawTags
        .split(',')
        .map(tag => tag.trim())
        .filter(tag => tag.length > 0);
}

export function parseMultilineList(rawValue: string): string[] {
    return rawValue
        .split('\n')
        .map(item => item.replace(/^\s*[-*]\s?/, '').trim())
        .filter(item => item.length > 0);
}

function sanitizeStringArray(value: unknown): string[] {
    if (!Array.isArray(value)) {
        return [];
    }

    return value
        .filter((entry): entry is string => typeof entry === 'string')
        .map(entry => entry.trim())
        .filter(entry => entry.length > 0);
}

export function normalizeModel(name: string, value: LegacyModel | StoredModel): NormalizedModel {
    if (typeof value === 'string') {
        return {
            name,
            context: value,
            description: '',
            tags: [],
            intent: '',
            role: '',
            task: '',
            constraints: [],
            outputFormat: '',
            examples: '',
            successCriteria: []
        };
    }

    return {
        name,
        context: typeof value.context === 'string' ? value.context : '',
        description: typeof value.description === 'string' ? value.description : '',
        tags: sanitizeStringArray(value.tags),
        intent: typeof value.intent === 'string' ? value.intent : '',
        role: typeof value.role === 'string' ? value.role : '',
        task: typeof value.task === 'string' ? value.task : '',
        constraints: sanitizeStringArray(value.constraints),
        outputFormat: typeof value.outputFormat === 'string' ? value.outputFormat : '',
        examples: typeof value.examples === 'string' ? value.examples : '',
        successCriteria: sanitizeStringArray(value.successCriteria),
        updatedAt: typeof value.updatedAt === 'string' ? value.updatedAt : undefined,
        lastUsedAt: typeof value.lastUsedAt === 'string' ? value.lastUsedAt : undefined
    };
}

export function toStoredModel(
    model: NormalizedModel,
    timestamps?: { updatedAt?: string; lastUsedAt?: string }
): StoredModel {
    return {
        context: model.context,
        description: model.description || undefined,
        tags: model.tags.length > 0 ? model.tags : undefined,
        intent: model.intent || undefined,
        role: model.role || undefined,
        task: model.task || undefined,
        constraints: model.constraints.length > 0 ? model.constraints : undefined,
        outputFormat: model.outputFormat || undefined,
        examples: model.examples || undefined,
        successCriteria: model.successCriteria.length > 0 ? model.successCriteria : undefined,
        updatedAt: timestamps?.updatedAt ?? model.updatedAt,
        lastUsedAt: timestamps?.lastUsedAt ?? model.lastUsedAt
    };
}

export function buildPrompt(model: NormalizedModel): string {
    const sections: string[] = ['<prompt>', `  <name>${model.name}</name>`];

    if (model.description) {
        sections.push(`  <description>${model.description}</description>`);
    }

    if (model.tags.length > 0) {
        sections.push(`  <tags>${model.tags.join(', ')}</tags>`);
    }

    if (model.intent) {
        sections.push('  <intent>');
        sections.push(indentBlock(model.intent, 4));
        sections.push('  </intent>');
    }

    if (model.role) {
        sections.push('  <role>');
        sections.push(indentBlock(model.role, 4));
        sections.push('  </role>');
    }

    if (model.task) {
        sections.push('  <task>');
        sections.push(indentBlock(model.task, 4));
        sections.push('  </task>');
    }

    if (model.context) {
        sections.push('  <context>');
        sections.push(indentBlock(model.context, 4));
        sections.push('  </context>');
    }

    if (model.constraints.length > 0) {
        sections.push('  <constraints>');
        sections.push(...model.constraints.map(item => `    - ${item}`));
        sections.push('  </constraints>');
    }

    if (model.outputFormat) {
        sections.push('  <output_format>');
        sections.push(indentBlock(model.outputFormat, 4));
        sections.push('  </output_format>');
    }

    if (model.successCriteria.length > 0) {
        sections.push('  <success_criteria>');
        sections.push(...model.successCriteria.map(item => `    - ${item}`));
        sections.push('  </success_criteria>');
    }

    if (model.examples) {
        sections.push('  <examples>');
        sections.push(indentBlock(model.examples, 4));
        sections.push('  </examples>');
    }

    sections.push('</prompt>');
    return sections.join('\n');
}

export function estimateTokens(text: string): number {
    if (text.length === 0) {
        return 0;
    }

    return Math.ceil(text.length / 4);
}

export function formatPromptStats(chars: number, tokens: number): string {
    return `~${tokens} tokens • ${chars} chars`;
}

export function getPromptStats(input: NormalizedModel | string): PromptStats {
    const promptText = typeof input === 'string' ? input : buildPrompt(input);
    const chars = promptText.length;
    const tokens = estimateTokens(promptText);
    return {
        chars,
        tokens,
        label: formatPromptStats(chars, tokens)
    };
}
