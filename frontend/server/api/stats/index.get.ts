import { defineEventHandler, setResponseHeader } from 'h3'
import { getAudienceSummary, getStatsDb } from '../../utils/audience'

// Accès public en lecture seule aux statistiques agrégées (utilisé par la page /stats).
export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  return getAudienceSummary(getStatsDb(event.context))
})
