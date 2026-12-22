'use client'

import { useState } from 'react'
import { playSound } from '@/lib/sound'
import { ProjectCard, type Project } from './project-card'
import { ProjectOverlay, type OpenProject } from './project-overlay'

/** The cards, and the full-screen preview a click grows one into. */
export function ProjectGrid({ projects }: { projects: Project[] }) {
  const [open, setOpen] = useState<OpenProject | null>(null)

  return (
    <>
      <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((project, i) => (
          <ProjectCard
            key={project.name}
            project={project}
            index={i}
            onOpen={(card) => {
              playSound('whoosh')
              setOpen({ project, card })
            }}
          />
        ))}
      </div>
      {open && <ProjectOverlay key={open.project.name} open={open} onClosed={() => setOpen(null)} />}
    </>
  )
}
