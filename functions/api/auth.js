// Cloudflare Pages Function: memulai login GitHub untuk Decap CMS.
// Decap membuka /api/auth di popup; kita arahkan ke halaman otorisasi GitHub.
// GITHUB_CLIENT_ID diisi di Cloudflare Pages > Settings > Environment variables.
export async function onRequestGet(context) {
  const { env, request } = context;
  if (!env.GITHUB_CLIENT_ID) {
    return new Response("GITHUB_CLIENT_ID belum diatur di Cloudflare Pages.", { status: 500 });
  }
  const url = new URL(request.url);
  const redirectUri = `${url.origin}/api/callback`;
  const state = crypto.randomUUID();
  const authUrl =
    "https://github.com/login/oauth/authorize" +
    `?client_id=${encodeURIComponent(env.GITHUB_CLIENT_ID)}` +
    `&redirect_uri=${encodeURIComponent(redirectUri)}` +
    `&scope=${encodeURIComponent("repo,user")}` +
    `&state=${encodeURIComponent(state)}`;
  return new Response(null, {
    status: 302,
    headers: {
      Location: authUrl,
      "Set-Cookie": `decap_oauth_state=${state}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
    },
  });
}
