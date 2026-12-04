export type DecathlonUiMode = 'everyday' | 'technical'

export interface DecathlonProductBenefit {
  label: string
  value: string
}

export interface DecathlonFunctionality {
  title: string
  value: string
}

export interface DecathlonSpec {
  label: string
  value: string
}

export interface DecathlonCompositionItem {
  material: string
  percent: number
}

export interface DecathlonClimateBreakdown {
  total: number
  production?: number
  transport?: number
  use?: number
  endOfLife?: number
}

export interface DecathlonSku {
  size: string
  price: number
  previousPrice?: number
  discountRate?: number
  inStock: boolean
  storeCount: number
  weightKg?: number
}

export interface DecathlonVariantSummary {
  id: string
  modelId: string
  name: string
  colorLabel?: string
  colorHex?: string
  price: number
  inStock: boolean
  image?: string
}

export interface DecathlonProduct {
  id: string
  modelId: string
  supermodelId: string
  sourceFile: string
  uiMode: DecathlonUiMode
  name: string
  supermodelName: string
  brand: string
  brandLogoUrl?: string
  category: string
  subCategory?: string
  natureLabel?: string
  sports: string[]
  price: number
  previousPrice?: number
  discountRate?: number
  currency: string
  rating?: number
  reviewCount?: number
  colorLabel?: string
  colorHex?: string
  image?: string
  images: string[]
  catchline?: string
  description: string
  benefits: DecathlonProductBenefit[]
  functionalities: DecathlonFunctionality[]
  specs: DecathlonSpec[]
  composition?: string
  compositionItems: DecathlonCompositionItem[]
  careInstructions: string[]
  maintenanceAdv?: string
  storageAdv?: string
  usageRestriction?: string
  labTests?: string
  communicationWeight?: string
  packSize?: number
  sizes: DecathlonSku[]
  totalStoreAvailability: number
  inStock: boolean
  guaranteeYears?: number
  climateImpactKgCO2e?: number
  climateBreakdown?: DecathlonClimateBreakdown
  noticeUrl?: string
  sparePartsUrl?: string
  url?: string
  siblingVariants: DecathlonVariantSummary[]
}

export interface DecathlonCatalogResponse {
  products: DecathlonProduct[]
  categories: string[]
  sports: string[]
  brands: string[]
}

// One line of the cart, as the product views emit it.
export interface CartAddPayload {
  id: string
  name: string
  brand: string
  price: number
  quantity: number
  meta: string
  image?: string
}
