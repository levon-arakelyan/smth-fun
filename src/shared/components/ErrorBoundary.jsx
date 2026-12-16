import { Component } from 'react'
import CrashScreen from './CrashScreen.jsx'

/** Shows the crash screen in place of the app when something in it fails to render (React would leave a blank page). */
export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? <CrashScreen /> : this.props.children
  }
}
