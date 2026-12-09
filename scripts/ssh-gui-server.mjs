import ssh2 from 'ssh2'
import { generateKeyPairSync, randomBytes } from 'node:crypto'
import { writeFileSync, mkdirSync } from 'node:fs'
const { Server } = ssh2
const dir = '/Users/wilson/Documents/Code/.deck-acceptance/ssh-gui'
mkdirSync(dir, { recursive: true })
const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs1', format: 'pem' } })
writeFileSync(dir + '/client_key', privateKey)
const hostKey = generateKeyPairSync('rsa', { modulusLength: 2048, privateKeyEncoding: { type: 'pkcs1', format: 'pem' } }).privateKey
const server = new Server({ hostKeys: [hostKey] }, client => {
  client.on('authentication', ctx => {
    if (ctx.method === 'publickey') return ctx.accept()
    if (ctx.method === 'none') return ctx.reject(['publickey'])
    ctx.accept()
  })
  client.on('ready', () => {
    client.on('session', accept => {
      const session = accept()
      session.on('exec', (accept2, reject, info) => {
        const stream = accept2()
        stream.end('gui-ssh-echo:' + info.command)
      })
    })
  })
})
server.listen(2222, '127.0.0.1', () => console.log('ssh-gui-server ready 2222'))
