import type { ReactNode, Ref } from "react"
import { cn } from "@/lib/utils"
import styles from "./books.module.css"

/** Loose leaves between the cover and the page block. */
export const LEAVES = 7

export interface HomeBook {
  id: string
  label: string
  href: string
  description: string
  icon: ReactNode
  /** Cloth dye, and the lighter thread that shows where light hits it. */
  dye: [base: string, light: string]
  /** Foil stamping: shade, body, highlight. */
  foil: [low: string, mid: string, high: string]
  ribbon: string
  /** Background and text of the page inside, when that page isn't black. */
  page?: [paper: string, ink: string]
}

/** A paper label on the cover with its own link, such as the newest post. */
export interface BookNote {
  heading: string
  text: string
  href: string
}

interface BookProps {
  book: HomeBook
  note?: BookNote
  ref: Ref<HTMLDivElement>
  onClick: (e: React.MouseEvent<HTMLDivElement>) => void
  onFocus: (e: React.FocusEvent<HTMLDivElement>) => void
}

/**
 * One hardcover. Its resting pose is a plain closed book; the stack's frame
 * loop poses it through the data-part hooks and the custom properties that
 * books.module.css reads, so React never re-renders while it moves.
 */
export function Book({ book, note, ref, onClick, onFocus }: BookProps) {
  const board = (
    <>
      <span className={styles.boardEdgeRight} style={{ transform: "translateZ(-1.5px) rotateY(90deg)" }} />
      <span className={styles.boardEdgeTop} style={{ transform: "translateZ(-1.5px) rotateX(90deg)" }} />
      <span className={styles.boardEdgeBottom} style={{ transform: "translateZ(-1.5px) rotateX(-90deg)" }} />
    </>
  )

  return (
    <div
      ref={ref}
      data-book={book.id}
      onClick={onClick}
      onFocus={onFocus}
      className={cn(styles.stage, styles.book)}
      style={
        {
          "--dye": book.dye[0],
          "--dye-hi": book.dye[1],
          "--foil-lo": book.foil[0],
          "--foil": book.foil[1],
          "--foil-hi": book.foil[2],
          "--page": book.page?.[0],
          "--page-ink": book.page?.[1],
        } as React.CSSProperties
      }
    >
      {/* Two halves in the same pose. The cover and loose leaves always go over
          the rest, so the browser never has to work out which is in front. */}
      <span className={styles.half}>
        <span data-part="shadow" className={styles.shadow} />

        <span className={cn(styles.face, styles.back, styles.cloth)} />
        <span className={cn(styles.board, styles.boardBack)} style={{ transform: "translateZ(calc(var(--t) / -2 + 3px))" }}>
          {board}
        </span>
        <span className={cn(styles.spine, styles.cloth)} />

        <span className={styles.pageTop} />
        <span className={styles.pageBottom} />
        <span className={styles.pageFore} />
        <span className={styles.destination}>
          <span>{book.label}</span>
        </span>
      </span>

      <span className={styles.half}>
        {Array.from({ length: LEAVES }, (_, i) => (
          <span key={i} data-part="leaf" className={styles.leaf}>
            <span className={styles.paper} />
            <span className={styles.leafOuter}>
              <span className={styles.paper} />
            </span>
          </span>
        ))}

        <span
          data-part="cover"
          className={cn(styles.board, styles.cover)}
          style={{ transform: "translateZ(calc(var(--t) / 2))" }}
        >
          {board}
          <span className={cn(styles.face, styles.endpaper)} />
          <span data-part="front" className={cn(styles.face, styles.front, styles.cloth)}>
            <span className={styles.groove} />
            <span className={cn(styles.foilFrame, styles.foil)} />
            <span className={styles.print}>
              <span>{book.icon}</span>
              <span>
                <span data-part="title" className={cn(styles.title, styles.foil, styles.foilText)}>
                  {book.label}
                </span>
                <span className={styles.description}>{book.description}</span>
              </span>
            </span>
            <span className={styles.wear} />
            <span className={styles.sheen} />
            <span className={styles.rim} />
            <a
              href={book.href}
              aria-label={`${book.label}: ${book.description}`}
              draggable={false}
              className={styles.link}
            />
            {note && (
              <a
                data-note
                href={note.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${note.heading}: ${note.text} (opens in a new tab)`}
                draggable={false}
                className={styles.note}
              >
                <span>{note.heading}</span>
                <span>{note.text}</span>
              </a>
            )}
            {/* Zero-size markers: where the four corners land on screen after
                every 3D transform. The intro's ink aims for them. */}
            {["left-0 top-0", "right-0 top-0", "right-0 bottom-0", "left-0 bottom-0"].map((at) => (
              <span key={at} data-part="corner" className={cn("absolute size-0", at)} />
            ))}
          </span>
        </span>
      </span>
    </div>
  )
}

/** The plank a book stands on, with its shadow and its ribbon trailing over the edge. */
export function Shelf({ book, ref }: { book: HomeBook; ref: Ref<HTMLDivElement> }) {
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className={cn(styles.stage, styles.shelf)}
      style={{ "--ribbon": book.ribbon } as React.CSSProperties}
    >
      <span className={cn(styles.plank, styles.plankUnder)} />
      <span className={cn(styles.plank, styles.plankTop)} />
      <span className={styles.contact} />
      <span className={styles.ribbonFlat} />
      <span className={cn(styles.plank, styles.plankFront)} />
      <span className={styles.ribbonHang} />
    </div>
  )
}
