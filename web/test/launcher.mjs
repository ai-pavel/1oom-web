// Synthetic LBX and save fixtures. No commercial game data required.
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { readFile } from 'node:fs/promises'
const require = createRequire(
  resolve(process.env.LAUNCHER_DIR || 'out/web-launcher', 'package.json'),
)
const { chromium, expect } = require('@playwright/test')
const { zipSync, unzipSync } = require('fflate')
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ locale: 'en-US' })
  page.on('dialog', (dialog) => dialog.accept())
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.addInitScript(() => localStorage.setItem('1oom-web.smzoom', '2'))
  const site = process.env.SITE || 'http://127.0.0.1:8213/'
  await page.goto(site)
  await expect(page).toHaveURL(site)
  await expect(page).toHaveTitle('Master of Orion — Portarium')
  await expect(page.locator('#home')).toHaveJSProperty('inert', false, {
    timeout: 30000,
  })
  await page.click('#options summary')
  await expect(page.getByLabel('Starmap zoom')).toHaveValue('2')
  await page.getByLabel('Skip intro').check()
  const entries = Object.fromEntries(
    ['STARMAP', 'v11', 'fonts'].map((name) => [
      'moo/' + name + '.lbx',
      Uint8Array.of(1),
    ]),
  )
  await page
    .locator('#drop input')
    .first()
    .setInputFiles({
      name: 'moo.zip',
      mimeType: 'application/zip',
      buffer: Buffer.from(zipSync(entries)),
    })
  await expect(page.locator('#play')).toBeEnabled()
  await page.click('#saves summary')
  const buffer = Buffer.alloc(64)
  buffer.write('1oomSAVE')
  await page
    .locator('#backup')
    .setInputFiles({
      name: '1oom_save8.bin',
      mimeType: 'application/octet-stream',
      buffer,
    })
  await expect(page.locator('#saved')).toContainText('1oom_save8.bin')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await page.goto(new URL('play/?legacy=1#launcher', site).href)
  await expect(page).toHaveURL(site + '?legacy=1#launcher')
  await expect(page.locator('#play')).toBeEnabled()
  await page.context().setOffline(true)
  await page.reload()
  await expect(page.locator('#play')).toBeEnabled()
  await page.click('#options summary')
  await expect(page.getByLabel('Skip intro')).toBeChecked()
  await page.click('#saves summary')
  const pending = page.waitForEvent('download')
  await page.click('#export')
  const archive = unzipSync(await readFile(await (await pending).path()))
  expect(Buffer.from(archive['1oom_save8.bin'])).toEqual(buffer)
  await page.click('#clear')
  await expect(page.locator('#play')).toBeDisabled()
  await expect(page.locator('#saved')).toContainText('1oom_save8.bin')
  expect(errors).toEqual([])
  console.log(
    'LBX archive, settings, IDBFS, offline reload and save export passed',
  )
} finally {
  await browser.close()
}
