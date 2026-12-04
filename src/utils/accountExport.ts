// Export des données d'un compte par l'admin (onglet Comptes de l'administration)

// Nom du fichier téléchargé : pedimed-export-<compte>-AAAA-MM-JJ.json. Le nom du compte est réduit à
// des minuscules sans accents, chiffres et tirets ; s'il n'en reste rien, on prend « compte-<id> ».
export function exportFileName(accountName: string, accountId: number, day: string): string {
  const slug = accountName
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `pedimed-export-${slug || `compte-${accountId}`}-${day}.json`
}

// Fait télécharger `data` au navigateur sous forme de fichier JSON indenté (lisible dans un éditeur)
export function downloadJson(fileName: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
