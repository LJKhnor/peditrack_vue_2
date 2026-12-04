import { describe, it, expect, vi, afterEach } from 'vitest'
import { downloadJson, exportFileName } from '../accountExport'

describe('exportFileName', () => {
  it('names the file after the account and the day', () => {
    expect(exportFileName('demo1', 3, '2026-12-04')).toBe('pedimed-export-demo1-2026-12-04.json')
  })

  it('removes accents, case, spaces and special characters from the account name', () => {
    expect(exportFileName('  Cabinet Éloïse & Co. ', 3, '2026-12-04')).toBe(
      'pedimed-export-cabinet-eloise-co-2026-12-04.json'
    )
  })

  it('falls back on the account id when nothing is left of the name', () => {
    expect(exportFileName('***', 7, '2026-12-04')).toBe('pedimed-export-compte-7-2026-12-04.json')
  })
})

describe('downloadJson', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('downloads the data as an indented JSON file and releases the object URL', async () => {
    // jsdom n'implémente pas createObjectURL
    const createObjectURL = vi.fn(() => 'blob:export')
    const revokeObjectURL = vi.fn()
    Object.assign(URL, { createObjectURL, revokeObjectURL })
    let link: HTMLAnchorElement | undefined
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      link = this
    })

    downloadJson('export.json', { patients: [{ name: 'Dupont' }] })

    if (!link) throw new Error('le lien n’a pas été cliqué')
    expect(link.download).toBe('export.json')
    expect(link.getAttribute('href')).toBe('blob:export')
    expect(link.isConnected).toBe(false)
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:export')

    const blob = (createObjectURL.mock.calls[0] as unknown as [Blob])[0]
    expect(blob.type).toBe('application/json')
    // le Blob de jsdom n'a pas text()
    const text = await new Promise<string>((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.readAsText(blob)
    })
    expect(text).toBe(JSON.stringify({ patients: [{ name: 'Dupont' }] }, null, 2))
  })
})
