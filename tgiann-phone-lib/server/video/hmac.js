// coturn "use-auth-secret" credentials: base64(HMAC-SHA1(secret, username))
const crypto = require("crypto");

exports("HmacSha1", (secret, message) => {
  try {
    return crypto.createHmac("sha1", String(secret)).update(String(message)).digest("base64");
  } catch (err) {
    return null;
  }
});

// LiveKit access token: a HS256 JWT signed with the API secret (never leaves the server)
const b64url = (input) => Buffer.from(input).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

exports("LiveKitToken", (apiKey, apiSecret, identity, room, canPublish, ttl) => {
  try {
    const now = Math.floor(Date.now() / 1000);
    const header = b64url(JSON.stringify({ alg: "HS256", typ: "JWT" }));
    const payload = b64url(
      JSON.stringify({
        iss: String(apiKey),
        sub: String(identity),
        name: String(identity),
        nbf: now - 10,
        exp: now + Number(ttl || 3600),
        video: { room: String(room), roomJoin: true, canPublish: canPublish === true, canSubscribe: true, canPublishData: false },
      }),
    );
    const signature = crypto.createHmac("sha256", String(apiSecret)).update(`${header}.${payload}`).digest("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
    return `${header}.${payload}.${signature}`;
  } catch (err) {
    return null;
  }
});
