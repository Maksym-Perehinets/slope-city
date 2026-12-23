import process from 'node:process';
import { chromium } from 'playwright';

export function launchBrowser() {
  const args = ['--enable-unsafe-swiftshader'];
  if (process.platform === 'darwin' && !process.env.CI) args.push('--enable-gpu');
  return chromium.launch({ args });
}
