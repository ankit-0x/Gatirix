import { Component } from 'react'
import { ServerErrorPage } from '../pages/ErrorPages'

/** Catches render errors anywhere below it and shows the friendly 500 page instead of a blank screen. */
export default class ErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error) {
    if (import.meta.env.DEV) {
      // surfaced in development only; production builds stay silent
      window.__gxLastError = error
    }
  }

  render() {
    if (this.state.error) {
      return <ServerErrorPage onRetry={() => this.setState({ error: null })} />
    }
    return this.props.children
  }
}
