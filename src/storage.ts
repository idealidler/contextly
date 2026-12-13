import { normalizeModel } from './prompt';
import type {
    LegacyModel,
    NormalizedModel,
    RulesFile,
    StoredModel,
    WebviewToHostMessage
} from './types';

export type StorageErrorCode =
    | 'INVALID_JSON'
    | 'INVALID_SCHEMA'
    | 'INVALID_MODEL_NAME'
    | 'READ_FAILED'
    | 'WRITE_FAILED';

export class ContextlyStorageError extends Error {
    readonly code: StorageErrorCode;

    constructor(code: StorageErrorCode, message: string, cause?: unknown) {
        super(message, cause !== undefined ? { cause } : undefined);
        this.name = 'ContextlyStorageError';
        this.code = code;
    }
}

export const FORBIDDEN_MODEL_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function isPlainObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function isSafeModelName(name: unknown): name is string {
    if (typeof name !== 'string') {
        return false;
    }

    const trimmed = name.trim();
    if (trimmed.length === 0) {
        return false;
    }

    return !FORBIDDEN_MODEL_KEYS.has(name) && !FORBIDDEN_MODEL_KEYS.has(trimmed);
}

export function assertSafeModelName(name: string): string {
    if (!isSafeModelName(name)) {
        throw new ContextlyStorageError(
            'INVALID_MODEL_NAME',
            `Invalid context name '${String(name)}'. Names cannot be empty or reserved JavaScript keys.`
        );
    }

    return name;
}

export function createEmptyRulesFile(): RulesFile {
    return {
        models: Object.create(null) as Record<string, LegacyModel | StoredModel>
    };
}

export function hasModel(rules: RulesFile, modelName: string): boolean {
    return isSafeModelName(modelName) && Object.hasOwn(rules.models, modelName);
}

export function getModelEntry(
    rules: RulesFile,
    modelName: string
): LegacyModel | StoredModel | undefined {
    if (!hasModel(rules, modelName)) {
        return undefined;
    }

    return rules.models[modelName];
}

export function setModelEntry(
    rules: RulesFile,
    modelName: string,
    entry: LegacyModel | StoredModel
): void {
    assertSafeModelName(modelName);
    Object.defineProperty(rules.models, modelName, {
        value: entry,
        enumerable: true,
        writable: true,
        configurable: true
    });
}

export function deleteModelEntry(rules: RulesFile, modelName: string): boolean {
    assertSafeModelName(modelName);
    if (!Object.hasOwn(rules.models, modelName)) {
        return false;
    }

    return delete rules.models[modelName];
}

function sanitizeStoredModel(key: string, raw: Record<string, unknown>): StoredModel {
    if (raw.context !== undefined && typeof raw.context !== 'string') {
        throw new ContextlyStorageError(
            'INVALID_SCHEMA',
            `Model '${key}' has an invalid 'context' field (expected string).`
        );
    }

    const readOptionalString = (field: unknown): string | undefined =>
        typeof field === 'string' && field.length > 0 ? field : undefined;

    const readOptionalStringArray = (field: unknown): string[] | undefined => {
        if (!Array.isArray(field)) {
            return undefined;
        }

        return field.filter((item): item is string => typeof item === 'string');
    };

    return {
        context: typeof raw.context === 'string' ? raw.context : '',
        description: readOptionalString(raw.description),
        tags: readOptionalStringArray(raw.tags),
        intent: readOptionalString(raw.intent),
        role: readOptionalString(raw.role),
        task: readOptionalString(raw.task),
        constraints: readOptionalStringArray(raw.constraints),
        outputFormat: readOptionalString(raw.outputFormat),
        examples: readOptionalString(raw.examples),
        successCriteria: readOptionalStringArray(raw.successCriteria),
        updatedAt: readOptionalString(raw.updatedAt),
        lastUsedAt: readOptionalString(raw.lastUsedAt)
    };
}

export function parseRulesContent(rawText: string): RulesFile {
    let parsed: unknown;
    try {
        parsed = JSON.parse(rawText);
    } catch (err) {
        throw new ContextlyStorageError(
            'INVALID_JSON',
            'Your local .contextly.json file contains invalid JSON.',
            err
        );
    }

    if (!isPlainObject(parsed)) {
        throw new ContextlyStorageError(
            'INVALID_SCHEMA',
            'Your local .contextly.json root must be a JSON object.'
        );
    }

    if (!isPlainObject(parsed.models)) {
        throw new ContextlyStorageError(
            'INVALID_SCHEMA',
            'Your local .contextly.json must contain a "models" object.'
        );
    }

    const rules = createEmptyRulesFile();

    for (const [key, value] of Object.entries(parsed.models)) {
        if (!isSafeModelName(key)) {
            continue;
        }

        if (typeof value === 'string') {
            setModelEntry(rules, key, value);
            continue;
        }

        if (isPlainObject(value)) {
            setModelEntry(rules, key, sanitizeStoredModel(key, value));
            continue;
        }

        throw new ContextlyStorageError(
            'INVALID_SCHEMA',
            `Model '${key}' in .contextly.json must be a string or an object.`
        );
    }

    return rules;
}

