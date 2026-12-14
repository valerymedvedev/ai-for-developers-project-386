#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

export CALENDAR_PORT=0
compose=(docker compose -f compose.yaml -p "calendar-test-$$-$RANDOM")

cleanup() {
  if [[ $? != 0 ]]; then
    "${compose[@]}" logs --no-color >docker.log 2>&1 || true
    cat docker.log >&2
  fi
  "${compose[@]}" down --volumes --rmi local
}
trap cleanup EXIT
trap "exit 130" INT TERM
: >docker.log

"${compose[@]}" build
"${compose[@]}" up -d --wait --wait-timeout 60
"${compose[@]}" exec -T app node --input-type=module <<'JS'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

async function get(path) {
  const response = await fetch('http://127.0.0.1:3000' + path)
  assert.equal(response.status, 200, path)
  return response
}

assert.equal((await (await get('/api/health')).json()).status, 'ok')
for (const path of ['/', '/booking', '/owner']) {
  assert.match(await (await get(path)).text(), /id="root"/)
}
assert.match(await (await get('/api/docs')).text(), /swagger-ui/i)
const schema = JSON.parse(readFileSync('contract/generated/openapi.json', 'utf8'))
assert.deepEqual(await (await get('/api/openapi.json')).json(), schema)
const { meetingTypes } = await (await get('/api/meeting-types')).json()
assert.deepEqual(meetingTypes.map(type => type.id), ['intro', 'consultation'])

const { days } = await (await get('/api/meeting-types/consultation/availability')).json()
assert.equal(days.length, 14)
assert.ok(days.every(day => day.availableCount === 33 && day.slots.length === 36))

const type = { id: 'review', name: 'Разбор', durationMinutes: 37 }
const created = await fetch('http://127.0.0.1:3000/api/meeting-types', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(type),
})
assert.equal(created.status, 201)
assert.deepEqual(await created.json(), type)
JS

"${compose[@]}" up -d --force-recreate --wait --wait-timeout 60
"${compose[@]}" exec -T app node --input-type=module <<'JS'
import assert from 'node:assert/strict'
const response = await fetch('http://127.0.0.1:3000/api/meeting-types')
assert.equal(response.status, 200)
const { meetingTypes } = await response.json()
assert.deepEqual(meetingTypes.map(type => type.id), ['intro', 'consultation', 'review'])
assert.deepEqual(meetingTypes[2], { id: 'review', name: 'Разбор', durationMinutes: 37 })
JS
