/**
 * A pasted Google Maps share link can't usually be dropped into an <iframe
 * src> as-is — Google blocks framing of regular maps.google.com/maps/place
 * pages. Only its dedicated /maps/embed endpoint (or a `q=`/`@lat,lng` query
 * we can rebuild into one) actually embeds. Short links (maps.app.goo.gl,
 * goo.gl/maps) don't expose coordinates in the URL text at all, so those
 * fall back to a plain "open in Google Maps" link instead of a live preview.
 */
export function toEmbeddableMapUrl(mapUrl: string): string | null {
  let url: URL;
  try {
    url = new URL(mapUrl);
  } catch {
    return null;
  }

  // Already a purpose-built embed URL (Google's "Share > Embed a map").
  if (url.pathname.includes("/maps/embed")) return mapUrl;

  const q = url.searchParams.get("q");
  if (q) return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=15&output=embed`;

  // "@lat,lng,zoom" segment, e.g. .../maps/place/Name/@25.1972,55.2732,17z
  const atMatch = mapUrl.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
  if (atMatch) {
    return `https://maps.google.com/maps?q=${atMatch[1]},${atMatch[2]}&z=15&output=embed`;
  }

  return null;
}
