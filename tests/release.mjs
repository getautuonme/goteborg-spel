import assert from 'node:assert/strict'
import fs from 'node:fs'
const report=JSON.parse(fs.readFileSync('results/metrics.json'))
assert.deepEqual(report.errors,[])
assert.ok(report.ms<20000,'Första vyn överskrider 20 sekunder')
assert.ok(report.fps>=30,'Mätningen når inte 30 bilder/s')
const routes=JSON.parse(fs.readFileSync('results/road-runs.json'))
assert.ok(routes.length>0&&routes.every(r=>r.pass),'Alla vägar måste vara provkörda')
