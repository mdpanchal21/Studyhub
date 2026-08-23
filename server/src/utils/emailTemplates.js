// emailTemplates.js
// StudyHub - Professional email templates

const colors = {
  page: '#f4f4f2',
  card: '#ffffff',
  text: '#111827',
  muted: '#5b6472',
  border: '#e5e7eb',
  primary: '#16a34a',
  softGreen: '#f0fdf4',
  softGreenBorder: '#dcfce7',
  link: '#15803d',
}

const baseFont =
  '-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif'

export const verificationEmailTemplate = (name, verifyUrl) => {
  const year = new Date().getFullYear()

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Verify your email - StudyHub</title>
</head>
<body style="margin:0; padding:0; background-color:${colors.page}; font-family:${baseFont}; color:${colors.text};">

  <!-- Full-width email background -->
  <table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation" style="background-color:${colors.page};">
    <tr>
      <td align="center" style="padding:40px 16px;">

        <!-- Main Card -->
        <table width="600" cellpadding="0" cellspacing="0" border="0" role="presentation"
          style="width:100%; max-width:600px; background-color:${colors.card}; border:1px solid ${colors.border}; border-radius:10px; overflow:hidden;">

          <!-- Header -->
          <tr>
            <td align="center" style="padding:32px 32px 20px;">
              <table cellpadding="0" cellspacing="0" border="0" role="presentation">
                <tr>
                  <!-- Logo Icon -->
                  <td valign="middle"
                    style="width:28px; height:28px; background-color:${colors.primary}; border-radius:6px; text-align:center; vertical-align:middle;">
                    <span style="color:#ffffff; font-size:14px; font-weight:700; line-height:28px;">S</span>
                  </td>
                  <!-- Logo Text -->
                  <td valign="middle" style="padding-left:9px; font-size:22px; line-height:28px; font-weight:700; color:${colors.text};">
                    StudyHub
                  </td>
                </tr>
              </table>

              <!-- Small Divider -->
              <div style="width:42px; height:2px; margin:22px auto 0; background-color:${colors.border};"></div>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding:4px 40px 36px;">

              <!-- Heading -->
              <h1 style="margin:0 0 18px; font-size:28px; line-height:1.25; font-weight:700; color:${colors.text}; text-align:center;">
                Verify your email address
              </h1>

              <!-- Greeting -->
              <p style="margin:0 0 18px; font-size:15px; line-height:1.7; color:${colors.text};">
                Hi <strong>${name}</strong>,
              </p>

              <!-- Description -->
              <p style="margin:0 0 24px; font-size:14px; line-height:1.7; color:${colors.muted};">
                Thanks for creating your StudyHub account.
                Please confirm your email address to activate
                your account and start your learning journey.
              </p>

              <!-- Verify Button -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation">
                <tr>
                  <td align="center" style="padding:4px 0 28px;">
                    <a href="${verifyUrl}"
                      style="display:inline-block; background-color:${colors.primary}; color:#ffffff; font-size:14px; line-height:20px; font-weight:600; text-decoration:none; padding:13px 30px; border-radius:7px;">
                      Verify my email
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Security Notice -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation"
                style="background-color:${colors.softGreen}; border:1px solid ${colors.softGreenBorder}; border-radius:7px;">
                <tr>
                  <td style="padding:14px 16px;">
                    <p style="margin:0; font-size:12px; line-height:1.6; color:#365314;">
                      <strong>Security note:</strong> This verification link expires in 24 hours and can only be used once.
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Fallback URL -->
              <div style="margin-top:28px; padding-top:24px; border-top:1px dashed ${colors.border};">
                <p style="margin:0 0 10px; font-size:12px; line-height:1.6; color:${colors.muted};">
                  If the button doesn't work, copy and paste this link into your browser:
                </p>
                <div style="padding:12px; background-color:#f8fafc; border:1px solid ${colors.border}; border-radius:6px; word-break:break-all;">
                  <a href="${verifyUrl}" style="font-size:12px; line-height:1.6; color:${colors.link}; text-decoration:none;">
                    ${verifyUrl}
                  </a>
                </div>
              </div>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding:24px 32px; border-top:1px solid ${colors.border}; background-color:#fafafa;">
              <p style="margin:0 0 8px; font-size:12px; line-height:1.6; color:#6b7280;">
                This email was sent because you created a StudyHub account.
              </p>
              <p style="margin:0; font-size:12px; line-height:1.6; color:#9ca3af;">
                &copy; ${year} StudyHub
                &nbsp;&middot;&nbsp;
                <a href="https://studyhub.com/privacy" style="color:${colors.link}; text-decoration:none;">Privacy Policy</a>
                &nbsp;&middot;&nbsp;
                <a href="https://studyhub.com/terms" style="color:${colors.link}; text-decoration:none;">Terms of Service</a>
                &nbsp;&middot;&nbsp;
                <a href="https://studyhub.com/help" style="color:${colors.link}; text-decoration:none;">Help Center</a>
              </p>
            </td>
          </tr>

        </table>

        <!-- Bottom Branding -->
        <p style="margin:16px 0 0; font-size:11px; line-height:1.5; color:#9ca3af; text-align:center;">
          StudyHub &middot; Learn. Build. Grow.
        </p>

      </td>
    </tr>
  </table>

</body>
</html>`
}

export const welcomeEmailTemplate = (name) => {
  const year = new Date().getFullYear()
  const appUrl = process.env.CLIENT_URL?.split(',')[0].trim() || 'http://localhost:5173'

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Welcome to StudyHub</title>
</head>
<body style="margin:0; padding:0; background-color:${colors.page}; font-family:${baseFont}; color:${colors.text};">

  <table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation" style="background-color:${colors.page};">
    <tr>
      <td align="center" style="padding:40px 16px;">

        <table width="600" cellpadding="0" cellspacing="0" border="0" role="presentation"
          style="width:100%; max-width:600px; background-color:${colors.card}; border:1px solid ${colors.border}; border-radius:10px; overflow:hidden;">

          <!-- Header -->
          <tr>
            <td align="center" style="padding:32px 32px 20px;">
              <table cellpadding="0" cellspacing="0" border="0" role="presentation">
                <tr>
                  <td valign="middle"
                    style="width:28px; height:28px; background-color:${colors.primary}; border-radius:6px; text-align:center; vertical-align:middle;">
                    <span style="color:#ffffff; font-size:14px; font-weight:700; line-height:28px;">S</span>
                  </td>
                  <td valign="middle" style="padding-left:9px; font-size:22px; line-height:28px; font-weight:700; color:${colors.text};">
                    StudyHub
                  </td>
                </tr>
              </table>
              <div style="width:42px; height:2px; margin:22px auto 0; background-color:${colors.border};"></div>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding:4px 40px 36px;">

              <h1 style="margin:0 0 18px; font-size:28px; line-height:1.25; font-weight:700; color:${colors.text}; text-align:center;">
                You're all set, ${name}!
              </h1>

              <p style="margin:0 0 24px; font-size:14px; line-height:1.7; color:${colors.muted}; text-align:center;">
                Your email is verified and your StudyHub account is now active.
                Create a room, invite your friends, and start learning together.
              </p>

              <!-- CTA Button -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation">
                <tr>
                  <td align="center" style="padding:4px 0 8px;">
                    <a href="${appUrl}"
                      style="display:inline-block; background-color:${colors.primary}; color:#ffffff; font-size:14px; line-height:20px; font-weight:600; text-decoration:none; padding:13px 30px; border-radius:7px;">
                      Go to StudyHub
                    </a>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding:24px 32px; border-top:1px solid ${colors.border}; background-color:#fafafa;">
              <p style="margin:0; font-size:12px; line-height:1.6; color:#9ca3af;">
                &copy; ${year} StudyHub &middot; Learn. Build. Grow.
              </p>
            </td>
          </tr>

        </table>

        <p style="margin:16px 0 0; font-size:11px; line-height:1.5; color:#9ca3af; text-align:center;">
          StudyHub &middot; Learn. Build. Grow.
        </p>

      </td>
    </tr>
  </table>

</body>
</html>`
}

