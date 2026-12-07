import assert from 'node:assert/strict'
import {
  changeSection,
  findStudent,
  leaveSection,
  pickSection,
} from './logic.js'

// These are small, hand-built sections so each test only exercises one rule.
// The real seed data is intentionally not used here; tests should not break
// when demo names or seat counts change.
function makeSection(overrides) {
  return {
    id: 'open',
    name: 'Open Section',
    gradeLevel: 7,
    adviser: 'Ms. Test',
    room: 'Room 1',
    capacity: 2,
    schedule: [],
    enrolled: [],
    waitlist: [],
    ...overrides,
  }
}

function makeSections() {
  return [
    makeSection({
      id: 'open',
      name: 'Sampaguita',
      enrolled: ['Existing Student'],
    }),
    makeSection({
      id: 'full',
      name: 'Mabini',
      capacity: 1,
      enrolled: ['Occupied Seat'],
      waitlist: ['First In Line', 'Second In Line'],
    }),
    makeSection({ id: 'other-open', name: 'Del Pilar' }),
  ]
}

let passed = 0
let failed = 0

function test(name, run) {
  try {
    run()
    passed += 1
    console.log(`PASS  ${name}`)
  } catch (error) {
    failed += 1
    console.error(`FAIL  ${name}`)
    console.error(error)
  }
}

test('picks a seat when one is open', () => {
  const sections = makeSections()

  const result = pickSection(sections, '  Maya Cruz  ', 'open')

  assert.equal(result.ok, true)
  assert.deepEqual(findStudent(result.sections, 'maya cruz'), {
    sectionId: 'open',
    status: 'enrolled',
    position: null,
  })
  assert.deepEqual(result.sections[0].enrolled, [
    'Existing Student',
    'Maya Cruz',
  ])

  // The caller's array must still be untouched.
  assert.equal(sections[0].enrolled.length, 1)
})

test('joins the end of the waitlist when a seat is full', () => {
  const result = pickSection(makeSections(), 'Maya Cruz', 'full')

  assert.equal(result.ok, true)
  assert.deepEqual(findStudent(result.sections, 'Maya Cruz'), {
    sectionId: 'full',
    status: 'waitlisted',
    position: 3,
  })
  assert.match(result.message, /position 3/)
})

test('rejects a duplicate pick', () => {
  const afterFirstPick = pickSection(
    makeSections(),
    'Maya Cruz',
    'open',
  ).sections

  const enrolledDuplicate = pickSection(afterFirstPick, 'MAYA CRUZ', 'other-open')
  assert.equal(enrolledDuplicate.ok, false)
  assert.match(enrolledDuplicate.message, /already enrolled/i)

  const afterWaitlist = pickSection(
    makeSections(),
    'Maya Cruz',
    'full',
  ).sections
  const waitlistDuplicate = pickSection(afterWaitlist, 'maya cruz', 'open')
  assert.equal(waitlistDuplicate.ok, false)
  assert.match(waitlistDuplicate.message, /already on the waitlist/i)
})

test('rejects an empty or whitespace-only name', () => {
  const sections = makeSections()

  for (const blankName of ['', '   ', '\t\n']) {
    const result = pickSection(sections, blankName, 'open')

    assert.equal(result.ok, false)
    assert.match(result.message, /name/i)
    assert.deepEqual(result.sections, sections)
  }
})

test('treats names case-insensitively while storing the trimmed input', () => {
  const picked = pickSection(
    makeSections(),
    '  Ana Cruz  ',
    'open',
  ).sections

  assert.equal(picked[0].enrolled[1], 'Ana Cruz')
  assert.equal(findStudent(picked, '  aNa cRuZ ').status, 'enrolled')

  const left = leaveSection(picked, 'ANA CRUZ')
  assert.equal(left.ok, true)
  assert.equal(findStudent(left.sections, 'Ana Cruz'), null)
})

test('leaving an enrolled seat promotes the first person on the waitlist', () => {
  const sections = makeSections()

  const result = leaveSection(sections, 'Occupied Seat')

  assert.equal(result.ok, true)
  assert.deepEqual(findStudent(result.sections, 'First In Line'), {
    sectionId: 'full',
    status: 'enrolled',
    position: null,
  })
  assert.deepEqual(findStudent(result.sections, 'Second In Line'), {
    sectionId: 'full',
    status: 'waitlisted',
    position: 1,
  })
  assert.match(result.message, /First In Line was promoted/)

  // Promotion happens on a copy, not on the fixture itself.
  assert.equal(sections[1].waitlist.length, 2)
})

test('changes to an open section and rejects changing to the same section', () => {
  const picked = pickSection(
    makeSections(),
    'Maya Cruz',
    'open',
  ).sections

  const changed = changeSection(picked, 'maya cruz', 'other-open')

  assert.equal(changed.ok, true)
  assert.deepEqual(findStudent(changed.sections, 'Maya Cruz'), {
    sectionId: 'other-open',
    status: 'enrolled',
    position: null,
  })
  assert.equal(findStudent(changed.sections, 'Existing Student').sectionId, 'open')

  const sameSection = changeSection(picked, 'Maya Cruz', 'open')
  assert.equal(sameSection.ok, false)
  assert.match(sameSection.message, /already in that section/i)
})

test('a failed change restores the original spot and queued students', () => {
  const sections = [
    makeSection({
      id: 'current',
      name: 'Mabini',
      capacity: 1,
      enrolled: ['Maya Cruz'],
      waitlist: ['Backup Student'],
    }),
  ]
  const beforeAttempt = structuredClone(sections)

  const result = changeSection(sections, 'Maya Cruz', 'missing-section')

  assert.equal(result.ok, false)
  assert.match(result.message, /original spot was kept/i)
  assert.deepEqual(result.sections, beforeAttempt)
  assert.deepEqual(findStudent(result.sections, 'Maya Cruz'), {
    sectionId: 'current',
    status: 'enrolled',
    position: null,
  })
  assert.deepEqual(findStudent(result.sections, 'Backup Student'), {
    sectionId: 'current',
    status: 'waitlisted',
    position: 1,
  })
})

console.log(`\n${passed} passed, ${failed} failed`)
if (failed > 0) process.exitCode = 1
