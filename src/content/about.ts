const post = (id: string) => `https://www.linkedin.com/posts/aashwat-singh_${id}`;

/** Highlights from LinkedIn, newest first. Each one links to the post it comes from, where there is one. */
export const highlights = [
  { when: 'Nov 2026', title: 'Led a HackUTD team of four', text: 'We took WalkThru from a design document to a working build in 36 hours.', href: post('most-hackathon-projects-die-on-sunday-afternoon-activity-7527546503268130816-xEeh') },
  { when: 'Jan 2026', title: 'Transferred to UT Dallas', text: 'I moved from Texas Tech to finish a computer science degree in Richardson.', href: post('im-happy-to-share-that-ive-transferred-activity-7416549221878759424-Tpn6') },
  { when: 'Nov 2025', title: 'Finished a research paper', text: '"Rekt", on secure blockchain transactions. I wrote mainly about the technology underneath.', href: post('this-week-and-my-research-team-finished-our-activity-7400009147993317376-xLAq') },
  { when: 'Oct 2025', title: 'Became a research lead', text: 'At the Web3 Acceleration Association, where I had helped start the research team.', href: post('im-proud-to-announce-that-i-have-become-activity-7385067321872134144-IUzm') },
  { when: 'Sep 2025', title: 'Won at HackWesTX VI', text: 'Best Hack for Beginners, for Wash Buddy, an app that helps people do their laundry.', href: post('last-week-me-and-my-team-won-hackwesttx-for-activity-7375606592739733505-Gl8L') },
  { when: 'Sep 2025', title: 'Earned a UR2PhD certificate', text: "The Computing Research Association's course for undergraduates starting out in research.", href: post('im-happy-to-share-that-ive-obtained-a-new-activity-7371976078397120512-ZDMA') },
];

export const quote = {
  text: "Agents are good at writing code that works, but it's your job as the developer to make sure that code is secure.",
  when: 'LinkedIn, January 2026',
  href: post('the-age-of-agents-is-here-with-all-the-layoffs-activity-7420667738513379328-B-ed'),
};

export const writing = [
  { when: 'Sep 2026', title: 'Would you use a chainsaw to cut a sandwich?', text: 'On picking the smallest AI model that can do the job.', href: post('would-you-use-a-chainsaw-to-cut-a-sandwich-activity-7509068250400423936-upq2') },
  { when: 'Apr 2026', title: 'Network is networth', text: 'On what college is still for.', href: post('network-is-networth-nowadays-more-people-activity-7444934894713208832-ZqOv') },
  { when: 'Jan 2026', title: 'The Age of Agents is here', text: 'On what a developer still has to know.', href: post('the-age-of-agents-is-here-with-all-the-layoffs-activity-7420667738513379328-B-ed') },
];

/** Work and research, newest first. The resume has the one-page version. */
export const roles = [
  { when: 'Sep 2026 to now', title: 'AI in Medicine at UT Dallas', role: 'Student Researcher', text: 'Designed Project Wall-E, an AI triage proposal for primary care, for the AI in Medicine case competition.' },
  { when: 'Jan to Mar 2026', title: 'Outamation', role: 'AI/Computer Vision Extern', text: 'Built a Python pipeline that extracts fields from mortgage loan PDFs, reaching 95% accuracy and cutting manual review time by 75%.' },
  { when: 'Jul to Aug 2025', title: 'Computing Research Association', role: 'AI/ML Research Trainee', text: 'Fine-tuned PyTorch models on noisy scans, reducing character error rate by 18%.' },
  { when: 'Jan to Dec 2025', title: 'Web3 Acceleration Association', role: 'Researcher, then research lead', text: "Directed a student team's security analysis of more than 100 on-chain transactions, and presented a paper on it." },
  { when: 'Until May 2028', title: 'The University of Texas at Dallas', role: 'B.S. Computer Science', text: 'Data structures and algorithms, software engineering, programming paradigms, computer architecture and discrete math.' },
];
