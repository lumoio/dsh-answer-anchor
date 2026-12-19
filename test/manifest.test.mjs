import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawnSync } from 'node:child_process'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = relative => readFileSync(path.join(root, relative), 'utf8')
const pkg = JSON.parse(read('package.json'))

test('package metadata is ready for publication', () => {
  assert.equal(pkg.name, 'dsh-answer-anchor')
  assert.equal(pkg.version, '1.0.0')
  assert.equal(pkg.private, undefined)
  assert.equal(pkg.license, 'MIT')
  assert.equal(pkg.repository.url, 'git+https://github.com/lumoio/dsh-answer-anchor.git')
  assert.equal(pkg.homepage, 'https://github.com/lumoio/dsh-answer-anchor#readme')
  assert.equal(pkg.bugs.url, 'https://github.com/lumoio/dsh-answer-anchor/issues')
  assert.match(pkg.engines.dsh, /0\.3\.0-rc\.4/)
  assert.match(read('LICENSE'), /^MIT License\n\nCopyright \(c\) 2026 lumoio/)
})

test('bundle and client manifests point at shipped files', () => {
  assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(pkg.dsh.client.platform, 'web')
  assert.deepEqual(pkg.dsh.client.inject, ['@deepseek-ai/dsh-client-ui-conversation'])
  assert.ok(pkg.files.includes('client.js'))
  assert.ok(pkg.files.includes('cordis.patch.yml'))

  const patch = read(pkg.dsh.bundle.patch)
  assert.match(patch, /^- insert:/m)
  assert.match(patch, /^\s+- id: answer-anchor$/m)
  assert.match(patch, /^\s+name: dsh-answer-anchor$/m)
})

test('declared exports, files, locales and icon exist', () => {
  for (const key of ['.', './client', './icon']) {
    const target = pkg.exports[key]
    assert.equal(typeof target, 'string')
    assert.ok(existsSync(path.join(root, target)), `missing export target ${target}`)
  }
  for (const locale of ['en', 'zh']) {
    const file = pkg.exports['./locale/*.json'].replace('*', locale)
    const meta = JSON.parse(read(file)).meta
    assert.ok(meta.title.length > 0)
    assert.ok(meta.description.length > 0)
    assert.ok(pkg.files.includes('locale/*.json'))
  }
  for (const file of pkg.files) {
    if (file.includes('*')) continue
    assert.ok(existsSync(path.join(root, file)), `missing shipped file ${file}`)
  }
  assert.ok(existsSync(path.join(root, 'assets/icon-180.png')))
})

test('JavaScript entry points parse and the Host half exports its plugin', async () => {
  for (const file of ['index.js', 'client.js']) {
    const checked = spawnSync(process.execPath, ['--check', path.join(root, file)], { encoding: 'utf8' })
    assert.equal(checked.status, 0, checked.stderr)
  }
  const host = await import(new URL('../index.js', import.meta.url).href)
  assert.equal(host.name, 'answer-anchor')
  assert.equal(typeof host.apply, 'function')
})

test('the client is self-contained and browser-only', () => {
  const client = read('client.js')
  assert.equal(/fetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|localStorage|sessionStorage/.test(client), false)
  assert.equal(/^\s*import\s/m.test(client), false)
  assert.equal(/^\s*import\s/m.test(read('index.js')), false)
})
