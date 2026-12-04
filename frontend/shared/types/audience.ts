export type HitSource = 'web' | 'terminal'

/** Réponse publique de GET /api/stats (statistiques agrégées, lecture seule). */
export interface AudienceSummary {
  storage: 'd1' | 'memory'
  generatedAt: string
  retentionDays: number
  total: number
  today: number
  bySource: Record<HitSource, number>
  byPage: { path: string; views: number }[]
  byDay: { day: string; views: number }[]
  recent: { path: string; source: HitSource; at: string }[]
}
