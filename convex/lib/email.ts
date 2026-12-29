interface SendEmailParams {
  to: string;
  subject: string;
  html: string;
  text: string;
  devFallbackLabel: string;
  devFallbackUrl: string;
}

export async function sendTransactionalEmail(
  params: SendEmailParams,
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from =
    process.env.EMAIL_FROM || "Career Finder <onboarding@resend.dev>";

  if (!apiKey) {
    console.info(
      `[Career Finder Dev Email] ${params.devFallbackLabel}\nTo: ${params.to}\nSubject: ${params.subject}\nLink: ${params.devFallbackUrl}`,
    );
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [params.to],
      subject: params.subject,
      html: params.html,
      text: params.text,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    console.error(
      `[Career Finder Email Error] Resend returned ${response.status}: ${body}`,
    );
    throw new Error(`Failed to send email (${response.status})`);
  }
}
