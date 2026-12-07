// List lessons in the course's teaching order. Keep titles free of numbering.
export const courseSequence = [
  {id: 'foundations', title: 'Foundations', lessons: [
    {href: 'practice.html', title: 'Equally likely outcomes', topic: 'equally-likely-outcomes'},
    {href: 'review.html', title: 'Mixed review', topic: 'mixed-review'},
  ]},
];

export const courseNavigation = {
  course: 'Course', base: '/COURSE-XXX/', brand: 'Course / Learning Lab',
  source: 'https://github.com/RHHanson-UMD/COURSE-XXX',
  primary: [
    {label: 'Topics', href: 'index.html#topics'},
    {label: 'Study guide', href: 'study-guide.html'},
    {label: 'Resources', href: 'resources.html'},
    {label: 'Search', href: 'search.html'},
  ],
  tools: [
    {label: 'Mixed review', href: 'review.html'},
    {label: 'Reference sheet', href: 'reference.html'},
    {label: 'Mastery checks', href: 'mastery.html'},
  ],
};
