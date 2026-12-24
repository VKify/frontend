
// Preserve manual menu paths and actual operational notes, without repeatedly
// telling the reader how to open the extension's global search.
// The original access metadata stays in the source/gate.
const shortcut = /Ctrl\s*\/\s*Cmd\s*\+\s*K/i
export function manualDocsAccess(access = '') {
  if (!shortcut.test(access)) return access
  // A manual path or independent instruction occurs before the search hint.
  if (!/^Ctrl/i.test(access)) {
    const prefix = access.split(/,\s*(?:либо|or)\s+Ctrl|;\s*(?:отдельные инструменты находятся через|individual tools are also available through)\s+Ctrl/i)[0]
    return shortcut.test(prefix) ? '' : prefix.replace(/[;,]$/, '') + (/\.$/.test(prefix) ? '' : '.')
  }
  // In mixed entries, keep the separate note or conventional navigation
  // alternative (rather than another suggested search phrase).
  const independent = access.split(/\.\s+/, 2)[1]
  if (independent && !shortcut.test(independent)) return independent
  const alternate = access.match(/(?:,?\s+or\s+|\s+или\s+)(.+)$/i)?.[1]
  if (alternate && (/→/.test(alternate) || /^(?:вкладка|хаб|the .+ hub|open the .+ tab)/i.test(alternate))) return alternate
  const path = access.replace(/^Ctrl\s*\/\s*Cmd\s*\+\s*K\s*→\s*/i, '')
  if (path !== access && path.includes('→')) return path
  return ''
}
