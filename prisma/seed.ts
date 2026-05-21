import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database...')

  // Demo user
  const hashed = await bcrypt.hash('demo1234', 12)
  const user = await prisma.user.upsert({
    where: { email: 'demo@applypilot.dev' },
    update: {},
    create: {
      email: 'demo@applypilot.dev',
      name: 'Alex Demo',
      hashedPassword: hashed,
    },
  })

  // Demo profile
  await prisma.userProfile.upsert({
    where: { userId: user.id },
    update: {},
    create: {
      userId: user.id,
      name: 'Alex Demo',
      email: 'demo@applypilot.dev',
      phone: '(555) 123-4567',
      linkedIn: 'https://linkedin.com/in/alexdemo',
      github: 'https://github.com/alexdemo',
      workAuthorization: 'US Citizen',
      sponsorshipNeeded: false,
      education: [
        {
          institution: 'State University',
          degree: 'Bachelor of Science',
          field: 'Computer Science',
          gpa: '3.8',
          startDate: 'Aug 2021',
          endDate: 'May 2025',
          relevant_coursework: ['Data Structures', 'Machine Learning', 'Databases'],
        },
      ],
      experience: [
        {
          company: 'TechCorp Inc.',
          title: 'Software Engineering Intern',
          startDate: 'Jun 2024',
          endDate: 'Aug 2024',
          location: 'San Francisco, CA',
          bullets: [
            'Built REST APIs with FastAPI reducing response time by 40%',
            'Automated CI/CD pipeline with GitHub Actions, cutting deploy time from 20 min to 4 min',
            'Collaborated with 3-person team to ship feature used by 10K daily active users',
          ],
        },
      ],
      projects: [
        {
          name: 'ML Price Predictor',
          tech: ['Python', 'scikit-learn', 'Flask', 'React'],
          startDate: 'Jan 2024',
          endDate: 'Mar 2024',
          url: 'https://github.com/alexdemo/ml-price',
          bullets: [
            'Trained gradient boosting model on 100K rows achieving 92% accuracy',
            'Deployed as REST API serving 500+ predictions/day',
          ],
        },
      ],
      skills: [
        { category: 'Languages', items: ['Python', 'TypeScript', 'SQL', 'Java'] },
        { category: 'Frameworks', items: ['React', 'Next.js', 'FastAPI', 'Node.js'] },
        { category: 'Tools', items: ['Git', 'Docker', 'PostgreSQL', 'Redis'] },
        { category: 'Concepts', items: ['REST APIs', 'Machine Learning', 'Agile/Scrum'] },
      ],
    },
  })

  // Demo job postings
  const jobSearch = await prisma.jobSearch.create({
    data: {
      userId: user.id,
      query: 'Software Engineer Intern',
      filters: { location: 'Remote', jobType: 'internship' },
    },
  })

  const job1 = await prisma.jobPosting.create({
    data: {
      userId: user.id,
      jobSearchId: jobSearch.id,
      title: 'Software Engineer Intern',
      company: 'Stripe',
      location: 'Remote, US',
      locationType: 'remote',
      jobType: 'internship',
      description:
        'Join Stripe as a SWE Intern. Work on payment infrastructure. Required: Python or TypeScript, strong CS fundamentals, experience with APIs. Preferred: distributed systems knowledge, SQL.',
      requiredSkills: ['Python', 'TypeScript', 'REST APIs', 'SQL'],
      preferredSkills: ['Distributed Systems', 'Kubernetes', 'Go'],
      qualifications: ['Currently pursuing CS or related degree', 'Strong problem-solving skills'],
      applicationUrl: 'https://stripe.com/jobs',
      source: 'manual',
      matchScore: 87,
    },
  })

  await prisma.application.create({
    data: {
      userId: user.id,
      jobPostingId: job1.id,
      status: 'RESUME_GENERATED',
    },
  })

  const job2 = await prisma.jobPosting.create({
    data: {
      userId: user.id,
      jobSearchId: jobSearch.id,
      title: 'Data Analyst Intern',
      company: 'Airbnb',
      location: 'San Francisco, CA',
      locationType: 'hybrid',
      jobType: 'internship',
      description:
        'Airbnb Data Analytics team is hiring interns. Work with large datasets, build dashboards, run A/B tests. Required: SQL, Python, data visualization. Preferred: Tableau, statistics.',
      requiredSkills: ['SQL', 'Python', 'Data Visualization'],
      preferredSkills: ['Tableau', 'Statistics', 'Spark'],
      qualifications: ['Pursuing Statistics, CS, or related degree'],
      applicationUrl: 'https://careers.airbnb.com',
      source: 'manual',
      matchScore: 74,
    },
  })

  await prisma.application.create({
    data: {
      userId: user.id,
      jobPostingId: job2.id,
      status: 'FOUND',
    },
  })

  console.log(`✓ Seeded user: ${user.email} (password: demo1234)`)
  console.log(`✓ Seeded ${2} job postings`)
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
