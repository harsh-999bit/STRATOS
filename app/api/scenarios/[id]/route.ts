import { deleteScenario, getScenario } from '@/lib/scenarios/repository'
import { scenarioErrorResponse } from '@/lib/scenarios/http'

type Context = { params: Promise<{ id: string }> }
export const dynamic = 'force-dynamic'

export async function GET(_request: Request, { params }: Context) {
  try { return Response.json(await getScenario((await params).id)) }
  catch (error) { return scenarioErrorResponse(error) }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    await deleteScenario((await params).id)
    return new Response(null, { status: 204 })
  } catch (error) { return scenarioErrorResponse(error) }
}
