import { AgentStatus } from '@shared/types'


interface AgentStepsMessageProps {
	steps: (AgentStatus & { timestamp: number })[]
	isProcessing?: boolean
}

export const AgentStepsMessage = ({ steps }: AgentStepsMessageProps) => {

	if (steps.length === 0) return null

	const lastStep = steps[steps.length - 1]

	const latestWithFiles = [...steps].reverse().find((s) => {
		const details: any = (s as any).details
		return (
			(Array.isArray(details?.functionNames) && details.functionNames.length > 0) ||
			typeof details?.chunksUsed === 'number'
		)
	})

	const chunksUsed = (latestWithFiles as any)?.details?.chunksUsed as number | undefined
	const functionNames = (((latestWithFiles as any)?.details?.functionNames) || []) as string[]

	return (
		<div className="mb-3 max-w-3xl">
			<div className="bg-gray-50 border border-gray-200 rounded-xl px-3 py-2">
				<div className="flex items-center gap-2 mb-1">
					<span className="text-xs text-gray-700 font-medium">Context</span>
					{typeof chunksUsed === 'number' && (
						<span className="text-xs text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
							{chunksUsed} fragments
						</span>
					)}
				</div>
				<div className="text-xs text-gray-600">
					<p>{lastStep.message}</p>
					{functionNames.length > 0 && (
						<div className="flex flex-wrap gap-1 mt-1">
							{functionNames.map((name: string, idx: number) => (
								<span key={`${name}-${idx}`} className="inline-flex items-center px-1.5 py-1 rounded text-[11px] bg-gray-100 text-gray-700">
									{name}
								</span>
							))}
						</div>
					)}
				</div>
			</div>
		</div>
	)
}
