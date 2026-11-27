const WEBCAM_URL = "https://www.eiskanal-augsburg.de/webcam/webcamimage.jpg";
const PAGE_URL = "https://www.eiskanal-augsburg.de/eiskanal-infos/eiskanal-webcam/";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const url = new URL(WEBCAM_URL);
    // The operator changes the URL on every page load because the JPEG can be cached for months.
    url.searchParams.set("ver", String(Date.now()));
    const image = await fetch(url, {
      headers: {
        Referer: PAGE_URL,
        "User-Agent": "Mozilla/5.0 Eiskanal-Dashboard/1.0",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const contentType = image.headers.get("content-type");
    if (!image.ok || !image.body || !contentType?.startsWith("image/")) {
      throw new Error("Webcam-Bild nicht erreichbar");
    }
    const headers = new Headers({
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=0, s-maxage=60, must-revalidate",
    });
    const lastModified = image.headers.get("last-modified");
    if (lastModified) headers.set("Last-Modified", lastModified);
    return new Response(image.body, { headers });
  } catch {
    return Response.json({ error: "Webcam aktuell nicht verfügbar" }, {
      status: 502,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
