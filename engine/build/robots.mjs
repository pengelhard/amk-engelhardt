export function robotsText(indexieren) {
  if (indexieren) return "User-agent: *\nDisallow: /admin/\n";
  return "User-agent: *\nDisallow: /\n";
}

export function sitemapXml(basis, pfade) {
  const origin = String(basis || "").replace(/\/$/, "");
  const urls = pfade.map((pfad) => `  <url><loc>${origin}/${pfad}</loc></url>`).join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}
