/**
 * Section Picker business rules.
 *
 * This file deliberately has no React imports and never edits its arguments.
 * That makes every rule easy to test with plain Node and safe to use from a
 * reducer later: the caller decides what to do with the returned sections.
 *
 * Every action returns { sections, ok, message }.
 */

export const ENROLLED = 'enrolled'
export const WAITLISTED = 'waitlisted'
export const MAX_NAME_LENGTH = 60

/**
 * Names are the demo's only identity, so they need one predictable form.
 * Trim the ends and collapse repeated whitespace (including tabs/newlines),
 * but keep the student's capitalization for display.
 */
export function normalizeName(name) {
  return typeof name === 'string'
    ? name.trim().replace(/\s+/g, ' ')
    : ''
}

function sameStudent(a, b) {
  return normalizeName(a).toLowerCase() === normalizeName(b).toLowerCase()
}

/**
 * Copy each section and the two arrays we change. Schedules and other nested
 * values are shared because this module never edits them.
 */
function copySections(sections) {
  return sections.map((section) => ({
    ...section,
    enrolled: [...section.enrolled],
    waitlist: [...section.waitlist],
  }))
}

function rejected(sections, message) {
  // Returning the original reference makes rollback-free failures explicit.
  return { sections, ok: false, message }
}

/**
 * Seats left is always derived from the enrolled list, never stored separately.
 * This removes a whole class of "the count says 2 but 3 students are shown" bugs.
 */
export function seatsLeft(section) {
  return section.capacity - section.enrolled.length
}

/**
 * Find a student across every section.
 *
 * A waitlist "position" is deliberately 1-based for display. Enrolled students
 * have position null because an enrolled list is not a queue.
 *
 * @returns {{ sectionId: string, status: 'enrolled'|'waitlisted', position: number|null } | null}
 */
export function findStudent(sections, name) {
  const wantedName = normalizeName(name)
  if (!wantedName) return null

  for (const section of sections) {
    if (section.enrolled.some((student) => sameStudent(student, wantedName))) {
      return { sectionId: section.id, status: ENROLLED, position: null }
    }

    const waitlistIndex = section.waitlist.findIndex((student) =>
      sameStudent(student, wantedName),
    )

    if (waitlistIndex !== -1) {
      return {
        sectionId: section.id,
        status: WAITLISTED,
        position: waitlistIndex + 1,
      }
    }
  }

  return null
}

/**
 * Put a student into a section, or at the back of its waitlist when it is full.
 * A student may only hold one spot, so an existing spot anywhere is rejected.
 */
export function pickSection(sections, name, sectionId) {
  const studentName = normalizeName(name)
  if (!studentName) {
    return rejected(sections, 'Please enter your name.')
  }
  if (studentName.length > MAX_NAME_LENGTH) {
    return rejected(
      sections,
      `Please use ${MAX_NAME_LENGTH} characters or fewer for the name.`,
    )
  }

  const sectionIndex = sections.findIndex((section) => section.id === sectionId)
  if (sectionIndex === -1) {
    return rejected(sections, 'That class section could not be found.')
  }

  const existingSpot = findStudent(sections, studentName)
  if (existingSpot) {
    const currentSection = sections.find(
      (section) => section.id === existingSpot.sectionId,
    )
    const place =
      existingSpot.status === ENROLLED
        ? `already enrolled in ${currentSection.name}`
        : `already on the waitlist for ${currentSection.name}`

    return rejected(sections, `That name is ${place}.`)
  }

  const nextSections = copySections(sections)
  const target = nextSections[sectionIndex]

  if (seatsLeft(target) > 0) {
    target.enrolled.push(studentName)
    return {
      sections: nextSections,
      ok: true,
      message: `You are enrolled in ${target.name}.`,
    }
  }

  target.waitlist.push(studentName)
  return {
    sections: nextSections,
    ok: true,
    message: `You joined the waitlist for ${target.name} at position ${target.waitlist.length}.`,
  }
}

/**
 * Remove a student's only spot. If that frees an enrolled seat, the first
 * person who joined the waitlist takes it. Everyone behind them moves up by
 * one automatically because queue positions are derived from array order.
 */
export function leaveSection(sections, name) {
  const studentName = normalizeName(name)
  if (!studentName) {
    return rejected(sections, 'Please enter your name.')
  }

  const spot = findStudent(sections, studentName)
  if (!spot) {
    return rejected(
      sections,
      'No enrolled or waitlisted spot was found for that name.',
    )
  }

  const nextSections = copySections(sections)
  const currentSection = nextSections.find(
    (section) => section.id === spot.sectionId,
  )

  if (spot.status === WAITLISTED) {
    currentSection.waitlist = currentSection.waitlist.filter(
      (student) => !sameStudent(student, studentName),
    )

    return {
      sections: nextSections,
      ok: true,
      message: `You left the waitlist for ${currentSection.name}.`,
    }
  }

  currentSection.enrolled = currentSection.enrolled.filter(
    (student) => !sameStudent(student, studentName),
  )

  const promotedName = currentSection.waitlist[0]
  if (promotedName) {
    currentSection.enrolled.push(promotedName)
    currentSection.waitlist = currentSection.waitlist.slice(1)
  }

  return {
    sections: nextSections,
    ok: true,
    message: promotedName
      ? `You left ${currentSection.name}. ${promotedName} was promoted from the waitlist.`
      : `You left ${currentSection.name}.`,
  }
}

/**
 * Leave the old spot and try to pick a new one. We keep the original sections
 * reference and return it if the pick fails, so the student is never left with
 * no spot and a waitlist promotion made during the attempt is undone too.
 */
export function changeSection(sections, name, newSectionId) {
  const studentName = normalizeName(name)
  if (!studentName) {
    return rejected(sections, 'Please enter your name.')
  }

  const currentSpot = findStudent(sections, studentName)
  if (!currentSpot) {
    return rejected(
      sections,
      'No enrolled or waitlisted spot was found for that name.',
    )
  }

  if (currentSpot.sectionId === newSectionId) {
    return rejected(sections, 'You are already in that section.')
  }

  const currentSection = sections.find(
    (section) => section.id === currentSpot.sectionId,
  )
  const promotedName =
    currentSpot.status === ENROLLED && currentSection.waitlist.length > 0
      ? currentSection.waitlist[0]
      : null

  // Both helpers are pure and copy their input, so this is a safe transaction.
  const left = leaveSection(sections, studentName)
  if (!left.ok) return left

  const picked = pickSection(left.sections, studentName, newSectionId)
  if (!picked.ok) {
    return rejected(sections, `${picked.message} Your original spot was kept.`)
  }

  const promotionMessage = promotedName
    ? ` ${promotedName} was promoted from the waitlist.`
    : ''

  return {
    sections: picked.sections,
    ok: true,
    // Say explicitly that the old seat is gone. A full destination puts the
    // student on a waitlist, so this is not always a like-for-like swap.
    message: `${picked.message} Your previous spot was released.${promotionMessage}`,
  }
}
