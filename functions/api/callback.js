// Cloudflare Pages Function: callback OAuth GitHub untuk Decap CMS.
// GitHub mengembalikan ?code=... ke sini; kita tukar code menjadi access token
// (memakai GITHUB_CLIENT_SECRET yang hanya ada di server), lalu kirim token
// ke jendela Decap lewat postMessage sesuai protokol Decap CMS.
export async function onRequestGet(context) {
  const { env, request } = context;
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  const cookie = request.headers.get("Cookie") || "";
  const savedState = (cookie.match(/decap_oauth_state=([^;]+)/) || [])[1];
  if (!code || !state || !savedState || state !== savedState) {
    return htmlPage("authorization:github:error:" + JSON.stringify({ message: "State tidak cocok, coba login lagi." }), 400);
  }
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    return htmlPage("authorization:github:error:" + JSON.stringify({ message: "Environment variables GitHub belum diatur." }), 500);
  }

  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: `${url.origin}/api/callback`,
    }),
  });
  const data = await tokenRes.json().catch(() => ({}));
  if (!data.access_token) {
    return htmlPage(
      "authorization:github:error:" + JSON.stringify({ message: data.error_description || "Gagal menukar code dengan token." }),
      401
    );
  }

  const payload = JSON.stringify({ token: data.access_token, provider: "github" });
  return htmlPage(`authorization:github:success:${payload}`, 200);
}

function htmlPage(message, status) {
  // Protokol Decap: popup memberi tahu jendela utama "authorizing:github",
  // jendela utama membalas, lalu popup mengirim pesan hasil di atas.
  const body = `<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8"><title>Login AntLab Admin</title></head>
<body>
<p style="font-family:system-ui,sans-serif">Menyelesaikan login… jendela ini akan tertutup sendiri.</p>
<script>
(function () {
  var message = ${JSON.stringify(message)};
  function receive(e) {
    window.opener.postMessage(message, e.origin);
    window.removeEventListener("message", receive, false);
  }
  window.addEventListener("message", receive, false);
  window.opener.postMessage("authorizing:github", "*");
})();
</script>
</body></html>`;
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Set-Cookie": "decap_oauth_state=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0",
      "Cache-Control": "no-store",
    },
  });
}
