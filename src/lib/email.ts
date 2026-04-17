import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);
const FROM = process.env.RESEND_FROM || "RastreiaPreco <noreply@rastreiapreco.com>";

export async function sendPriceAlertEmail({
  to,
  userName,
  productName,
  productUrl,
  productImage,
  currentPrice,
  targetPrice,
}: {
  to: string;
  userName: string;
  productName: string;
  productUrl: string;
  productImage?: string | null;
  currentPrice: number;
  targetPrice: number;
}) {
  const formattedCurrent = currentPrice.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
  const formattedTarget = targetPrice.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });

  const html = `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Alerta de Preço - RastreiaPreço</title>
</head>
<body style="margin:0;padding:0;background:#f4f4f5;font-family:'Segoe UI',Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="580" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,.08);">
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#6366f1 0%,#8b5cf6 100%);padding:32px 40px;text-align:center;">
              <h1 style="margin:0;color:#fff;font-size:24px;font-weight:700;letter-spacing:-0.5px;">
                🏷️ RastreiaPreço
              </h1>
              <p style="margin:8px 0 0;color:rgba(255,255,255,.85);font-size:14px;">
                Alerta de queda de preço!
              </p>
            </td>
          </tr>
          <!-- Body -->
          <tr>
            <td style="padding:40px;">
              <p style="margin:0 0 16px;color:#374151;font-size:16px;">
                Olá, <strong>${userName}</strong>!
              </p>
              <p style="margin:0 0 24px;color:#6b7280;font-size:15px;line-height:1.6;">
                Boas notícias! O produto que você está monitorando atingiu o preço alvo que você definiu.
              </p>
              ${productImage ? `<div style="text-align:center;margin-bottom:24px;"><img src="${productImage}" alt="${productName}" style="max-width:200px;max-height:200px;object-fit:contain;border-radius:8px;" /></div>` : ""}
              <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:12px;padding:24px;margin-bottom:24px;">
                <p style="margin:0 0 8px;color:#374151;font-size:15px;font-weight:600;">
                  ${productName}
                </p>
                <table width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;">
                  <tr>
                    <td style="color:#6b7280;font-size:13px;">Preço atual:</td>
                    <td align="right" style="color:#10b981;font-size:22px;font-weight:700;">${formattedCurrent}</td>
                  </tr>
                  <tr>
                    <td style="color:#6b7280;font-size:13px;padding-top:4px;">Seu alerta:</td>
                    <td align="right" style="color:#6b7280;font-size:14px;padding-top:4px;">${formattedTarget}</td>
                  </tr>
                </table>
              </div>
              <div style="text-align:center;">
                <a href="${productUrl}" style="display:inline-block;background:linear-gradient(135deg,#6366f1,#8b5cf6);color:#fff;text-decoration:none;padding:14px 32px;border-radius:8px;font-size:15px;font-weight:600;">
                  Ver produto →
                </a>
              </div>
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background:#f9fafb;border-top:1px solid #e5e7eb;padding:20px 40px;text-align:center;">
              <p style="margin:0;color:#9ca3af;font-size:12px;">
                Você recebeu este e-mail porque configurou um alerta no RastreiaPreço.<br />
                Acesse o <a href="${process.env.AUTH_URL}/dashboard" style="color:#6366f1;">dashboard</a> para gerenciar seus alertas.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return resend.emails.send({
    from: FROM,
    to,
    subject: `⬇️ Preço baixou! ${productName} está por ${formattedCurrent}`,
    html,
  });
}
