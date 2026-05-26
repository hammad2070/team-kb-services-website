const requiredFields = ["name", "phone", "email", "service"];

function base64Url(input) {
  return Buffer.from(input)
    .toString("base64")
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

async function getGoogleAccessToken() {
  const { createSign } = await import("node:crypto");
  const now = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claim = base64Url(
    JSON.stringify({
      iss: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      scope: "https://www.googleapis.com/auth/spreadsheets",
      aud: "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now,
    })
  );
  const unsignedToken = `${header}.${claim}`;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, "\n");
  const signature = createSign("RSA-SHA256").update(unsignedToken).sign(privateKey, "base64");
  const jwt = `${unsignedToken}.${signature.replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "")}`;

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error_description || data.error || "Google auth failed");
  }

  return data.access_token;
}

async function appendToGoogleSheet(data) {
  const requiredEnv = [
    "GOOGLE_SERVICE_ACCOUNT_EMAIL",
    "GOOGLE_PRIVATE_KEY",
    "GOOGLE_SHEET_ID",
    "GOOGLE_SHEET_NAME",
  ];
  const isConfigured = requiredEnv.every((key) => process.env[key]);

  if (!isConfigured) {
    return { skipped: true };
  }

  const accessToken = await getGoogleAccessToken();
  const range = encodeURIComponent(`${process.env.GOOGLE_SHEET_NAME}!A:H`);
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${process.env.GOOGLE_SHEET_ID}/values/${range}:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`;
  const values = [
    [
      new Date().toISOString(),
      data.name,
      data.phone,
      data.email,
      data.address || "",
      data.service,
      data.message || "",
      "Website",
    ],
  ];

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ values }),
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(details);
  }

  return { skipped: false };
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function fieldList(data) {
  return `
    <p><strong>Name:</strong> ${escapeHtml(data.name)}</p>
    <p><strong>Phone:</strong> ${escapeHtml(data.phone)}</p>
    <p><strong>Email:</strong> ${escapeHtml(data.email)}</p>
    <p><strong>Address:</strong> ${escapeHtml(data.address || "Not provided")}</p>
    <p><strong>Service:</strong> ${escapeHtml(data.service)}</p>
    <p><strong>Message:</strong><br>${escapeHtml(data.message || "No message").replaceAll("\n", "<br>")}</p>
  `;
}

async function sendEmail({ to, subject, html, replyTo }) {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.FROM_EMAIL || "Team KB Services <onboarding@resend.dev>",
      to,
      subject,
      html,
      reply_to: replyTo,
    }),
  });

  if (!response.ok) {
    const details = await response.text();
    throw new Error(details);
  }
}

async function runOptionalTask(task, label) {
  try {
    await task();
    return { label, ok: true };
  } catch (error) {
    console.error(`${label} failed`, error);
    return { label, ok: false };
  }
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (!process.env.RESEND_API_KEY || !process.env.OWNER_EMAIL) {
    return res.status(500).json({ error: "Email service is not configured" });
  }

  const data = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
  const missing = requiredFields.filter((field) => !data?.[field]);

  if (missing.length) {
    return res.status(400).json({ error: `Missing fields: ${missing.join(", ")}` });
  }

  const ownerHtml = `
    <h1>New quote request</h1>
    ${fieldList(data)}
  `;

  const customerHtml = `
    <h1>Thanks for contacting Team KB Services</h1>
    <p>Hi ${escapeHtml(data.name)},</p>
    <p>
      Thanks for contacting us regarding ${escapeHtml(data.service)}.
      We received your request and will get back to you as soon as possible.
    </p>
    <p>Here is a copy of your request:</p>
    ${fieldList(data)}
    <p>Team KB Services<br>1 (855) 995-4035</p>
  `;

  try {
    await sendEmail({
      to: process.env.OWNER_EMAIL,
      subject: `New quote request - ${data.service}`,
      html: ownerHtml,
      replyTo: data.email,
    });

    const [sheetResult, acknowledgmentResult] = await Promise.all([
      runOptionalTask(() => appendToGoogleSheet(data), "google_sheets"),
      runOptionalTask(
        () =>
          sendEmail({
            to: data.email,
            subject: `Thanks for contacting Team KB Services regarding ${data.service}`,
            html: customerHtml,
            replyTo: process.env.OWNER_EMAIL,
          }),
        "customer_acknowledgment"
      ),
    ]);

    return res.status(200).json({
      ok: true,
      savedToGoogleSheets: sheetResult.ok,
      customerAcknowledgmentSent: acknowledgmentResult.ok,
    });
  } catch (error) {
    console.error("Owner notification failed", error);
    return res.status(502).json({ error: "Owner email delivery failed" });
  }
}
