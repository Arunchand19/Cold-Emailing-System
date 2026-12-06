import assert from 'node:assert/strict'
import test from 'node:test'
import { buildGmailComposeUrl } from './gmailCompose.js'

test('builds a Gmail compose URL with the recipient, subject, and body', () => {
  const composeUrl = new URL(buildGmailComposeUrl({
    recipient: 'candidate@example.invalid',
    subject: 'Hello & welcome',
    body: 'Hi there,\nLet us connect.',
  }))

  assert.equal(composeUrl.origin, 'https://mail.google.com')
  assert.equal(composeUrl.searchParams.get('view'), 'cm')
  assert.equal(composeUrl.searchParams.get('fs'), '1')
  assert.equal(composeUrl.searchParams.get('to'), 'candidate@example.invalid')
  assert.equal(composeUrl.searchParams.get('su'), 'Hello & welcome')
  assert.equal(composeUrl.searchParams.get('body'), 'Hi there,\nLet us connect.')
})
