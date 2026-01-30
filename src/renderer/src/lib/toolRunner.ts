import { FunctionCallResult, InferenceResponse, ResponseFormat } from '@shared/types'
import { TOOL_LIST, ToolName } from '@shared/tools'

export type ToolAssistantAction =
    | {
          type: 'respond'
          content: string
          raw: string
      }
    | {
          type: 'tool_call'
          tool: ToolName
          arguments: Record<string, any>
          raw: string
      }

const TOOL_NAME_SET = new Set<string>(TOOL_LIST.map((tool) => tool.name))

const cloneSchema = <T>(schema: T): T =>
    JSON.parse(JSON.stringify(schema ?? {}))

const buildToolSchemas = () =>
    TOOL_LIST.map((tool) => ({
        title: `Call ${tool.name}`,
        type: 'object',
        properties: {
            action: { const: 'tool_call' },
            tool: { const: tool.name },
            arguments: cloneSchema(tool.parameters)
        },
        required: ['action', 'tool', 'arguments'],
        additionalProperties: false
    }))

const TOOL_DECISION_SCHEMA = {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title: 'ToolDecision',
    oneOf: [
        {
            title: 'Respond',
            type: 'object',
            properties: {
                action: { const: 'respond' },
                content: { type: 'string' }
            },
            required: ['action', 'content'],
            additionalProperties: false
        },
        ...buildToolSchemas()
    ]
}

const normalizeArguments = (value: unknown): Record<string, any> =>
    value && typeof value === 'object' ? (value as Record<string, any>) : {}

const isToolName = (value: unknown): value is ToolName =>
    typeof value === 'string' && TOOL_NAME_SET.has(value)

const isStructuredDecision = (
    value: any
): value is { action: 'respond'; content: string } | { action: 'tool_call'; tool: ToolName; arguments?: Record<string, any> } => {
    if (!value || typeof value !== 'object') return false
    if (value.action === 'respond' && typeof value.content === 'string') {
        return true
    }
    if (value.action === 'tool_call' && isToolName(value.tool)) {
        return true
    }
    return false
}

const toActionFromStructured = (decision: any): ToolAssistantAction | null => {
    if (!isStructuredDecision(decision)) return null
    if (decision.action === 'respond') {
        return {
            type: 'respond',
            content: decision.content,
            raw: JSON.stringify(decision)
        }
    }
    return {
        type: 'tool_call',
        tool: decision.tool,
        arguments: normalizeArguments(decision.arguments),
        raw: JSON.stringify(decision)
    }
}

const formatToolsForPrompt = (): string =>
    TOOL_LIST.map((tool) => {
        const schema = JSON.stringify(tool.parameters, null, 2)
        const usage = tool.usage ? `Usage: ${tool.usage}` : null
        return [
            `Name: ${tool.name}`,
            `Description: ${tool.description}`,
            ...(usage ? [usage] : []),
            `JSON Schema: ${schema}`
        ].join('\n')
    }).join('\n\n')

const PROMPT_HEADER = [
    'You are an efficient AI assistant that can optionally call structured tools.',
    'Decide to call a tool only when its description/usage clearly matches the user request and you have enough details to execute it.',
    'Never call fetch_url unless the user provides a specific URL or explicitly asks you to open a specific webpage.',
    'If you need a URL or path to use a tool, ask a follow-up question instead of guessing.',
    'If no tool is needed, respond normally.',
    'You must ONLY respond using strict minified JSON following one of these schemas:',
    `1) {"action":"respond","content":"final natural language answer"}`,
    `2) {"action":"tool_call","tool":"<tool_name>","arguments":{...}}`,
    'Call at most one tool per turn and never invent tools that are not listed.'
].join('\n')

export const buildInitialToolPrompt = (userPrompt: string): string => {
    return [
        PROMPT_HEADER,
        'TOOLS:',
        formatToolsForPrompt(),
        'USER_REQUEST:',
        userPrompt
    ].join('\n\n')
}

export const buildToolDecisionResponseFormat = (): ResponseFormat => ({
    type: 'json_schema',
    name: 'ToolDecision',
    schema: cloneSchema(TOOL_DECISION_SCHEMA)
})

export const buildNaturalResponsePrompt = (userPrompt: string): string => {
    return [
        'You are now in normal chat mode. Respond in natural language without using JSON, function-call schemas, or tool instructions.',
        'If the user asked for a Word file earlier but now just wants information, answer normally without saving anything.',
        'USER_REQUEST:',
        userPrompt
    ].join('\n\n')
}

export const buildToolResultResponsePrompt = (
    userPrompt: string,
    toolCall: ToolAssistantAction & { type: 'tool_call' },
    toolResult: FunctionCallResult
): string => {
    return [
        'You already executed the requested tool. Craft the final assistant reply directly for the user.',
        'Do NOT output JSON. Respond with natural language only.',
        'If the tool succeeded, confirm the Word file creation and mention the file name or path when available. If it failed, apologize and explain the error.',
        `USER_REQUEST:\n${userPrompt}`,
        `TOOL_CALL:\n${toolCall.raw}`,
        `TOOL_RESULT:\n${JSON.stringify(toolResult)}`
    ].join('\n\n')
}

const safeJsonParse = (raw: string): any | null => {
    try {
        return JSON.parse(raw)
    } catch {
        const match = raw.match(/\{[\s\S]*\}/)
        if (!match) return null
        try {
            return JSON.parse(match[0])
        } catch {
            return null
        }
    }
}

export const parseAssistantAction = (raw: string): ToolAssistantAction => {
    const trimmed = (raw || '').trim()
    const parsed = safeJsonParse(trimmed)
    if (!parsed || typeof parsed !== 'object') {
        return {
            type: 'respond',
            content: trimmed || raw,
            raw
        }
    }

    if (parsed.action === 'tool_call' && typeof parsed.tool === 'string') {
        return {
            type: 'tool_call',
            tool: parsed.tool as ToolName,
            arguments: typeof parsed.arguments === 'object' ? parsed.arguments : {},
            raw: JSON.stringify(parsed)
        }
    }

    if (parsed.action === 'respond' && typeof parsed.content === 'string') {
        return {
            type: 'respond',
            content: parsed.content,
            raw: JSON.stringify(parsed)
        }
    }

    return {
        type: 'respond',
        content: trimmed || raw,
        raw
    }
}

export const resolveAssistantAction = (
    response: Pick<InferenceResponse, 'text' | 'structured'>
): ToolAssistantAction => {
    const structuredAction = toActionFromStructured(response.structured)
    if (structuredAction) {
        return structuredAction
    }
    return parseAssistantAction(response.text)
}

