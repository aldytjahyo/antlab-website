// Cloudflare Worker: melayani website statis (folder dist) dan
// dua endpoint login admin Decap CMS (/api/auth, /api/callback).
import { onRequestGet as authGet } from "../functions/api/auth.js";
import { onRequestGet as callbackGet } from "../functions/api/callback.js";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/auth") return authGet({ env, request });
    if (url.pathname === "/api/callback") return callbackGet({ env, request });
    return env.ASSETS.fetch(request);
  },
};
