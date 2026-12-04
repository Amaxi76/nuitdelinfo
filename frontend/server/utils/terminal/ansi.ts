export const COLS = 80
export const INNER = COLS - 4 // 76 visible columns inside "│ " and " │"

const ESC = '\u001b['

export const ANSI = {
  reset: `${ESC}0m`,
  bold: `${ESC}1m`,
  dim: `${ESC}2m`,
  gold: `${ESC}38;5;220m`,
  amber: `${ESC}38;5;214m`,
  cream: `${ESC}38;5;230m`,
  slate: `${ESC}38;5;245m`,
  cyan: `${ESC}38;5;51m`,
  blue: `${ESC}38;5;75m`,
  green: `${ESC}38;5;84m`,
  red: `${ESC}38;5;203m`,
  magenta: `${ESC}38;5;213m`,
  white: `${ESC}97m`,
  clear: `${ESC}2J${ESC}H`,
} as const

export function paint(text: string, ...codes: string[]): string {
  if (codes.length === 0 || text.length === 0) return text
  return `${codes.join('')}${text}${ANSI.reset}`
}

export function stripAnsi(text: string): string {
  // eslint-disable-next-line no-control-regex -- matching ANSI escapes is the point
  return text.replace(/\u001b\[[0-9;?]*[ -/]*[@-~]/g, '')
}

export function visibleWidth(text: string): number {
  return Array.from(stripAnsi(text)).length
}

export function truncate(text: string, maxWidth: number): string {
  const chars = Array.from(text)
  if (chars.length <= maxWidth) return text
  if (maxWidth <= 1) return chars.slice(0, maxWidth).join('')
  return `${chars.slice(0, maxWidth - 1).join('')}…`
}

export function padRight(text: string, width: number): string {
  const len = visibleWidth(text)
  if (len >= width) return text
  return `${text}${' '.repeat(width - len)}`
}

export function centerText(text: string, width: number): string {
  const len = visibleWidth(text)
  if (len >= width) return text
  const left = Math.floor((width - len) / 2)
  const right = width - len - left
  return `${' '.repeat(left)}${text}${' '.repeat(right)}`
}

export function wrapText(text: string, maxWidth: number): string[] {
  const paragraphs = text.split('\n')
  const result: string[] = []
  for (const para of paragraphs) {
    const words = para.trim().split(/\s+/).filter(Boolean)
    if (words.length === 0) {
      result.push('')
      continue
    }
    let current = ''
    for (const word of words) {
      if (current.length === 0) {
        current = truncate(word, maxWidth)
      } else if (visibleWidth(current) + 1 + visibleWidth(word) <= maxWidth) {
        current = `${current} ${word}`
      } else {
        result.push(current)
        current = truncate(word, maxWidth)
      }
    }
    if (current.length > 0) result.push(current)
  }
  return result
}

function tokenizeShellCommand(cmd: string): string[] {
  const tokens: string[] = []
  const re = /"[^"]*"|'[^']*'|\S+/g
  let match: RegExpExecArray | null
  while ((match = re.exec(cmd)) !== null) {
    tokens.push(match[0])
  }
  return tokens
}

export function formatShellCommand(cmd: string, maxWidth: number, indent = '  '): string[] {
  const clean = cmd.trim()
  if (!clean) return []
  if (visibleWidth(indent) + visibleWidth(clean) <= maxWidth) {
    return [`${indent}${clean}`]
  }
  if (indent.length > 0 && visibleWidth(clean) <= maxWidth) {
    return [clean]
  }

  const tokens = tokenizeShellCommand(clean)
  const lines: string[] = []
  let current = ''
  let isFirstLine = true

  const pickPrefix = (tokenWidth: number, reserve: number): string => {
    const candidates = isFirstLine ? [indent, ''] : [`${indent}  `, indent, '']
    for (const prefix of candidates) {
      if (visibleWidth(prefix) + tokenWidth + reserve <= maxWidth) {
        return prefix
      }
    }
    return ''
  }

  const pushOversizedToken = (token: string, reserve: number) => {
    const chars = Array.from(token)
    const chunkWidth = Math.max(1, maxWidth)
    for (let offset = 0; offset < chars.length; offset += chunkWidth) {
      const slice = chars.slice(offset, offset + chunkWidth).join('')
      const isLastChunk = offset + chunkWidth >= chars.length
      if (!isLastChunk || visibleWidth(slice) + reserve > maxWidth) {
        lines.push(slice)
        isFirstLine = false
      } else {
        current = slice
      }
    }
  }

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]!
    const hasMore = i < tokens.length - 1
    const reserve = hasMore ? 2 : 0
    const tokenLen = visibleWidth(token)

    if (current.length === 0) {
      const prefix = pickPrefix(tokenLen, reserve)
      if (visibleWidth(prefix) + tokenLen + reserve <= maxWidth) {
        current = `${prefix}${token}`
      } else {
        pushOversizedToken(token, reserve)
      }
      continue
    }

    if (visibleWidth(current) + 1 + tokenLen + reserve <= maxWidth) {
      current = `${current} ${token}`
    } else {
      lines.push(visibleWidth(current) + 2 <= maxWidth ? `${current} \\` : current)
      isFirstLine = false
      current = ''
      const nextPrefix = pickPrefix(tokenLen, reserve)
      if (visibleWidth(nextPrefix) + tokenLen + reserve <= maxWidth) {
        current = `${nextPrefix}${token}`
      } else {
        pushOversizedToken(token, reserve)
      }
    }
  }

  if (current.length > 0) {
    lines.push(current)
  }

  return lines
}

