import { formatHex, parse } from 'culori'

/**
 * Turn the live wireframe <svg> into a standalone file: the page's wireframe
 * CSS is copied inline, CSS variables are replaced by their current values, and
 * oklch() colors become hex so any SVG viewer or design tool can open it.
 */
export function serializeWireframe(svg: SVGSVGElement): string {
  const root = getComputedStyle(document.documentElement)
  const rules: string[] = []
  for (const sheet of Array.from(document.styleSheets)) {
    let cssRules: CSSRuleList
    try {
      cssRules = sheet.cssRules
    } catch {
      continue // cross-origin sheet
    }
    for (const rule of Array.from(cssRules)) {
      // Only the drawing's own rules, not the page chrome around it (.wireframe-scroll, .wf-note, ...).
      if (rule instanceof CSSStyleRule && /^\.wf-(?!note)|^\.wireframe text$/.test(rule.selectorText)) rules.push(rule.cssText)
    }
  }

  const css = rules
    .join('\n')
    .replace(/var\((--[\w-]+)\)/g, (_, name: string) => root.getPropertyValue(name).trim() || 'currentColor')
    .replace(/oklch\([^)]*\)/g, (color) => formatHex(parse(color)) ?? color)

  const clone = svg.cloneNode(true) as SVGSVGElement
  const [, , width, height] = (clone.getAttribute('viewBox') ?? '0 0 0 0').split(' ').map(Number)
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  clone.setAttribute('width', String(width))
  clone.setAttribute('height', String(height))
  clone.removeAttribute('style')
  const style = document.createElementNS('http://www.w3.org/2000/svg', 'style')
  style.textContent = css
  clone.prepend(style)

  return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(clone)}\n`
}
