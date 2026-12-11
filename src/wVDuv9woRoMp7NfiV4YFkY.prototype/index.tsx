import React, { useState } from 'react'

import AdminLogin from '../tfBPyc9XgTgifqfUUiPJbP.frame'
import Dashboard from '../xfFWYcbg9ym8951Asc8AXV.frame'

const LOGIN = 'tfBPyc9XgTgifqfUUiPJbP'
const DASHBOARD = 'xfFWYcbg9ym8951Asc8AXV'

/** The size every frame draws at, unless one exports its own. */
export const viewport = 'web'

type Props = { start?: string }

export default function Prototype(props: Props) {
  const [screen, setScreen] = useState(() => props.start ?? LOGIN)
  const [signingIn, setSigningIn] = useState(false)

  if (screen === DASHBOARD) {
    return <Dashboard onLogout={() => setScreen(LOGIN)} />
  }
  return (
    <AdminLogin
      state={signingIn ? 'submitting' : 'default'}
      onSubmit={() => {
        setSigningIn(true)
        setTimeout(() => {
          setSigningIn(false)
          setScreen(DASHBOARD)
        }, 700)
      }}
    />
  )
}
