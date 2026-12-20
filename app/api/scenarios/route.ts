import { listScenarios, saveScenario, ScenarioError } from '@/lib/scenarios/repository'
import { scenarioErrorResponse } from '@/lib/scenarios/http'

export const dynamic = 'force-dynamic'

export async function GET() {
  try { return Response.json(await listScenarios()) }
  catch (error) { return scenarioErrorResponse(error) }
}

export async function POST(request: Request) {
  try {
    const length = Number(request.headers.get('content-length') ?? 0)
    if (length > 100_000) throw new ScenarioError(413, 'Scenario request is too large.')
    const body = await request.text()
    if (body.length > 100_000) throw new ScenarioError(413, 'Scenario request is too large.')
    let input: unknown
    try { input = JSON.parse(body) }
    catch { throw new ScenarioError(400, 'Invalid JSON request.') }
    return Response.json(await saveScenario(input), { status: 201 })
  } catch (error) { return scenarioErrorResponse(error) }
}
