import 'server-only'
import { ScenarioError } from './repository'

export function scenarioErrorResponse(error: unknown): Response {
  return Response.json(
    { error: error instanceof ScenarioError ? error.message : 'Unable to complete the scenario request.' },
    { status: error instanceof ScenarioError ? error.status : 500 },
  )
}
