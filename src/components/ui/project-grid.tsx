'use client'

import { useState } from 'react'
import { playSound } from '@/lib/sound'
import type { Project } from '@/lib/projects'
import { ProjectCard } from './project-card'
import { ProjectOverlay, type OpenProject } from './project-overlay'

/** The cards, and the full-screen preview a click grows one into. */
export function ProjectGrid({ projects }: { projects: Project[] }) {
  const [open, setOpen] = useState<OpenProject | null>(null)

  return (
    <>
      <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((project, i) => (
          <ProjectCard
            key={project.slug}
            project={project}
            index={i}
            onOpen={(card) => {
              playSound('whoosh')
              setOpen({ project, card })
            }}
          />
        ))}
      </div>
      {open && <ProjectOverlay key={open.project.slug} open={open} onClosed={() => setOpen(null)} />}
    </>
  )
}
