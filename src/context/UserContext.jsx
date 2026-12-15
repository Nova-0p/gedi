import { createContext, useContext, useEffect, useState } from 'react'
import { api } from '../api/client.js'

/*
  UserContext — who is logged in, and the people we have heard about.

  The login itself lives in an HttpOnly cookie that the server sets. Page
  JavaScript cannot read that cookie (on purpose), so on every page load we
  ask the server "who am I?" (GET /api/auth/me). Until it answers,
  `authChecked` is false and private pages wait (see RequireAuth.jsx).

  `currentUser` is null while nobody is logged in. The public pages
  (landing, Discover, a plan's page) have to cope with that; every other
  page sits behind <RequireAuth>, so there it is always a real person.

  `people` is a cache: { [id]: { id, name, handle, occupation, hosted, reputation } }.
  Every server answer that mentions users includes a `people` list, and
  rememberPeople() stores it here, so getUser(id) works on every page.
*/

const UserContext = createContext(null)

export function UserProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [people, setPeople] = useState({})

  const isLoggedIn = currentUser !== null

  // On first load: is someone already logged in (is there a valid cookie)?
  useEffect(() => {
    api('/auth/me')
      .then((data) => setCurrentUser(data.user))
      .catch(() => setCurrentUser(null)) // 401: nobody is logged in, which is fine
      .finally(() => setAuthChecked(true))
  }, [])

  // Store the people from a server answer. Newer details replace older ones.
  function rememberPeople(list = []) {
    setPeople((current) => {
      const next = { ...current }
      for (const person of list) {
        next[person.id] = { ...next[person.id], ...person }
      }
      return next
    })
  }

  // Never returns undefined, so components can always read `.name`
  // even while the data is still loading.
  function getUser(userId) {
    if (currentUser && userId === currentUser.id) return currentUser
    return people[userId] || placeholderPerson(userId)
  }

  // POST /api/auth/login — throws the server's error (e.g. wrong password) for the page to show.
  async function login(username, password) {
    const data = await api('/auth/login', { method: 'POST', body: { username, password } })
    setCurrentUser(data.user)
  }

  // POST /api/auth/register — creates the account and logs straight in.
  async function register(name, username, password) {
    const data = await api('/auth/register', { method: 'POST', body: { name, username, password } })
    setCurrentUser(data.user)
  }

  // POST /api/auth/logout — the server clears the cookie.
  async function logout() {
    try {
      await api('/auth/logout', { method: 'POST' })
    } finally {
      // Even if the request failed, forget the user on this side.
      setCurrentUser(null)
      setPeople({})
    }
  }

  // PATCH /api/users/me — returns the saved profile. Throws on a bad value.
  async function updateProfile(changes) {
    const data = await api('/users/me', { method: 'PATCH', body: changes })
    setCurrentUser(data.user)
    return data.user
  }

  const value = {
    currentUser,
    setCurrentUser,
    isLoggedIn,
    authChecked,
    getUser,
    rememberPeople,
    login,
    register,
    logout,
    updateProfile,
  }

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}

// A small custom hook so components can write `useUser()`
// instead of `useContext(UserContext)` everywhere.
export function useUser() {
  return useContext(UserContext)
}

// Stands in for someone we have not loaded yet, so nothing crashes meanwhile.
function placeholderPerson(userId) {
  return {
    id: userId || 'unknown',
    name: 'Someone',
    handle: '',
    occupation: '',
    hosted: 0,
    reputation: { average: 0, count: 0, tags: [] },
  }
}