export function boxTop(title = '', borderColor: string = ANSI.gold): string {
  const cleanTitle = title ? ` ${truncate(title, COLS - 8)} ` : ''
  const rem = COLS - 2 - visibleWidth(cleanTitle)
  const left = Math.min(2, rem)
  const right = Math.max(0, rem - left)
  const titlePart = cleanTitle ? paint(cleanTitle, ANSI.bold, borderColor) : ''
  return `${paint(`╔${'═'.repeat(left)}`, borderColor)}${titlePart}${paint(`${'═'.repeat(right)}╗`, borderColor)}`
}

export function boxDivider(label = '', borderColor: string = ANSI.gold): string {
  const cleanLabel = label ? ` ${truncate(label, COLS - 8)} ` : ''
  const rem = COLS - 2 - visibleWidth(cleanLabel)
  const left = Math.min(2, rem)
  const right = Math.max(0, rem - left)
  const labelPart = cleanLabel ? paint(cleanLabel, ANSI.bold, borderColor) : ''
  return `${paint(`╠${'─'.repeat(left)}`, borderColor)}${labelPart}${paint(`${'─'.repeat(right)}╣`, borderColor)}`
}

export function boxBottom(borderColor: string = ANSI.gold): string {
  return paint(`╚${'═'.repeat(COLS - 2)}╝`, borderColor)
}

export function boxLine(content: string, borderColor: string = ANSI.gold): string {
  const trimmed = visibleWidth(content) > INNER ? truncate(stripAnsi(content), INNER) : content
  const padded = padRight(trimmed, INNER)
  return `${paint('║', borderColor)} ${padded} ${paint('║', borderColor)}`
}

export function boxEmpty(borderColor: string = ANSI.gold): string {
  return boxLine('', borderColor)
}

export function boxParagraph(text: string, borderColor: string = ANSI.gold, textColor: string = ANSI.cream): string[] {
  return wrapText(text, INNER).map((line) => boxLine(paint(line, textColor), borderColor))
}

export function progressBar(value: number, max: number, width: number, fillColor: string = ANSI.gold): string {
  const safeMax = Math.max(max, 1)
  const filled = Math.min(width, Math.max(0, Math.round((value / safeMax) * width)))
  const empty = width - filled
  return `${paint('█'.repeat(filled), fillColor)}${paint('░'.repeat(empty), ANSI.slate)}`
}

const CLI_UA_PATTERN = /\b(curl|wget|httpie|libcurl|fetch|lwp-request|python-requests|aria2|xh|lynx|w3m|powershell)\b/i

export function detectTerminalClient(userAgent: string | undefined, accept: string | undefined): boolean {
  const ua = (userAgent ?? '').trim()
  const acc = (accept ?? '').toLowerCase()
  if (CLI_UA_PATTERN.test(ua)) return true
  // Browsers explicitly request text/html; non-HTML clients without a browser UA get terminal output
  if (acc.includes('text/html') || acc.includes('application/xhtml')) return false
  if (acc.includes('text/plain')) return true
  return ua.length === 0
}

export function resolveBaseUrl(headers: Record<string, string | string[] | undefined>): string {
  const rawProto = headers['x-forwarded-proto']
  const protoStr = Array.isArray(rawProto) ? rawProto[0] : rawProto
  const rawHost = headers['x-forwarded-host'] ?? headers.host
  const hostStr = (Array.isArray(rawHost) ? rawHost[0] : rawHost)?.trim()
  if (!hostStr) return 'https://musee-agora.example'
  const isLocal = hostStr.startsWith('localhost') || hostStr.startsWith('127.0.0.1')
  const proto = protoStr?.split(',')[0]?.trim() || (isLocal ? 'http' : 'https')
  return `${proto}://${hostStr}`
}

export function parseRequestPayload(rawBody: string, contentType = ''): Record<string, string> {
  const trimmed = rawBody.trim()
  if (!trimmed) return {}
  if (contentType.includes('application/json') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>
      const out: Record<string, string> = {}
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
          out[k] = String(v)
        }
      }
      return out
    } catch {
      return {}
    }
  }
  const params = new URLSearchParams(trimmed)
  const out: Record<string, string> = {}
  for (const [k, v] of params.entries()) {
    out[k] = v
  }
  return out
}
