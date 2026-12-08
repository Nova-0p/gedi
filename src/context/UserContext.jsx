import { createContext, useContext, useState } from 'react'
import { USERS, DEMO_ACCOUNT } from '../data/users.js'

/*
  UserContext — who is logged in, and everyone's public profiles.

  There is no backend yet, so logging in is faked: one hard-coded demo
  account (see DEMO_ACCOUNT in data/users.js). When the backend arrives,
  login() will call POST /api/auth/login and `currentUser` will come from
  the session. The pages that use this context will not have to change.

  `currentUser` is null while nobody is logged in. The public pages
  (landing, Discover, a plan's page) have to cope with that; every other
  page sits behind <RequireAuth>, so there it is always a real person.
*/

const UserContext = createContext(null)

// We remember the login in the browser's localStorage, so a page refresh
// does not log you out. Only the user's id is stored, never the password.
const STORAGE_KEY = 'gedi:logged-in-user'

// localStorage can be switched off (some private-browsing modes), and then
// touching it throws an error. These two helpers keep the app working anyway.
function readSavedUserId() {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function saveUserId(userId) {
  try {
    if (userId) localStorage.setItem(STORAGE_KEY, userId)
    else localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Nothing to do: the login simply will not survive a refresh.
  }
}

export function UserProvider({ children }) {
  const [users, setUsers] = useState(USERS)

  // Passing a function to useState runs it once, on the first render only.
  const [currentUserId, setCurrentUserId] = useState(readSavedUserId)

  // `|| null` covers both "nobody is logged in" and "the saved id is unknown".
  const currentUser = users.find((user) => user.id === currentUserId) || null
  const isLoggedIn = currentUser !== null

  function getUser(userId) {
    return users.find((user) => user.id === userId)
  }

  // POST /api/auth/login — returns true when the details were right.
  function login(username, password) {
    // Usernames ignore capitals and stray spaces; passwords must match exactly.
    const nameMatches = username.trim().toLowerCase() === DEMO_ACCOUNT.username.toLowerCase()
    const passwordMatches = password === DEMO_ACCOUNT.password
    if (!nameMatches || !passwordMatches) return false

    setCurrentUserId(DEMO_ACCOUNT.userId)
    saveUserId(DEMO_ACCOUNT.userId)
    return true
  }

  // POST /api/auth/logout
  function logout() {
    setCurrentUserId(null)
    saveUserId(null)
  }

  // Merge the edited fields into the logged-in user's profile.
  function updateProfile(changes) {
    setUsers((current) =>
      current.map((user) => (user.id === currentUserId ? { ...user, ...changes } : user)),
    )
  }

  const value = { users, currentUser, isLoggedIn, getUser, login, logout, updateProfile }

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}

// A small custom hook so components can write `useUser()`
// instead of `useContext(UserContext)` everywhere.
export function useUser() {
  return useContext(UserContext)
}
