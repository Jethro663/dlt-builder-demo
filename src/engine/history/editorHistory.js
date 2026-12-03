export const EDIT_HISTORY_LIMIT = 30

export function createEditorHistory(project = null) {
  return { present: project, past: [], future: [], groupId: null }
}

export function editHistory(state, project, { groupId = null, limit = EDIT_HISTORY_LIMIT } = {}) {
  if (project === state.present) return state
  const continuesGroup = Boolean(groupId && state.groupId === groupId)
  const past = continuesGroup ? state.past : [...state.past, state.present].slice(-Math.max(1, limit))
  return { present: project, past, future: [], groupId }
}

export function undoHistory(state) {
  if (!state.past.length) return state
  const present = state.past.at(-1)
  return { present, past: state.past.slice(0, -1), future: [state.present, ...state.future], groupId: null }
}

export function redoHistory(state, limit = EDIT_HISTORY_LIMIT) {
  if (!state.future.length) return state
  const [present, ...future] = state.future
  return { present, past: [...state.past, state.present].slice(-Math.max(1, limit)), future, groupId: null }
}
