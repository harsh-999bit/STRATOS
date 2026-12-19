'use client'

import { CheckboxField, NumberField, SelectField, TextAreaField, TextField } from './fields'
import { Panel } from '@/components/app/page-header'
import {
  APPLICATION_CATEGORIES,
  AVAILABILITY_REQUIREMENTS,
  DATA_SENSITIVITY_LEVELS,
  OS_CONTROL_LEVELS,
  workloadFieldId,
  type WorkloadField,
  type WorkloadFieldErrors,
  type WorkloadFormValues,
} from '@/lib/workload'

const AVAILABILITY_LABELS: Record<(typeof AVAILABILITY_REQUIREMENTS)[number], string> = {
  '99.0': '99.0% — standard',
  '99.9': '99.9% — high',
  '99.95': '99.95% — very high',
  '99.99': '99.99% — mission critical',
}

const SENSITIVITY_LABELS: Record<(typeof DATA_SENSITIVITY_LEVELS)[number], string> = {
  public: 'Public',
  internal: 'Internal',
  confidential: 'Confidential',
  restricted: 'Restricted',
}

const OS_LABELS: Record<(typeof OS_CONTROL_LEVELS)[number], string> = {
  none: 'Not required',
  preferred: 'Preferred',
  required: 'Required',
}

export function WorkloadForm({
  value,
  errors,
  onChange,
}: {
  value: WorkloadFormValues
  errors: WorkloadFieldErrors
  onChange: <K extends WorkloadField>(key: K, next: WorkloadFormValues[K]) => void
}) {
  return (
    <div className="flex flex-col gap-6">
      <Section
        title="Application information"
        description="Name the system this profile describes. Later recommendations refer to this name."
      >
        <TextField
          id={workloadFieldId('name')}
          label="Application name"
          required
          placeholder="Checkout API"
          maxLength={80}
          value={value.name}
          error={errors.name}
          onChange={(next) => onChange('name', next)}
        />
        <SelectField
          id={workloadFieldId('category')}
          label="Application category"
          hint="Groups this workload with similar systems."
          value={value.category}
          error={errors.category}
          options={APPLICATION_CATEGORIES.map((category) => ({ value: category, label: category }))}
          onChange={(next) => {
            if ((APPLICATION_CATEGORIES as readonly string[]).includes(next)) {
              onChange('category', next as WorkloadFormValues['category'])
            }
          }}
        />
        <TextAreaField
          id={workloadFieldId('description')}
          label="Description"
          required
          className="md:col-span-2"
          placeholder="Handles payment requests for the campus storefront during term time."
          maxLength={600}
          hint="What the application does, and who depends on it."
          value={value.description}
          error={errors.description}
          onChange={(next) => onChange('description', next)}
        />
      </Section>

      <Section
        title="Traffic and users"
        description="Describe a typical day. Traffic templates below are scaled to the average request rate."
      >
        <NumberField
          id={workloadFieldId('dailyActiveUsers')}
          label="Daily active users"
          integer
          hint="Distinct users expected on a representative day."
          value={value.dailyActiveUsers}
          error={errors.dailyActiveUsers}
          onChange={(next) => onChange('dailyActiveUsers', next)}
        />
        <NumberField
          id={workloadFieldId('peakConcurrentUsers')}
          label="Peak concurrent users"
          integer
          hint="The most users online at the same moment. Cannot exceed daily active users."
          value={value.peakConcurrentUsers}
          error={errors.peakConcurrentUsers}
          onChange={(next) => onChange('peakConcurrentUsers', next)}
        />
        <NumberField
          id={workloadFieldId('averageRequestsPerSecond')}
          label="Average requests per second"
          hint="Sustained request rate. Choosing a template reshapes the 24-hour profile around this number."
          value={value.averageRequestsPerSecond}
          error={errors.averageRequestsPerSecond}
          onChange={(next) => onChange('averageRequestsPerSecond', next)}
        />
        <NumberField
          id={workloadFieldId('averageProcessingMs')}
          label="Average processing time (ms)"
          integer
          hint="Time to handle one request, excluding client network delay."
          value={value.averageProcessingMs}
          error={errors.averageProcessingMs}
          onChange={(next) => onChange('averageProcessingMs', next)}
        />
      </Section>

      <Section
        title="Infrastructure requirements"
        description="Starting size for compute and data. Cost and capacity modules will compare this with predicted demand."
      >
        <NumberField
          id={workloadFieldId('cpuCores')}
          label="CPU cores"
          hint="Total cores the application should be able to use."
          value={value.cpuCores}
          error={errors.cpuCores}
          onChange={(next) => onChange('cpuCores', next)}
        />
        <NumberField
          id={workloadFieldId('ramGb')}
          label="RAM (GB)"
          value={value.ramGb}
          error={errors.ramGb}
          onChange={(next) => onChange('ramGb', next)}
        />
        <NumberField
          id={workloadFieldId('storageGb')}
          label="Storage (GB)"
          hint="Persistent disk, not cache."
          value={value.storageGb}
          error={errors.storageGb}
          onChange={(next) => onChange('storageGb', next)}
        />
        <NumberField
          id={workloadFieldId('monthlyOutboundGb')}
          label="Monthly outbound transfer (GB)"
          hint="Data sent out of the cloud region in a month. Zero is allowed."
          value={value.monthlyOutboundGb}
          error={errors.monthlyOutboundGb}
          onChange={(next) => onChange('monthlyOutboundGb', next)}
        />
      </Section>

      <Section
        title="Constraints"
        description="Limits that narrow the service model, placement, and architecture."
      >
        <SelectField
          id={workloadFieldId('availability')}
          label="Availability requirement"
          value={value.availability}
          error={errors.availability}
          options={AVAILABILITY_REQUIREMENTS.map((item) => ({ value: item, label: AVAILABILITY_LABELS[item] }))}
          onChange={(next) => {
            if ((AVAILABILITY_REQUIREMENTS as readonly string[]).includes(next)) {
              onChange('availability', next as WorkloadFormValues['availability'])
            }
          }}
        />
        <SelectField
          id={workloadFieldId('dataSensitivity')}
          label="Data sensitivity"
          value={value.dataSensitivity}
          error={errors.dataSensitivity}
          options={DATA_SENSITIVITY_LEVELS.map((item) => ({ value: item, label: SENSITIVITY_LABELS[item] }))}
          onChange={(next) => {
            if ((DATA_SENSITIVITY_LEVELS as readonly string[]).includes(next)) {
              onChange('dataSensitivity', next as WorkloadFormValues['dataSensitivity'])
            }
          }}
        />
        <SelectField
          id={workloadFieldId('osControl')}
          label="OS-level control"
          hint="Required when the team must choose the operating system, runtime, or host image."
          value={value.osControl}
          error={errors.osControl}
          options={OS_CONTROL_LEVELS.map((item) => ({ value: item, label: OS_LABELS[item] }))}
          onChange={(next) => {
            if ((OS_CONTROL_LEVELS as readonly string[]).includes(next)) {
              onChange('osControl', next as WorkloadFormValues['osControl'])
            }
          }}
        />
        <NumberField
          id={workloadFieldId('monthlyBudgetInr')}
          label="Monthly budget (INR)"
          integer
          hint="Use 0 when a budget has not been assigned."
          value={value.monthlyBudgetInr}
          error={errors.monthlyBudgetInr}
          onChange={(next) => onChange('monthlyBudgetInr', next)}
        />
        <CheckboxField
          id={workloadFieldId('campusDataResidency')}
          className="md:col-span-2"
          label="Require campus data residency"
          hint="Keep this workload’s data inside the campus boundary."
          checked={value.campusDataResidency}
          error={errors.campusDataResidency}
          onChange={(next) => onChange('campusDataResidency', next)}
        />
      </Section>
    </div>
  )
}

function Section({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <Panel className="flex flex-col gap-6 p-6 md:p-8">
      <div className="flex flex-col gap-1.5">
        <h2 className="font-heading text-xl font-semibold text-foreground">{title}</h2>
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">{description}</p>
      </div>
      <div className="grid gap-5 md:grid-cols-2">{children}</div>
    </Panel>
  )
}