export const passwordResetEmailTemplate = (name, resetUrl) => {
  const year = new Date().getFullYear()

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Reset your password - StudyHub</title>
</head>
<body style="margin:0; padding:0; background-color:${colors.page}; font-family:${baseFont}; color:${colors.text};">

  <table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation" style="background-color:${colors.page};">
    <tr>
      <td align="center" style="padding:40px 16px;">

        <table width="600" cellpadding="0" cellspacing="0" border="0" role="presentation"
          style="width:100%; max-width:600px; background-color:${colors.card}; border:1px solid ${colors.border}; border-radius:10px; overflow:hidden;">

          <!-- Header -->
          <tr>
            <td align="center" style="padding:32px 32px 20px;">
              <table cellpadding="0" cellspacing="0" border="0" role="presentation">
                <tr>
                  <td valign="middle"
                    style="width:28px; height:28px; background-color:${colors.primary}; border-radius:6px; text-align:center; vertical-align:middle;">
                    <span style="color:#ffffff; font-size:14px; font-weight:700; line-height:28px;">S</span>
                  </td>
                  <td valign="middle" style="padding-left:9px; font-size:22px; line-height:28px; font-weight:700; color:${colors.text};">
                    StudyHub
                  </td>
                </tr>
              </table>
              <div style="width:42px; height:2px; margin:22px auto 0; background-color:${colors.border};"></div>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding:4px 40px 36px;">

              <h1 style="margin:0 0 18px; font-size:28px; line-height:1.25; font-weight:700; color:${colors.text}; text-align:center;">
                Reset your password
              </h1>

              <p style="margin:0 0 24px; font-size:14px; line-height:1.7; color:${colors.muted};">
                Hi <strong>${name}</strong>,
                <br />
                We received a request to reset the password for your StudyHub account.
                Click the button below to choose a new password.
              </p>

              <!-- Reset Button -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation">
                <tr>
                  <td align="center" style="padding:4px 0 28px;">
                    <a href="${resetUrl}"
                      style="display:inline-block; background-color:${colors.primary}; color:#ffffff; font-size:14px; line-height:20px; font-weight:600; text-decoration:none; padding:13px 30px; border-radius:7px;">
                      Reset my password
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Security Notice -->
              <table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation"
                style="background-color:${colors.softGreen}; border:1px solid ${colors.softGreenBorder}; border-radius:7px;">
                <tr>
                  <td style="padding:14px 16px;">
                    <p style="margin:0; font-size:12px; line-height:1.6; color:#365314;">
                      <strong>Security note:</strong> This link expires in 30 minutes and can only be used once.
                      If you didn't request a password reset, you can safely ignore this email.
                    </p>
                  </td>
                </tr>
              </table>

              <!-- Fallback URL -->
              <div style="margin-top:28px; padding-top:24px; border-top:1px dashed ${colors.border};">
                <p style="margin:0 0 10px; font-size:12px; line-height:1.6; color:${colors.muted};">
                  If the button doesn't work, copy and paste this link into your browser:
                </p>
                <div style="padding:12px; background-color:#f8fafc; border:1px solid ${colors.border}; border-radius:6px; word-break:break-all;">
                  <a href="${resetUrl}" style="font-size:12px; line-height:1.6; color:${colors.link}; text-decoration:none;">
                    ${resetUrl}
                  </a>
                </div>
              </div>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td align="center" style="padding:24px 32px; border-top:1px solid ${colors.border}; background-color:#fafafa;">
              <p style="margin:0; font-size:12px; line-height:1.6; color:#9ca3af;">
                &copy; ${year} StudyHub &middot; Learn. Build. Grow.
              </p>
            </td>
          </tr>

        </table>

        <p style="margin:16px 0 0; font-size:11px; line-height:1.5; color:#9ca3af; text-align:center;">
          StudyHub &middot; Learn. Build. Grow.
        </p>

      </td>
    </tr>
  </table>

</body>
</html>`
}
