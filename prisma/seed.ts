import { PrismaClient, SkillCategory } from '@prisma/client';

const prisma = new PrismaClient();

const UNIVERSITIES = [
  {
    name: 'Massachusetts Institute of Technology',
    shortName: 'MIT',
    domain: 'mit.edu',
    countryCode: 'US',
    city: 'Cambridge',
    verifiedPartner: true,
    departments: [
      { code: 'EECS', name: 'Electrical Engineering and Computer Science' },
      { code: 'MATH', name: 'Mathematics' },
      { code: 'MECH', name: 'Mechanical Engineering' },
    ],
  },
  {
    name: 'Stanford University',
    shortName: 'Stanford',
    domain: 'stanford.edu',
    countryCode: 'US',
    city: 'Stanford',
    verifiedPartner: true,
    departments: [
      { code: 'CS', name: 'Computer Science' },
      { code: 'EE', name: 'Electrical Engineering' },
      { code: 'DESIGN', name: 'Design & Product Realization' },
    ],
  },
  {
    name: 'Indian Institute of Technology Delhi',
    shortName: 'IIT Delhi',
    domain: 'iitd.ac.in',
    countryCode: 'IN',
    city: 'New Delhi',
    verifiedPartner: true,
    departments: [
      { code: 'CSE', name: 'Computer Science and Engineering' },
      { code: 'EE', name: 'Electrical Engineering' },
      { code: 'MTH', name: 'Mathematics and Computing' },
    ],
  },
  {
    name: 'Indian Institute of Technology Bombay',
    shortName: 'IIT Bombay',
    domain: 'iitb.ac.in',
    countryCode: 'IN',
    city: 'Mumbai',
    verifiedPartner: true,
    departments: [
      { code: 'CSE', name: 'Computer Science and Engineering' },
      { code: 'EE', name: 'Electrical Engineering' },
      { code: 'IDC', name: 'Industrial Design Centre' },
    ],
  },
  {
    name: 'University of Waterloo',
    shortName: 'Waterloo',
    domain: 'uwaterloo.ca',
    countryCode: 'CA',
    city: 'Waterloo',
    verifiedPartner: true,
    departments: [
      { code: 'CS', name: 'David R. Cheriton School of Computer Science' },
      { code: 'ECE', name: 'Electrical and Computer Engineering' },
    ],
  },
  {
    name: 'University of Oxford',
    shortName: 'Oxford',
    domain: 'ox.ac.uk',
    countryCode: 'GB',
    city: 'Oxford',
    verifiedPartner: true,
    departments: [
      { code: 'CS', name: 'Department of Computer Science' },
      { code: 'ENG', name: 'Department of Engineering Science' },
    ],
  },
  {
    name: 'National University of Singapore',
    shortName: 'NUS',
    domain: 'nus.edu.sg',
    countryCode: 'SG',
    city: 'Singapore',
    verifiedPartner: true,
    departments: [
      { code: 'SOC', name: 'School of Computing' },
      { code: 'CDE', name: 'College of Design and Engineering' },
    ],
  },
  {
    name: 'Independent / Other University',
    shortName: 'Independent',
    domain: 'uni-verse.campus',
    countryCode: 'GL',
    city: 'Global',
    verifiedPartner: false,
    departments: [
      { code: 'CS', name: 'Computer Science & Software' },
      { code: 'ENG', name: 'Engineering & Hardware' },
      { code: 'SCI', name: 'Natural & Applied Sciences' },
      { code: 'DES', name: 'Design & Arts' },
      { code: 'BUS', name: 'Business & Economics' },
    ],
  },
];

const SKILLS: { name: string; slug: string; category: SkillCategory }[] = [
  { name: 'TypeScript', slug: 'typescript', category: 'language' },
  { name: 'Python', slug: 'python', category: 'language' },
  { name: 'Rust', slug: 'rust', category: 'language' },
  { name: 'C++', slug: 'cpp', category: 'language' },
  { name: 'Java', slug: 'java', category: 'language' },
  { name: 'Go', slug: 'go', category: 'language' },
  { name: 'Next.js', slug: 'nextjs', category: 'framework' },
  { name: 'React', slug: 'react', category: 'framework' },
  { name: 'PyTorch', slug: 'pytorch', category: 'framework' },
  { name: 'Node.js', slug: 'nodejs', category: 'framework' },
  { name: 'PostgreSQL', slug: 'postgresql', category: 'engineering' },
  { name: 'Docker', slug: 'docker', category: 'engineering' },
  { name: 'Distributed Systems', slug: 'distributed-systems', category: 'engineering' },
  { name: 'Analog Electronics', slug: 'analog-electronics', category: 'engineering' },
  { name: 'Control Systems', slug: 'control-systems', category: 'engineering' },
  { name: 'Machine Learning', slug: 'machine-learning', category: 'science' },
  { name: 'Computer Vision', slug: 'computer-vision', category: 'science' },
  { name: 'Linear Algebra', slug: 'linear-algebra', category: 'science' },
  { name: 'Calculus', slug: 'calculus', category: 'science' },
  { name: 'UI/UX Design', slug: 'ui-ux-design', category: 'design' },
  { name: 'Figma', slug: 'figma', category: 'design' },
  { name: 'Technical Writing', slug: 'technical-writing', category: 'soft_skill' },
  { name: 'Team Leadership', slug: 'team-leadership', category: 'soft_skill' },
];

async function main() {
  for (const uni of UNIVERSITIES) {
    const upsertedUni = await prisma.university.upsert({
      where: { domain: uni.domain },
      update: {
        name: uni.name,
        shortName: uni.shortName,
        countryCode: uni.countryCode,
        city: uni.city,
        verifiedPartner: uni.verifiedPartner,
      },
      create: {
        name: uni.name,
        shortName: uni.shortName,
        domain: uni.domain,
        countryCode: uni.countryCode,
        city: uni.city,
        verifiedPartner: uni.verifiedPartner,
      },
    });

    for (const dept of uni.departments) {
      await prisma.department.upsert({
        where: {
          universityId_code: {
            universityId: upsertedUni.id,
            code: dept.code,
          },
        },
        update: { name: dept.name },
        create: {
          universityId: upsertedUni.id,
          code: dept.code,
          name: dept.name,
        },
      });
    }
  }

  for (const skill of SKILLS) {
    await prisma.skill.upsert({
      where: { slug: skill.slug },
      update: { name: skill.name, category: skill.category },
      create: skill,
    });
  }

  console.log(`Seeded ${UNIVERSITIES.length} universities and ${SKILLS.length} canonical skills.`);
}

main()
  .catch((err) => {
    console.error('Error seeding database:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
