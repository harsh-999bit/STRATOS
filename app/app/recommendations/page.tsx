import type { Metadata } from 'next'
import { RecommendationWorkspace } from '@/components/app/recommendations/recommendation-workspace'

export const metadata: Metadata = { title: 'Infrastructure Recommendations' }

export default function RecommendationsPage() {
  return <RecommendationWorkspace />
}
