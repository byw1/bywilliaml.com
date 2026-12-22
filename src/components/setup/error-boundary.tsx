"use client"

import { Component, type ReactNode } from "react"

/** Browsers without WebGL throw when the canvas starts; show the fallback instead of losing the page. */
export class RoomBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
