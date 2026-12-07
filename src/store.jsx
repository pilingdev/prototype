import { createContext, useContext, useEffect, useReducer } from 'react'
import seedSections from './data/sections.json'
import { changeSection, leaveSection, pickSection } from './logic.js'

const STORAGE_KEY = 'section-picker:state'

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

/**
 * localStorage is user-editable, so checking the shape protects the UI from
 * crashes after someone tampers with it or a half-written value survives.
 */
function isValidSection(section) {
  return (
    section !== null &&
    typeof section === 'object' &&
    typeof section.id === 'string' &&
    typeof section.name === 'string' &&
    Number.isInteger(section.gradeLevel) &&
    typeof section.adviser === 'string' &&
    typeof section.room === 'string' &&
    Number.isInteger(section.capacity) &&
    section.capacity >= 0 &&
    Array.isArray(section.schedule) &&
    section.schedule.every(
      (slot) =>
        slot !== null &&
        typeof slot === 'object' &&
        typeof slot.day === 'string' &&
        typeof slot.start === 'string' &&
        typeof slot.end === 'string',
    ) &&
    Array.isArray(section.enrolled) &&
    section.enrolled.every((name) => typeof name === 'string') &&
    Array.isArray(section.waitlist) &&
    section.waitlist.every((name) => typeof name === 'string')
  )
}

function hasValidSections(sections) {
  if (!Array.isArray(sections) || sections.length === 0) return false
  if (!sections.every(isValidSection)) return false

  // Duplicate IDs would make every lookup and dispatch ambiguous.
  return new Set(sections.map((section) => section.id)).size === sections.length
}

function loadState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (!stored) return createSeedState()

    const parsed = JSON.parse(stored)
    if (!parsed || !hasValidSections(parsed.sections)) {
      return createSeedState()
    }

    return {
      sections: parsed.sections,
      studentName:
        typeof parsed.studentName === 'string' ? parsed.studentName : '',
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
    studentName: state.studentName.trim(),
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
