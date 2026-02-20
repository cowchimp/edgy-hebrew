import { initSync, Renderer, type AnyNode } from "@takumi-rs/wasm";
import module from "@takumi-rs/wasm/takumi_wasm_bg.wasm";
import font from "../fonts/secular-one-v14-hebrew_latin-regular.woff2";

initSync({ module });

const renderer = new Renderer();
renderer.loadFont(new Uint8Array(font));

// Helper function to hash JSON content using SHA-256
async function sha256(message: string): Promise<string> {
  // encode as UTF-8
  const msgBuffer = new TextEncoder().encode(message);
  // hash the message
  const hashBuffer = await crypto.subtle.digest("SHA-256", msgBuffer);
  // convert bytes to hex string
  return [...new Uint8Array(hashBuffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Helper function to create cache key from origin and hash
function createCacheKey(origin: string, hash: string): Request {
  return new Request(`${origin}/cached-image/${hash}`, { method: "GET" });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Handle GET requests to retrieve cached images
    if (request.method === "GET") {
      // Extract hash from path like /image/{hash}
      const pattern = new URLPattern({ pathname: "/image/:hash" });
      const match = pattern.exec(url);

      if (!match) {
        return new Response("Not found", { status: 404 });
      }

      const hash = match.pathname.groups.hash;

      // Construct cache key
      const cacheKey = createCacheKey(url.origin, hash);

      const cache = caches.default;
      const cachedResponse = await cache.match(cacheKey);

      if (cachedResponse) {
        return cachedResponse;
      }

      return new Response("Image not found in cache", { status: 404 });
    }

    // Handle POST requests to generate and cache images
    if (request.method === "POST") {
      try {
        const body = await request.text();
        const node = JSON.parse(body) as AnyNode;

        // Check if node has type property with value "container"
        if (node.type !== "container") {
          return new Response("Unknown error", { status: 500 });
        }

        // Hash the request body to create a cache key
        const hash = await sha256(body);

        // Render the image
        const imageBuffer = await renderer.render(node, {
          width: 400,
          height: 300,
          format: "png",
        });

        // Create the response with the image
        const imageResponse = new Response(imageBuffer, {
          headers: {
            "Content-Type": "image/png",
            "Cache-Control": "s-maxage=86400", // 24 hours
          },
        });

        // Construct cache key
        const cacheKey = createCacheKey(url.origin, hash);

        // Store in cache
        const cache = caches.default;
        ctx.waitUntil(cache.put(cacheKey, imageResponse.clone()));

        // Return JSON with hash and URL
        const imageUrl = `${url.origin}/image/${hash}`;
        return Response.json({
          hash: hash,
          url: imageUrl,
        });
      } catch (error) {
        // Handle JSON parsing errors
        return new Response("Unknown error", { status: 500 });
      }
    }

    return new Response("Method not allowed", { status: 405 });
  },
} satisfies ExportedHandler<Env>;
