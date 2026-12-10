import type { Context } from "https://edge.netlify.com";

export default async (_request: Request, context: Context) => {
  const country = (context.geo?.country?.code || "").toUpperCase();
  const countryName = context.geo?.country?.name || "";
  const city = context.geo?.city || "";

  return new Response(
    JSON.stringify({
      country: country || null,
      countryName,
      city,
      source: "netlify-edge",
    }),
    {
      status: 200,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "no-store, no-cache, must-revalidate",
        "vary": "x-nf-geo",
      },
    }
  );
};

export const config = { path: "/api/geo" };
