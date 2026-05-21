'use client'

import { useState, useEffect } from 'react'
import { useForm, useFieldArray, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { UploadZone } from '@/components/resume/upload-zone'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input, Textarea } from '@/components/ui/input'
import { Plus, Trash2, Save, ChevronDown, ChevronUp } from 'lucide-react'
import toast from 'react-hot-toast'
import type { ParsedProfile } from '@/types'

const educationSchema = z.object({
  institution: z.string().min(1),
  degree: z.string().min(1),
  field: z.string().optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  gpa: z.string().optional(),
  location: z.string().optional(),
  relevant: z.array(z.string()).optional(),
})

const experienceSchema = z.object({
  company: z.string().min(1),
  role: z.string().min(1),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  location: z.string().optional(),
  bullets: z.array(z.string()),
})

const projectSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  tech: z.array(z.string()),
  url: z.string().optional(),
  bullets: z.array(z.string()),
})

const profileSchema = z.object({
  fullName: z.string().min(1, 'Name required'),
  email: z.string().email(),
  phone: z.string().optional(),
  location: z.string().optional(),
  linkedIn: z.string().optional(),
  github: z.string().optional(),
  portfolio: z.string().optional(),
  summary: z.string().optional(),
  education: z.array(educationSchema),
  experience: z.array(experienceSchema),
  projects: z.array(projectSchema),
  skills: z.string().optional(),
})

type ProfileForm = z.infer<typeof profileSchema>

function Section({
  title,
  children,
  defaultOpen = false,
}: {
  title: string
  children: React.ReactNode
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <Card>
      <button
        type="button"
        className="flex items-center justify-between w-full text-left"
        onClick={() => setOpen((v) => !v)}
      >
        <h3 className="font-semibold text-white">{title}</h3>
        {open ? <ChevronUp className="w-4 h-4 text-gray-500" /> : <ChevronDown className="w-4 h-4 text-gray-500" />}
      </button>
      {open && <div className="mt-5 space-y-4">{children}</div>}
    </Card>
  )
}

