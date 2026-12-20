import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { formatDateRange } from '@/features/candidate/format'
import type { ProfileResponse } from '@/features/candidate/types'

/** Read-only staff view of a candidate profile. Contact fields (phone,
 *  location, links, preferences) are intentionally never rendered here:
 *  the detail endpoint nulls them for recruiters/admins, and list data
 *  is redacted server-side — this component stays safe either way. */
export function StaffCandidateProfile({ profile }: { profile: ProfileResponse }) {
  const skills = profile.skills ?? []
  const languages = profile.languages ?? []
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{profile.fullName ?? 'Candidate'}</CardTitle>
          <CardDescription>
            {[profile.professionalTitle, profile.yearsExperience != null ? `${profile.yearsExperience} yrs experience` : null]
              .filter(Boolean)
              .join(' · ') || 'Professional profile'}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {profile.summary ? <p className="text-sm whitespace-pre-wrap text-muted-foreground">{profile.summary}</p> : null}
          <div className="flex flex-wrap gap-1.5">
            {profile.profileCompletion != null ? (
              <Badge variant="outline">Profile {profile.profileCompletion}% complete</Badge>
            ) : null}
            {skills.slice(0, 12).map((skill) => (
              <Badge key={skill.id} variant="secondary">
                {skill.skill}
                {skill.level ? ` · ${skill.level}` : ''}
              </Badge>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Contact details, location and profile links are hidden from recruiters by the platform.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Experience</CardTitle>
        </CardHeader>
        <CardContent>
          {(profile.experiences ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No experience listed.</p>
          ) : (
            <ul className="flex flex-col divide-y">
              {(profile.experiences ?? []).map((exp) => (
                <li key={exp.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="font-medium">{exp.position ?? 'Role'}</p>
                  <p className="text-sm text-muted-foreground">
                    {[exp.company, formatDateRange(exp.startDate, exp.endDate, exp.current ?? false)]
                      .filter(Boolean)
                      .join(' · ') || null}
                  </p>
                  {exp.description ? (
                    <p className="mt-1 text-sm whitespace-pre-wrap text-muted-foreground">{exp.description}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Education</CardTitle>
        </CardHeader>
        <CardContent>
          {(profile.educations ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">No education listed.</p>
          ) : (
            <ul className="flex flex-col divide-y">
              {(profile.educations ?? []).map((edu) => (
                <li key={edu.id} className="py-3 first:pt-0 last:pb-0">
                  <p className="font-medium">{edu.school ?? 'School'}</p>
                  <p className="text-sm text-muted-foreground">
                    {[edu.degree, edu.field, formatDateRange(edu.startDate, edu.endDate)].filter(Boolean).join(' · ') ||
                      null}
                  </p>
                  {edu.description ? (
                    <p className="mt-1 text-sm whitespace-pre-wrap text-muted-foreground">{edu.description}</p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-6 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Languages</CardTitle>
          </CardHeader>
          <CardContent>
            {languages.length === 0 ? (
              <p className="text-sm text-muted-foreground">None listed.</p>
            ) : (
              <ul className="flex flex-col gap-1.5 text-sm text-muted-foreground">
                {languages.map((lang) => (
                  <li key={lang.id}>
                    {lang.language}
                    {lang.proficiency ? <span> — {lang.proficiency}</span> : null}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Certifications</CardTitle>
          </CardHeader>
          <CardContent>
            {(profile.certifications ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">None listed.</p>
            ) : (
              <ul className="flex flex-col gap-1.5 text-sm text-muted-foreground">
                {(profile.certifications ?? []).map((cert) => (
                  <li key={cert.id}>
                    {cert.name}
                    {cert.issuer ? <span> — {cert.issuer}</span> : null}
                    {cert.issueYear ? <span> ({cert.issueYear})</span> : null}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
