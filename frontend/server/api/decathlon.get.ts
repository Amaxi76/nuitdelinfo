import { readdir, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { proxiedImageUrl } from '../utils/imageProxy'
import type {
  DecathlonCatalogResponse,
  DecathlonClimateBreakdown,
  DecathlonCompositionItem,
  DecathlonFunctionality,
  DecathlonProduct,
  DecathlonSku,
  DecathlonSpec,
  DecathlonUiMode,
  DecathlonVariantSummary,
} from '../../shared/types/decathlon'

interface RawDecathlonFile {
  supermodelId?: string
  webLabel?: string
  brandLabel?: string
  brandLogoUrl?: string
  catchline?: string
  description?: string
  designedFor?: string
  natureLabel?: string
  parentProductNatureLabel?: string
  productNatureGroupLevel1?: { label?: string }
  productNatureGroupLevel2?: { label?: string }
  reviews?: { notation?: number; count?: number }
  sportGroups?: Array<{ sportGroupLabel?: string }>
  sports?: Array<{ sportLabel?: string }>
  productBenefits?: Array<{ productBenefitLabel?: string; productBenefitValue?: string }>
  functionalities?: Array<{ functionalityTitle?: string; functionalityValue?: string }>
  structurationValues?: Array<{ structurationTypeLabel?: string; structurationValueLabel?: string }>
  careInstructions?: Array<{ name?: string }>
  maintenanceAdv?: string
  storageAdv?: string
  usageRestriction?: string
  labTests?: string
  communicationWeight?: string
  notice?: string
  guarantee?: number
  climateImpactKgCO2e?: {
    total?: string | number
    production?: string | number
    transport?: string | number
    use?: string | number
    endOfLife?: string | number
  }
  url?: string
  models?: Array<{
    modelId?: string
    webLabel?: string
    url?: string
    sparePartsUrl?: string
    composition?: string
    isModelAvailable?: boolean
    colors?: Array<{ colorLabel?: string; colorHexa?: string }>
    medias?: {
      images?: {
        product?: Array<{ url?: string }>
        context?: Array<{ url?: string }>
      }
    }
    skus?: Array<{
      size?: string
      sizeValueLabel?: string
      price?: number
      previousPrice?: number
      discountRate?: number
      currency?: string
      outOfStock?: boolean
      isSkuAvailable?: boolean
      availableInStores?: string[]
      weight?: { value?: number; unitText?: string }
    }>
  }>
}

function stripHtml(html?: string): string {
  if (!html) return ''
  let out = ''
  let insideTag = false
  for (const ch of html) {
    if (ch === '<') {
      insideTag = true
      out += ' '
    } else if (ch === '>') {
      insideTag = false
    } else if (!insideTag) {
      out += ch
    }
  }
  return out.replace(/\s+/g, ' ').trim()
}

function capitalize(str?: string): string {
  if (!str) return ''
  const s = str.trim()
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : ''
}

function parseComposition(comp?: string): DecathlonCompositionItem[] {
  if (!comp) return []
  const items: DecathlonCompositionItem[] = []
  for (const segment of comp.split(/[,;]/)) {
    const pctIdx = segment.indexOf('%')
    if (pctIdx <= 0) continue
    const rawNum = segment.slice(0, pctIdx).trim().replace(',', '.')
    const pct = Number.parseFloat(rawNum)
    const material = segment.slice(pctIdx + 1).trim()
    if (Number.isFinite(pct) && material) {
      items.push({ material, percent: Math.round(pct) })
    }
  }
  return items.sort((a, b) => b.percent - a.percent)
}

function detectPackSize(text: string): number | undefined {
  const match = text.match(/lot\s+de\s+(\d+)/i)
  if (!match) return undefined
  const n = Number(match[1])
  return Number.isFinite(n) && n > 1 ? n : undefined
}

function toNumber(v?: string | number): number | undefined {
  if (v === undefined || v === null || v === '') return undefined
  const n = Number(v)
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : undefined
}

function parseSupermodel(raw: RawDecathlonFile, sourceFile: string): DecathlonProduct[] {
  const supermodelId = String(raw.supermodelId ?? sourceFile.replace(/\.json$/i, ''))
  const supermodelName = raw.webLabel?.trim() || capitalize(raw.natureLabel) || 'Article Decathlon'
  const brand = raw.brandLabel?.trim() || 'DECATHLON'

  const category =
    capitalize(raw.productNatureGroupLevel1?.label) ||
    capitalize(raw.parentProductNatureLabel?.toLowerCase()) ||
    capitalize(raw.natureLabel) ||
    'Sport'

  const subCategory =
    capitalize(raw.productNatureGroupLevel2?.label) ||
    capitalize(raw.natureLabel) ||
    undefined

  const sportSet = new Set<string>()
  for (const sg of raw.sportGroups ?? []) {
    if (sg.sportGroupLabel) sportSet.add(capitalize(sg.sportGroupLabel))
  }
  for (const sp of raw.sports ?? []) {
    if (sp.sportLabel && sportSet.size < 6) sportSet.add(capitalize(sp.sportLabel))
  }
  const sports = [...sportSet]

  const description =
    stripHtml(raw.description) ||
    raw.designedFor?.trim() ||
    raw.catchline?.trim() ||
    'Équipement sportif conçu par Decathlon.'

  const benefits = (raw.productBenefits ?? [])
    .filter((b) => b.productBenefitLabel && b.productBenefitValue)
    .map((b) => ({
      label: capitalize(b.productBenefitLabel),
      value: b.productBenefitValue!.trim(),
    }))

  const functionalities: DecathlonFunctionality[] = (raw.functionalities ?? [])
    .filter((f) => f.functionalityTitle && f.functionalityValue)
    .map((f) => ({
      title: f.functionalityTitle!.trim(),
      value: f.functionalityValue!.trim(),
    }))

  // Déduplique et filtre les valeurs "non concerné" des caractéristiques techniques
  const specMap = new Map<string, string[]>()
  for (const sv of raw.structurationValues ?? []) {
    const label = sv.structurationTypeLabel?.trim()
    const val = sv.structurationValueLabel?.trim()
    if (!label || !val || /^non concern[ée]$/i.test(val)) continue
    const existing = specMap.get(label) ?? []
    if (!existing.includes(val)) existing.push(val)
    specMap.set(label, existing)
  }
  const specs: DecathlonSpec[] = [...specMap.entries()].map(([label, vals]) => ({
    label: capitalize(label),
    value: vals.map((v) => capitalize(v)).join(' · '),
  }))

  const careInstructions = (raw.careInstructions ?? [])
    .map((c) => c.name?.trim())
    .filter((c): c is string => Boolean(c))

  const climateTotal = toNumber(raw.climateImpactKgCO2e?.total)
  const climateBreakdown: DecathlonClimateBreakdown | undefined = climateTotal
    ? {
        total: Math.round(climateTotal * 100) / 100,
        production: toNumber(raw.climateImpactKgCO2e?.production),
        transport: toNumber(raw.climateImpactKgCO2e?.transport),
        use: toNumber(raw.climateImpactKgCO2e?.use),
        endOfLife: toNumber(raw.climateImpactKgCO2e?.endOfLife),
      }
    : undefined

  const models = raw.models ?? []
  if (!models.length) return []

  // Résumé des variantes sœurs (pour le sélecteur de coloris en direct)
  const siblingVariants: DecathlonVariantSummary[] = models.map((m, idx) => {
    const prices = (m.skus ?? []).map((s) => s.price).filter((p): p is number => typeof p === 'number')
    const minPrice = prices.length ? Math.min(...prices) : 0
    const inStock = (m.skus ?? []).length
      ? (m.skus ?? []).some((s) => (s.outOfStock === undefined ? s.isSkuAvailable !== false : !s.outOfStock))
      : m.isModelAvailable !== false
    const color = m.colors?.[0]
    return {
      id: `${supermodelId}-${m.modelId ?? idx}`,
      modelId: String(m.modelId ?? idx),
      name: (m.webLabel || supermodelName).replace(/\s{2,}/g, ' ').trim(),
      colorLabel: color?.colorLabel ? capitalize(color.colorLabel) : undefined,
      colorHex: color?.colorHexa,
      price: minPrice,
      inStock,
      image: proxiedImageUrl(m.medias?.images?.product?.[0]?.url),
    }
  })

  return models.map((m, idx) => {
    const productImgs = (m.medias?.images?.product ?? []).map((i) => i.url).filter((u): u is string => Boolean(u))
    const contextImgs = (m.medias?.images?.context ?? []).map((i) => i.url).filter((u): u is string => Boolean(u))
    const images = [...productImgs, ...contextImgs].map(proxiedImageUrl).filter((u): u is string => Boolean(u))

    const sizes: DecathlonSku[] = (m.skus ?? [])
      .filter((s) => typeof s.price === 'number')
      .map((s) => ({
        size: s.sizeValueLabel || s.size || 'Unique',
        price: s.price!,
        previousPrice: typeof s.previousPrice === 'number' && s.previousPrice > s.price! ? s.previousPrice : undefined,
        discountRate: typeof s.discountRate === 'number' && s.discountRate > 0 ? s.discountRate : undefined,
        inStock: s.outOfStock === undefined ? s.isSkuAvailable !== false : !s.outOfStock,
        storeCount: Array.isArray(s.availableInStores) ? s.availableInStores.length : 0,
        weightKg: typeof s.weight?.value === 'number' ? s.weight.value : undefined,
      }))

    const prices = sizes.map((s) => s.price)
    const minPrice = prices.length ? Math.min(...prices) : 0
    const bestSku = sizes.find((s) => s.price === minPrice) ?? sizes[0]
    const inStock = sizes.length ? sizes.some((s) => s.inStock) : m.isModelAvailable !== false
    const totalStoreAvailability = sizes.reduce((sum, s) => sum + s.storeCount, 0)
    const color = m.colors?.[0]
    const cleanName = (m.webLabel || supermodelName).replace(/\s{2,}/g, ' ').trim()

    // Détection automatique du profil d'interface à géométrie variable (Niveau 1)
    const isTechnical =
      raw.parentProductNatureLabel?.toUpperCase() === 'MATERIEL' ||
      functionalities.length >= 4 ||
      minPrice >= 150
    const uiMode: DecathlonUiMode = isTechnical ? 'technical' : 'everyday'

    const packSize = detectPackSize(`${cleanName} ${raw.catchline ?? ''}`)

    return {
      id: `${supermodelId}-${m.modelId ?? idx}`,
      modelId: String(m.modelId ?? idx),
      supermodelId,
      sourceFile,
      uiMode,
      name: cleanName,
      supermodelName,
      brand,
      brandLogoUrl: raw.brandLogoUrl,
      category,
      subCategory,
      natureLabel: raw.natureLabel ? capitalize(raw.natureLabel) : undefined,
      sports,
      price: minPrice,
      previousPrice: bestSku?.previousPrice,
      discountRate: bestSku?.discountRate,
      currency: m.skus?.[0]?.currency || 'EUR',
      rating: raw.reviews?.notation ? Math.round(raw.reviews.notation * 10) / 10 : undefined,
      reviewCount: raw.reviews?.count,
      colorLabel: color?.colorLabel ? capitalize(color.colorLabel) : undefined,
      colorHex: color?.colorHexa,
      image: images[0],
      images,
      catchline: raw.catchline?.trim(),
      description,
      benefits,
      functionalities,
      specs,
      composition: m.composition?.trim(),
      compositionItems: parseComposition(m.composition),
      careInstructions,
      maintenanceAdv: raw.maintenanceAdv?.trim(),
      storageAdv: raw.storageAdv?.trim(),
      usageRestriction: raw.usageRestriction?.trim(),
      labTests: raw.labTests?.trim(),
      communicationWeight: raw.communicationWeight?.trim(),
      packSize,
      sizes,
      totalStoreAvailability,
      inStock,
      guaranteeYears: raw.guarantee,
      climateImpactKgCO2e: climateTotal ? Math.round(climateTotal * 10) / 10 : undefined,
      climateBreakdown,
      noticeUrl: raw.notice?.trim(),
      sparePartsUrl: m.sparePartsUrl ? `https://www.decathlon.fr/${m.sparePartsUrl.replace(/^\//, '')}` : undefined,
      url: m.url
        ? `https://www.decathlon.fr/${m.url.replace(/^\//, '')}`
        : raw.url
          ? `https://www.decathlon.fr/${raw.url.replace(/^\//, '')}`
          : undefined,
      siblingVariants,
    }
  })
}

async function resolveDataDir(): Promise<string | null> {
  const candidates = [
    resolve(process.cwd(), 'server/data/decathlon'),
    resolve(process.cwd(), '../server/data/decathlon'),
    resolve(process.cwd(), 'frontend/server/data/decathlon'),
  ]
  for (const dir of candidates) {
    try {
      await readdir(dir)
      return dir
    } catch {
      // try next candidate
    }
  }
  return null
}

function collectProducts(parsed: unknown, sourceFile: string, out: DecathlonProduct[]) {
  if (Array.isArray(parsed)) {
    for (const item of parsed) {
      out.push(...parseSupermodel(item as RawDecathlonFile, sourceFile))
    }
  } else if (parsed && typeof parsed === 'object') {
    out.push(...parseSupermodel(parsed as RawDecathlonFile, sourceFile))
  }
}

export default defineEventHandler(async (): Promise<DecathlonCatalogResponse> => {
  const products: DecathlonProduct[] = []

  // 1. Prefer Nitro server assets (works in dev, preview & production builds regardless of cwd)
  try {
    const storage = useStorage('assets:decathlon')
    const keys = (await storage.getKeys()).filter((k) => k.endsWith('.json')).sort()
    for (const key of keys) {
      try {
        const raw = await storage.getItem(key)
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
        collectProducts(parsed, key, products)
      } catch (err) {
        console.warn(`[decathlon] Failed to parse asset ${key}:`, err)
      }
    }
  } catch {
    // fallback to filesystem below
  }

  // 2. Filesystem fallback if Nitro storage had no entries
  if (!products.length) {
    const dir = await resolveDataDir()
    if (dir) {
      try {
        const files = (await readdir(dir)).filter((f) => f.endsWith('.json')).sort()
        for (const file of files) {
          try {
            const content = await readFile(join(dir, file), 'utf-8')
            collectProducts(JSON.parse(content), file, products)
          } catch (err) {
            console.warn(`[decathlon] Failed to read ${file}:`, err)
          }
        }
      } catch {
        // ignore
      }
    }
  }

  const categories = [...new Set(products.map((p) => p.category))].sort((a, b) => a.localeCompare(b, 'fr'))
  const sports = [...new Set(products.flatMap((p) => p.sports))].sort((a, b) => a.localeCompare(b, 'fr'))
  const brands = [...new Set(products.map((p) => p.brand))].sort((a, b) => a.localeCompare(b, 'fr'))

  return { products, categories, sports, brands }
})
