import { listScenarios, saveScenario, ScenarioError } from '@/lib/scenarios/repository'
import { scenarioErrorResponse } from '@/lib/scenarios/http'
import { readLimitedBody } from '@/lib/http/read-body'

export const dynamic = 'force-dynamic'

export async function GET() {
  try { return Response.json(await listScenarios()) }
  catch (error) { return scenarioErrorResponse(error) }
}

export async function POST(request: Request) {
  try {
    const body = await readLimitedBody(request, 100_000)
    if (!body.ok) throw new ScenarioError(body.tooLarge ? 413 : 400,
      body.tooLarge ? 'Scenario request is too large.' : 'Could not read the scenario request.')
    let input: unknown
    try { input = JSON.parse(body.text) }
    catch { throw new ScenarioError(400, 'Invalid JSON request.') }
    return Response.json(await saveScenario(input), { status: 201 })
  } catch (error) { return scenarioErrorResponse(error) }
}
