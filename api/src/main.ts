import 'reflect-metadata'
import { createApp } from './app'
import { readConfig } from './config'
import { openDatabase } from './db'

try { process.loadEnvFile() } catch { /* no .env file: use the environment */ }

const config = readConfig()
const app = await createApp({ config, db: await openDatabase(config.DATABASE_URL, config.DATA_DIR) })
app.enableShutdownHooks()
await app.listen(config.PORT)
console.info(`SkyBook API on port ${config.PORT}`)
