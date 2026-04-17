import axios from "axios";
import * as cheerio from "cheerio";

export interface ScrapedProduct {
  name: string;
  price: number;
  image: string | null;
  store: "amazon" | "mercadolivre" | "generico";
  currency: string;
}

const headers = {
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
  "Accept-Language": "pt-BR,pt;q=0.9,en;q=0.8",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
};

// ─── Amazon Brasil ────────────────────────────────────────────────────────────
async function scrapeAmazon(url: string): Promise<ScrapedProduct> {
  const { data } = await axios.get(url, { headers, timeout: 15000 });
  const $ = cheerio.load(data);

  const name =
    $("#productTitle").text().trim() ||
    $("h1.a-size-large").first().text().trim();

  // Preço pode estar em vários seletores conforme A/B test da Amazon
  const priceSelectors = [
    ".a-price .a-offscreen",
    "#priceblock_ourprice",
    "#priceblock_dealprice",
    ".apexPriceToPay .a-offscreen",
    "#price_inside_buybox",
    ".a-price-whole",
  ];

  let rawPrice = "";
  for (const sel of priceSelectors) {
    const val = $(sel).first().text().trim();
    if (val) { rawPrice = val; break; }
  }

  const price = parsePrice(rawPrice, "BRL");

  const image =
    $("#landingImage").attr("src") ||
    $("#imgBlkFront").attr("src") ||
    null;

  return { name, price, image: image ?? null, store: "amazon", currency: "BRL" };
}

// ─── Mercado Livre ────────────────────────────────────────────────────────────
async function scrapeMercadoLivre(url: string): Promise<ScrapedProduct> {
  // Tenta via API pública do ML primeiro
  const match = url.match(/MLB-?(\d+)/i);
  if (match) {
    try {
      const itemId = `MLB${match[1]}`;
      const { data } = await axios.get(
        `https://api.mercadolibre.com/items/${itemId}`,
        { timeout: 10000 }
      );
      return {
        name: data.title,
        price: data.price,
        image: data.thumbnail?.replace("-I.jpg", "-O.jpg") ?? null,
        store: "mercadolivre",
        currency: data.currency_id || "BRL",
      };
    } catch {
      // fallback para scraping
    }
  }

  const { data } = await axios.get(url, { headers, timeout: 15000 });
  const $ = cheerio.load(data);

  const name = $("h1.ui-pdp-title").text().trim();
  const rawPrice =
    $(".andes-money-amount__fraction").first().text().trim();
  const price = parsePrice(rawPrice, "BRL");
  const image =
    $(".ui-pdp-image").first().attr("src") ||
    $('img[data-zoom]').first().attr('src') ||
    null;

  return { name, price, image: image ?? null, store: "mercadolivre", currency: "BRL" };
}

// ─── Genérico ─────────────────────────────────────────────────────────────────
async function scrapeGeneric(url: string): Promise<ScrapedProduct> {
  const { data } = await axios.get(url, { headers, timeout: 15000 });
  const $ = cheerio.load(data);

  // Tenta JSON-LD (schema.org)
  const jsonLd = $('script[type="application/ld+json"]').toArray()
    .map((el) => { try { return JSON.parse($(el).html() || ""); } catch { return null; } })
    .find((d) => d?.["@type"] === "Product");

  if (jsonLd) {
    const offer = jsonLd.offers?.offers?.[0] || jsonLd.offers;
    return {
      name: jsonLd.name,
      price: offer?.price ?? 0,
      image: jsonLd.image?.[0] ?? jsonLd.image ?? null,
      store: "generico",
      currency: offer?.priceCurrency ?? "BRL",
    };
  }

  // Fallback meta tags
  const name = $("meta[property='og:title']").attr("content") || $("title").text();
  return { name, price: 0, image: null, store: "generico", currency: "BRL" };
}

// ─── Utils ────────────────────────────────────────────────────────────────────
function parsePrice(raw: string, _currency: string): number {
  if (!raw) return 0;
  // Remove símbolos e converte "1.299,99" → 1299.99
  const cleaned = raw.replace(/[^\d,\.]/g, "");
  if (cleaned.includes(",") && cleaned.includes(".")) {
    return parseFloat(cleaned.replace(".", "").replace(",", "."));
  }
  if (cleaned.includes(",")) return parseFloat(cleaned.replace(",", "."));
  return parseFloat(cleaned) || 0;
}

export function detectStore(url: string): "amazon" | "mercadolivre" | "generico" {
  if (url.includes("amazon.com.br")) return "amazon";
  if (url.includes("mercadolivre.com") || url.includes("mercadolibre.com")) return "mercadolivre";
  return "generico";
}

export async function scrapeProduct(url: string): Promise<ScrapedProduct> {
  const store = detectStore(url);
  switch (store) {
    case "amazon": return scrapeAmazon(url);
    case "mercadolivre": return scrapeMercadoLivre(url);
    default: return scrapeGeneric(url);
  }
}
