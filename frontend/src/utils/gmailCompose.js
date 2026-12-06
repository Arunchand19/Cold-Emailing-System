export function buildGmailComposeUrl({ recipient, subject, body }) {
  const params = new URLSearchParams({
    view: 'cm',
    fs: '1',
    to: recipient,
    su: subject,
    body,
  })
  return `https://mail.google.com/mail/?${params.toString()}`
}
