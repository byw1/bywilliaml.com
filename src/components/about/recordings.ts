/**
 * The audio on the About page. Both players stay off the page until there is
 * something here for them to play.
 */

export interface Recording {
  /** A file in public/, such as '/audio/letter.mp3'. */
  src: string
  /**
   * When each word of the letter starts, in seconds, in order. Without it the
   * highlight estimates its place from the length of the words, which drifts a
   * little.
   */
  cues?: number[]
}

export interface Track {
  title: string
  artist: string
  /** Square cover art. */
  art: string
  /**
   * The audio. Use the 30-second preview from Apple's lookup API
   * (https://itunes.apple.com/lookup?id=<song id>, field `previewUrl`), which
   * is cleared for this as long as it links to the song. Don't host full songs.
   */
  src: string
  /** The song on Apple Music. */
  href: string
}

/** William reading the letter. */
export const LETTER_RECORDING: Recording | null = null

/** The songs on the record player, in order. */
export const TRACKS: Track[] = []