export default function ProfilePage() {
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)

  const { register, handleSubmit, reset, control, formState: { errors } } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      education: [],
      experience: [],
      projects: [],
    },
  })

  const { fields: eduFields, append: appendEdu, remove: removeEdu } = useFieldArray({ control, name: 'education' })
  const { fields: expFields, append: appendExp, remove: removeExp } = useFieldArray({ control, name: 'experience' })
  const { fields: projFields, append: appendProj, remove: removeProj } = useFieldArray({ control, name: 'projects' })

  useEffect(() => {
    fetch('/api/profile').then(async (r) => {
      if (r.ok) {
        const json = await r.json()
        if (json.profile) {
          const p = json.profile
          reset({
            fullName: p.fullName ?? '',
            email: p.email ?? '',
            phone: p.phone ?? '',
            location: p.location ?? '',
            linkedIn: p.linkedIn ?? '',
            github: p.github ?? '',
            portfolio: p.portfolio ?? '',
            summary: p.summary ?? '',
            education: p.education ?? [],
            experience: p.experience ?? [],
            projects: p.projects ?? [],
            skills: Array.isArray(p.skills)
              ? p.skills.map((g: { category: string; items: string[] }) => `${g.category}: ${g.items.join(', ')}`).join('\n')
              : '',
          })
        }
      }
      setLoading(false)
    })
  }, [reset])

  const onParsed = (parsed: ParsedProfile) => {
    reset({
      fullName: parsed.fullName ?? '',
      email: parsed.email ?? '',
      phone: parsed.phone ?? '',
      location: parsed.location ?? '',
      linkedIn: parsed.linkedIn ?? '',
      github: parsed.github ?? '',
      portfolio: parsed.portfolio ?? '',
      summary: parsed.summary ?? '',
      education: parsed.education ?? [],
      experience: parsed.experience ?? [],
      projects: parsed.projects ?? [],
      skills: (parsed.skills ?? []).map((g) => `${g.category}: ${g.items.join(', ')}`).join('\n'),
    })
    toast.success('Resume parsed — review and save your profile.')
  }

  const onSubmit = async (data: ProfileForm) => {
    setSaving(true)
    try {
      const skillGroups = (data.skills ?? '')
        .split('\n')
        .filter(Boolean)
        .map((line) => {
          const [cat, ...rest] = line.split(':')
          return { category: cat.trim(), items: rest.join(':').split(',').map((s) => s.trim()).filter(Boolean) }
        })

      const payload = { ...data, skills: skillGroups }
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const e = await res.json()
        toast.error(e.error ?? 'Save failed')
        return
      }

      toast.success('Profile saved.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        {[1, 2, 3].map((i) => <div key={i} className="h-24 bg-gray-800 rounded-xl" />)}
      </div>
    )
  }

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-white">Your Profile</h1>
        <p className="text-gray-400 mt-1 text-sm">Upload your resume to auto-fill, then review and save.</p>
      </div>

      <UploadZone onParsed={onParsed} />

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Basic Info */}
        <Section title="Basic Info" defaultOpen>
          <div className="grid grid-cols-2 gap-4">
            <Input label="Full Name" error={errors.fullName?.message} {...register('fullName')} />
            <Input label="Email" type="email" error={errors.email?.message} {...register('email')} />
            <Input label="Phone" {...register('phone')} />
            <Input label="Location" placeholder="San Francisco, CA" {...register('location')} />
            <Input label="LinkedIn URL" placeholder="https://linkedin.com/in/..." {...register('linkedIn')} />
            <Input label="GitHub URL" placeholder="https://github.com/..." {...register('github')} />
            <Input label="Portfolio URL" placeholder="https://..." {...register('portfolio')} />
          </div>
          <Textarea label="Summary (optional)" rows={3} {...register('summary')} />
        </Section>

        {/* Education */}
        <Section title={`Education (${eduFields.length})`}>
          {eduFields.map((field, i) => (
            <div key={field.id} className="bg-gray-800/50 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-400">Entry {i + 1}</p>
                <button type="button" onClick={() => removeEdu(i)} className="text-red-400 hover:text-red-300">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input label="Institution" {...register(`education.${i}.institution`)} />
                <Input label="Degree" {...register(`education.${i}.degree`)} />
                <Input label="Field / Major" {...register(`education.${i}.field`)} />
                <Input label="GPA" {...register(`education.${i}.gpa`)} />
                <Input label="Start" placeholder="Aug 2022" {...register(`education.${i}.startDate`)} />
                <Input label="End / Expected" placeholder="May 2026" {...register(`education.${i}.endDate`)} />
              </div>
            </div>
          ))}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => appendEdu({ institution: '', degree: '', field: '', gpa: '', startDate: '', endDate: '', location: '', relevant: [] })}
          >
            <Plus className="w-3 h-3 mr-1" /> Add Education
          </Button>
        </Section>

        {/* Experience */}
        <Section title={`Experience (${expFields.length})`}>
          {expFields.map((field, i) => (
            <div key={field.id} className="bg-gray-800/50 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-400">Entry {i + 1}</p>
                <button type="button" onClick={() => removeExp(i)} className="text-red-400 hover:text-red-300">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input label="Company" {...register(`experience.${i}.company`)} />
                <Input label="Role / Title" {...register(`experience.${i}.role`)} />
                <Input label="Start" placeholder="Jun 2023" {...register(`experience.${i}.startDate`)} />
                <Input label="End" placeholder="Aug 2023 or Present" {...register(`experience.${i}.endDate`)} />
                <Input label="Location" {...register(`experience.${i}.location`)} />
              </div>
              <BulletsField
                control={control}
                name={`experience.${i}.bullets`}
                label="Bullet points"
              />
            </div>
          ))}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => appendExp({ company: '', role: '', startDate: '', endDate: '', location: '', bullets: [''] })}
          >
            <Plus className="w-3 h-3 mr-1" /> Add Experience
          </Button>
        </Section>

        {/* Projects */}
        <Section title={`Projects (${projFields.length})`}>
          {projFields.map((field, i) => (
            <div key={field.id} className="bg-gray-800/50 rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-400">Project {i + 1}</p>
                <button type="button" onClick={() => removeProj(i)} className="text-red-400 hover:text-red-300">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input label="Name" {...register(`projects.${i}.name`)} />
                <Input label="URL (optional)" {...register(`projects.${i}.url`)} />
              </div>
              <Input label="Technologies (comma-separated)" placeholder="React, TypeScript, Prisma" {...register(`projects.${i}.tech.0`)} />
              <BulletsField control={control} name={`projects.${i}.bullets`} label="Bullet points" />
            </div>
          ))}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => appendProj({ name: '', description: '', tech: [], url: '', bullets: [''] })}
          >
            <Plus className="w-3 h-3 mr-1" /> Add Project
          </Button>
        </Section>

        {/* Skills */}
        <Section title="Skills">
          <Textarea
            label="Skills (one category per line: Language: Python, TypeScript)"
            rows={5}
            placeholder={"Languages: Python, TypeScript\nFrameworks: React, Next.js\nTools: Git, Docker"}
            hint="Format: Category: item1, item2"
            {...register('skills')}
          />
        </Section>

        <div className="sticky bottom-4 flex justify-end">
          <Button type="submit" loading={saving} size="lg">
            <Save className="w-4 h-4 mr-2" />
            Save Profile
          </Button>
        </div>
      </form>
    </div>
  )
}

function BulletsField({ control, name, label }: { control: any; name: any; label: string }) {
  const { fields, append, remove } = useFieldArray({ control, name })

  return (
    <div className="space-y-2">
      <label className="text-xs font-medium text-gray-400">{label}</label>
      {fields.map((f, i) => (
        <div key={f.id} className="flex gap-2">
          <Controller
            control={control}
            name={`${name}.${i}`}
            render={({ field }) => (
              <input
                {...field}
                className="flex-1 bg-gray-900 border border-gray-700 rounded-lg px-3 py-1.5 text-sm text-gray-200 focus:outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                placeholder="Bullet point..."
              />
            )}
          />
          <button type="button" onClick={() => remove(i)} className="text-gray-600 hover:text-red-400 transition">
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => append('')}
        className="text-xs text-brand-400 hover:text-brand-300 flex items-center gap-1"
      >
        <Plus className="w-3 h-3" /> Add bullet
      </button>
    </div>
  )
}
