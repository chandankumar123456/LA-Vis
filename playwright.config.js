import {defineConfig} from '@playwright/test';
import {existsSync} from 'node:fs';
const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
export default defineConfig({
 testDir:'tests',testMatch:'*.spec.js',workers:2,
 use:{baseURL:'http://127.0.0.1:4173',viewport:{width:1440,height:960},launchOptions:existsSync(edge)?{executablePath:edge}:{}},
 webServer:{command:'node scripts/serve.js',url:'http://127.0.0.1:4173',reuseExistingServer:!process.env.CI}
});

