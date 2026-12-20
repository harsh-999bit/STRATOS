import { compareScenarios } from '@/lib/scenarios/repository'
import { scenarioErrorResponse } from '@/lib/scenarios/http'

export const dynamic = 'force-dynamic'
export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams
    return Response.json(await compareScenarios(params.get('left') ?? '', params.get('right') ?? ''))
  } catch (error) { return scenarioErrorResponse(error) }
}
