import { createContext, useContext, useState } from 'react'
import { USERS, CURRENT_USER_ID } from '../data/users.js'

/*
  UserContext — who is signed in, and everyone's public profiles.

  There is no real login yet. We pretend one person (Aditya) is signed in.
  When the backend arrives, `currentUser` will come from the session
  instead of from a hard-coded id, and nothing else has to change.
*/

const UserContext = createContext(null)

export function UserProvider({ children }) {
  const [users, setUsers] = useState(USERS)

  const currentUser = users.find((user) => user.id === CURRENT_USER_ID)

  function getUser(userId) {
    return users.find((user) => user.id === userId)
  }

  // Merge the edited fields into the signed-in user's profile.
  function updateProfile(changes) {
    setUsers((current) =>
      current.map((user) => (user.id === CURRENT_USER_ID ? { ...user, ...changes } : user)),
    )
  }

  const value = { users, currentUser, getUser, updateProfile }

  return <UserContext.Provider value={value}>{children}</UserContext.Provider>
}

// A small custom hook so components can write `useUser()`
// instead of `useContext(UserContext)` everywhere.
export function useUser() {
  return useContext(UserContext)
}