export function serializeRulesContent(rules: RulesFile): string {
    const cleanModels = Object.create(null) as Record<string, LegacyModel | StoredModel>;

    for (const key of Object.keys(rules.models)) {
        if (!isSafeModelName(key) || !Object.hasOwn(rules.models, key)) {
            continue;
        }

        Object.defineProperty(cleanModels, key, {
            value: rules.models[key],
            enumerable: true,
            writable: true,
            configurable: true
        });
    }

    return JSON.stringify({ models: cleanModels }, null, 4);
}

export function getModels(rules: RulesFile): NormalizedModel[] {
    return Object.keys(rules.models)
        .filter(key => isSafeModelName(key) && Object.hasOwn(rules.models, key))
        .map(name => normalizeModel(name, rules.models[name]))
        .sort((left, right) => left.name.localeCompare(right.name));
}

export interface WorkspaceFsLike<TUri = unknown> {
    readFile(uri: TUri): PromiseLike<Uint8Array>;
    writeFile(uri: TUri, content: Uint8Array): PromiseLike<void>;
}

export function isFileNotFoundError(err: unknown): boolean {
    if (typeof err !== 'object' || err === null) {
        return false;
    }

    const maybeCode = (err as { code?: unknown }).code;
    return maybeCode === 'FileNotFound';
}

export async function readRulesFile<TUri>(
    fsApi: WorkspaceFsLike<TUri>,
    uri: TUri
): Promise<RulesFile> {
    let bytes: Uint8Array;
    try {
        bytes = await fsApi.readFile(uri);
    } catch (err) {
        if (isFileNotFoundError(err)) {
            return createEmptyRulesFile();
        }

        throw new ContextlyStorageError(
            'READ_FAILED',
            'Failed to read .contextly.json from workspace.',
            err
        );
    }

    const rawText = new TextDecoder('utf-8').decode(bytes);
    return parseRulesContent(rawText);
}

export async function writeRulesFile<TUri>(
    fsApi: WorkspaceFsLike<TUri>,
    uri: TUri,
    rules: RulesFile
): Promise<void> {
    const content = serializeRulesContent(rules);
    const bytes = new TextEncoder().encode(content);
    try {
        await fsApi.writeFile(uri, bytes);
    } catch (err) {
        throw new ContextlyStorageError(
            'WRITE_FAILED',
            'Failed to write .contextly.json to workspace.',
            err
        );
    }
}

export function parseWebviewMessage(raw: unknown): WebviewToHostMessage | null {
    if (!isPlainObject(raw) || typeof raw.command !== 'string') {
        return null;
    }

    switch (raw.command) {
        case 'ready':
            return { command: 'ready' };

        case 'selectWorkspaceFolder':
            if (typeof raw.workspaceUri !== 'string' || raw.workspaceUri.trim().length === 0) {
                return null;
            }
            return {
                command: 'selectWorkspaceFolder',
                workspaceUri: raw.workspaceUri
            };

        case 'copyModel':
        case 'openInChat':
        case 'deleteModel': {
            if (typeof raw.modelName !== 'string') {
                return null;
            }
            const trimmed = raw.modelName.trim();
            if (!isSafeModelName(trimmed)) {
                return null;
            }
            return {
                command: raw.command,
                modelName: trimmed
            };
        }

        case 'saveModel': {
            const readString = (value: unknown): string => (typeof value === 'string' ? value : '');
            return {
                command: 'saveModel',
                copyAfterSave: raw.copyAfterSave === true,
                originalModelName: readString(raw.originalModelName),
                modelName: readString(raw.modelName),
                modelDescription: readString(raw.modelDescription),
                modelTags: readString(raw.modelTags),
                modelIntent: readString(raw.modelIntent),
                modelRole: readString(raw.modelRole),
                modelTask: readString(raw.modelTask),
                modelConstraints: readString(raw.modelConstraints),
                modelOutputFormat: readString(raw.modelOutputFormat),
                modelContext: readString(raw.modelContext),
                modelSuccessCriteria: readString(raw.modelSuccessCriteria),
                modelExamples: readString(raw.modelExamples)
            };
        }

        default:
            return null;
    }
}
