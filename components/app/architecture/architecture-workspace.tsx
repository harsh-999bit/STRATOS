'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { PageHeader, Panel, primaryButton, secondaryButton } from '@/components/app/page-header'
import { assessWorkload, type AlternativeId } from '@/lib/recommendations'
import { useActiveWorkload } from '@/lib/workload/use-active-workload'

export function ArchitectureWorkspace() {
  const { ready, workload, error } = useActiveWorkload()
  const [service, setService] = useState<AlternativeId | null>(null)
  const [deployment, setDeployment] = useState<AlternativeId | null>(null)
  const diagram = useRef<SVGSVGElement>(null)
  const assessment = workload ? assessWorkload(workload) : null
  const services = assessment?.status === 'ready' ? assessment.serviceModels : []
  const deployments = assessment?.status === 'ready' ? assessment.deploymentModels : []
  const selectedService = services.find((item) => item.id === service) ?? services.find((item) => item.compatibilityStatus === 'compatible') ?? services[0]
  const selectedDeployment = deployments.find((item) => item.id === deployment) ?? deployments[0]

  function download() {
    if (!diagram.current) return
    const svg = new XMLSerializer().serializeToString(diagram.current)
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'stratos-architecture.svg'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return <div className="flex flex-col gap-8">
    <PageHeader crumb="Architecture Visualizer" title="Architecture Visualizer"
      description="Explore a conceptual architecture using the active workload’s service and deployment models."
      actions={<Link href="/app/recommendations" className={secondaryButton}>Recommendations</Link>} />
    {!ready ? <p role="status">Loading active workload…</p> : error ? <p role="alert" className="text-destructive">{error}</p> :
      !workload ? <Panel className="flex flex-col items-start gap-3 p-6">
        <h2 className="font-heading text-xl font-semibold">Start with a workload</h2>
        <p className="text-sm text-muted-foreground">Save and activate a workload to explore its architecture.</p>
        <Link href="/app/workload" className={primaryButton}>Open Workload Builder</Link>
      </Panel> : assessment?.status === 'invalid' ? <p role="alert" className="text-destructive">{assessment.errors.join(' ')}</p> :
      selectedService && selectedDeployment ? <>
        <Panel className="flex flex-col gap-4 p-5 md:p-6">
          <h2 className="font-heading text-xl font-semibold">{workload.name}</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-2 text-sm">Service model
              <select className="rounded-lg border border-border bg-background px-3 py-2" value={selectedService.id} onChange={(e) => setService(e.target.value as AlternativeId)}>
                {services.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.compatibilityStatus}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-2 text-sm">Deployment model
              <select className="rounded-lg border border-border bg-background px-3 py-2" value={selectedDeployment.id} onChange={(e) => setDeployment(e.target.value as AlternativeId)}>
                {deployments.map((item) => <option key={item.id} value={item.id}>{item.name} · {item.compatibilityStatus}</option>)}
              </select>
            </label>
          </div>
          <p className="text-sm text-muted-foreground">{selectedService.compatibilityReasons.join(' ')} {selectedDeployment.compatibilityReasons.join(' ')}</p>
          <p className="text-sm text-muted-foreground">This diagram describes model responsibilities. Verify provider compatibility, security and data placement before deployment.</p>
        </Panel>
        <Panel className="flex flex-col gap-4 p-5 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-xl font-semibold">Layered architecture</h2>
            <button type="button" className={secondaryButton} onClick={download}>Download SVG</button>
          </div>
          <svg ref={diagram} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 350" role="img" aria-label="Conceptual architecture layers" className="w-full rounded-xl">
            <rect width="640" height="350" rx="16" fill="#071321" />
            {['Users and requests', `${selectedService.name} service`, selectedDeployment.name, 'Data and storage'].map((label, index) => <g key={label}>
              {index > 0 && <path d={`M 320 ${index * 82 - 12} v 17 l -5 -6 m 5 6 l 5 -6`} fill="none" stroke="#00d5ff" strokeWidth="2" />}
              <rect x="100" y={16 + index * 82} width="440" height="54" rx="10" fill="#102c44" stroke="#008cff" />
              <text x="320" y={49 + index * 82} textAnchor="middle" fill="#eaf4ff" fontSize="17" fontFamily="sans-serif">{label}</text>
            </g>)}
          </svg>
        </Panel>
      </> : null}
  </div>
}
