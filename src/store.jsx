import { createContext, useContext, useEffect, useReducer } from 'react'
import seedSections from './data/sections.json'
import {
  MAX_NAME_LENGTH,
  changeSection,
  leaveSection,
  normalizeName,
  pickSection,
} from './logic.js'

const STORAGE_KEY = 'section-picker:state'
const VALID_DAYS = new Set(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
const VALID_TIME = /^([01]\d|2[0-3]):[0-5]\d$/

/**
 * A fresh copy of the JSON seed. structuredClone matters because RESET should
 * not hand React a reference to the imported module object.
 */
function createSeedState() {
  return {
    sections: structuredClone(seedSections),
    studentName: '',
    lastMessage: null,
  }
}

function isValidStudentName(name) {
  // Logic always stores normalized, non-empty names. If storage contains
  // anything else, the one-spot and identity rules can no longer be trusted.
  return (
    typeof name === 'string' &&
    name.length > 0 &&
    name.length <= MAX_NAME_LENGTH &&
    normalizeName(name) === name
  )
}

/**
 * localStorage is user-editable, so checking the shape protects the UI from
 * crashes after someone tampers with it or a half-written value survives.
 */
function isValidSection(section) {
  return (
    section !== null &&
    typeof section === 'object' &&
    typeof section.id === 'string' &&
    section.id.length > 0 &&
    typeof section.name === 'string' &&
    section.name.length > 0 &&
    Number.isInteger(section.gradeLevel) &&
    section.gradeLevel > 0 &&
    typeof section.adviser === 'string' &&
    typeof section.room === 'string' &&
    Number.isInteger(section.capacity) &&
    section.capacity > 0 &&
    Array.isArray(section.schedule) &&
    section.schedule.every(
      (slot) =>
        slot !== null &&
        typeof slot === 'object' &&
        VALID_DAYS.has(slot.day) &&
        VALID_TIME.test(slot.start) &&
        VALID_TIME.test(slot.end) &&
        slot.start < slot.end,
    ) &&
    Array.isArray(section.enrolled) &&
    section.enrolled.every(isValidStudentName) &&
    Array.isArray(section.waitlist) &&
    section.waitlist.every(isValidStudentName)
  )
}

function hasValidSections(sections) {
  if (!Array.isArray(sections) || sections.length === 0) return false
  if (!sections.every(isValidSection)) return false

  // Duplicate IDs would make every lookup and dispatch ambiguous.
  const sectionIds = new Set()
  const studentNames = new Set()

  for (const section of sections) {
    if (sectionIds.has(section.id)) return false
    sectionIds.add(section.id)

    // A section can never be over capacity, and only full sections can queue.
    if (section.enrolled.length > section.capacity) return false
    if (section.waitlist.length > 0 && section.enrolled.length < section.capacity) {
      return false
    }

    for (const name of [...section.enrolled, ...section.waitlist]) {
      const normalizedName = name.toLowerCase()

      // The app's core rule is one spot per student, case-insensitively.
      if (studentNames.has(normalizedName)) return false
      studentNames.add(normalizedName)
    }
  }

  return true
}

function loadState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return createSeedState()

    const parsed = JSON.parse(stored)
    if (!parsed || !hasValidSections(parsed.sections)) {
      return createSeedState()
    }

    // The stored active name is only a starting point for the input, but it
    // still needs the same normalization as every other name we display.
    const storedName = normalizeName(parsed.studentName)

    return {
      sections: parsed.sections,
      studentName:
        storedName.length <= MAX_NAME_LENGTH ? storedName : '',
      lastMessage: null,
    }
  } catch {
    // Storage can be blocked (private mode) and JSON can be corrupted. Either
    // way the app should still start with usable demo data.
    return createSeedState()
  }
}

function saveState(sections, studentName) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ sections, studentName }))
  } catch {
    // A failed write should not break the current session. The user can still
    // use the app; only refresh persistence is unavailable.
  }
}

function withActionMessage(state, result) {
  return {
    ...state,
    sections: result.sections,
    // Actions normalize the visible name too, while typing remains untouched
    // so that spaces inside a name can be entered naturally.
    studentName: normalizeName(state.studentName),
    lastMessage: {
      type: result.ok ? 'success' : 'error',
      text: result.message,
    },
  }
}

/**
 * Every action that changes sections delegates to the tested pure functions.
 * Keeping localStorage out of the reducer makes it deterministic and easy to
 * reason about; the provider owns persistence in an effect.
 */
export function storeReducer(state, action) {
  switch (action.type) {
    case 'SET_NAME':
      return {
        ...state,
        studentName: typeof action.name === 'string' ? action.name : '',
        // An old success message belongs to the previous name, so do not let it
        // linger while the user is browsing as somebody else.
        lastMessage: null,
      }

    case 'PICK':
      return withActionMessage(
        state,
        pickSection(state.sections, state.studentName, action.sectionId),
      )

    case 'LEAVE':
      return withActionMessage(
        state,
        leaveSection(state.sections, state.studentName),
      )

    case 'CHANGE':
      return withActionMessage(
        state,
        changeSection(state.sections, state.studentName, action.sectionId),
      )

    case 'RESET':
      return {
        ...createSeedState(),
        lastMessage: {
          type: 'success',
          text: 'Demo data reset to the original sections.',
        },
      }

    case 'CLEAR_MESSAGE':
      return { ...state, lastMessage: null }

    default:
      return state
  }
}

const StoreContext = createContext(null)

export function StoreProvider({ children }) {
  // Lazy initialization reads storage before the first render, so the UI never
  // flashes the seed data and then swaps to saved data.
  const [state, dispatch] = useReducer(storeReducer, undefined, loadState)

  useEffect(() => {
    saveState(state.sections, state.studentName)
  }, [state.sections, state.studentName])

  const setStudentName = (name) => {
    dispatch({ type: 'SET_NAME', name })
  }

  return (
    <StoreContext.Provider
      value={{
        sections: state.sections,
        studentName: state.studentName,
        setStudentName,
        lastMessage: state.lastMessage,
        dispatch,
      }}
    >
      {children}
    </StoreContext.Provider>
  )
}

export function useStore() {
  const context = useContext(StoreContext)
  if (!context) {
    throw new Error('useStore must be used inside a StoreProvider.')
  }
  return context
}
