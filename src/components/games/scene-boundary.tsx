'use client'

import { Component, type ReactNode } from 'react'

/** Shows the flat version if a 3D scene fails to load or render. */
export class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(error: unknown) {
    console.error('3D scene failed, showing the flat version', error)
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
