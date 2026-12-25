const required = [
  "DIGIPAY_BASE_URL",
  "DIGIPAY_CLIENT_ID",
  "DIGIPAY_CLIENT_SECRET",
  "DIGIPAY_USERNAME",
  "DIGIPAY_PASSWORD",
];

for (const key of required) {
  if (!process.env[key]) {
    console.error(`Missing environment variable: ${key}`);
    process.exit(1);
  }
}

const credentials = Buffer.from(
  `${process.env.DIGIPAY_CLIENT_ID}:${process.env.DIGIPAY_CLIENT_SECRET}`,
).toString("base64");

const form = new FormData();

form.append("username", process.env.DIGIPAY_USERNAME);
form.append("password", process.env.DIGIPAY_PASSWORD);
form.append("grant_type", "password");

try {
  const response = await fetch(
    `${process.env.DIGIPAY_BASE_URL.replace(/\/+$/, "")}/oauth/token`,
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${credentials}`,
      },
      body: form,
    },
  );

  const data = await response.json();

  if (!response.ok || !data.access_token) {
    console.error("Authentication failed:", response.status);
    console.error(data);
    process.exit(1);
  }

  console.log("Digipay connection successful!");
  console.log("Token type:", data.token_type);
  console.log("Expires in:", data.expires_in, "seconds");
} catch (error) {
  console.error("Connection error:", error);
  process.exit(1);
}