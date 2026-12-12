/**
 * Curated course list (Department Electives, Institute Electives, and SoftCore tracks)
 * with normalized course codes for filtering in CoursesView.
 */
export type CourseListEntry = {
  code: string;
  name: string;
  role: string;
  area: string;
};

const RAW_ENTRIES: [string, string, string, string][] = [
  ["DS 601", "Learning and Inference in High Dimensions", "Department Elective", "AI/ML"],
  ["DS 602", "Mathematics for Deep Learning", "Department Elective", "Mathematics"],
  ["DS 603", "Robust Machine Learning", "Department Elective", "AI/ML"],
  ["DS 604", "Mathematics for Machine Learning: Optimization and Linear Algebra", "Department Elective", "Mathematics"],
  ["DS 605", "Large-scale Distributed Optimization and Learning", "Department Elective", "Mathematics"],
  ["DS 606", "Advances in Safety-critical Machine Learning", "Department Elective", "Application"],
  ["DS 607", "Optimization in Data Science", "Department Elective", "Mathematics"],
  ["DS 608", "Advanced Topics in Optimization and Machine Learning", "Department Elective", "Optimization"],
  ["CS 405", "Game Theory and Algorithmic Mechanism Design", "Department Elective", "AI/ML"],
  ["CS 601", "Algorithms and Complexity", "Department Elective", "AI/ML"],
  ["CS 747", "Foundations of Intelligent and Learning Agents", "Department Elective", "AI/ML"],
  ["CS 748", "Advances in Intelligent and Learning Agents", "Department Elective", "AI/ML"],
  ["CS 768", "Learning with Graphs", "Department Elective", "AI/ML"],
  ["CS 769", "Optimization in Machine Learning", "Department Elective", "AI/ML"],
  ["CS 781", "Formal Methods in ML", "Department Elective", "AI/ML"],
  ["EE 782", "Advanced Topics in Machine Learning", "Department Elective", "AI/ML"],
  ["EE 6106", "Online Learning and Optimisation", "Department Elective", "AI/ML"],
  ["GNR 638", "Machine Learning for Remote Sensing - II", "Department Elective", "AI/ML"],
  ["IE 613", "Online Learning", "Department Elective", "AI/ML"],
  ["IE 620", "Reinforcement Learning Algorithms", "Department Elective", "AI/ML"],
  ["IE 643", "Deep Learning - Theory and Practice", "Department Elective", "AI/ML"],
  ["IE 663", "Advanced Topics in Deep Learning", "Department Elective", "AI/ML"],
  ["IE 683", "Topics in Learning Algorithms", "Department Elective", "AI/ML"],
  ["IE 708", "Markov Decision Processes", "Department Elective", "AI/ML"],
  ["SC 652", "Statistical Learning and Sequential Prediction", "Department Elective", "AI/ML"],
  ["CL 650", "Process Monitoring and Fault Diagnosis", "Department Elective", "Application"],
  ["CL 688", "Artificial Intelligence in Process Engineering", "Department Elective", "Application"],
  ["CL 712", "Process Data Analysis and Design of Experiments", "Department Elective", "Application"],
  ["CS 626", "Speech and Natural Language Processing and the Web", "Department Elective", "Application"],
  ["CS 663", "Fundamentals of Digital Image Processing", "Department Elective", "Application"],
  ["CS 728", "Organization of Web Information", "Department Elective", "Application"],
  ["CS 736", "Medical Image Computing", "Department Elective", "Application"],
  ["CS 753", "Automatic Speech Recognition", "Department Elective", "Application"],
  ["CS 754", "Advanced Image Processing", "Department Elective", "Application"],
  ["CS 763", "Computer Vision", "Department Elective", "Application"],
  ["CS 772", "Deep Learning for Natural Language Processing", "Department Elective", "Application"],
  ["CS 775", "Advanced Computer Graphics", "Department Elective", "Application"],
  ["DH 302", "Introduction to Public Health Informatics", "Department Elective", "Application"],
  ["DH 602", "Machine Learning and Statistical Methods in Healthcare", "Department Elective", "Application"],
  ["EE 610", "Image Processing", "Department Elective", "Application"],
  ["EE 678", "Wavelets", "Department Elective", "Application"],
  ["EE 679", "Speech Processing", "Department Elective", "Application"],
  ["EE 779", "Advanced Topics in Signal Processing", "Department Elective", "Application"],
  ["GNR 602", "Advanced Methods in Satellite Image Processing", "Department Elective", "Application"],
  ["GNR 650", "Advanced topics in deep learning for image analysis", "Department Elective", "Application"],
  ["ME 604", "Robotics", "Department Elective", "Application"],
  ["ME 781", "Statistical Machine Learning and Data Mining", "Department Elective", "Application"],
  ["PS 632", "Contemporary Issues in Data Policy and Management", "Department Elective", "Application"],
  ["PS 643", "Introduction to AI, Data, and Policy", "Department Elective", "Application"],
  ["SI 515", "Statistical Techniques in Data Mining", "Department Elective", "Application"],
  ["SI 528", "Biostatistics", "Department Elective", "Application"],
  ["SI 536", "Analysis of multi-type and big data", "Department Elective", "Application"],
  ["SOM 723", "Quantitative and Algorithmic Trading", "Department Elective", "Application"],
  ["CS 6001", "Game Theory and Algorithmic Mechanism Design", "Department Elective", "Mathematics"],
  ["EE 636", "Matrix Computations", "Department Elective", "Mathematics"],
  ["EE 710", "Large Sparse Matrix Computations", "Department Elective", "Mathematics"],
  ["EE 734", "Advanced Probability and Random Processes for Engineers", "Department Elective", "Mathematics"],
  ["EE 761", "Advanced Concentration Inequalities", "Department Elective", "Mathematics"],
  ["IE 601", "Optimization Techniques", "Department Elective", "Mathematics"],
  ["IE 605", "Engineering Statistics", "Department Elective", "Mathematics"],
  ["IE 622", "Probability and Stochastic Processes II", "Department Elective", "Mathematics"],
  ["ME 794", "Statistical Design of Experiments", "Department Elective", "Mathematics"],
  ["SC 646", "Distributed optimization and ML", "Department Elective", "Mathematics"],
  ["SC 653", "Optimisation for Large Scale Machine Learning", "Department Elective", "Mathematics"],
  ["SC 654", "Social Learning and Herding", "Department Elective", "Mathematics"],
  ["SI 402", "Statistical Inference", "Department Elective", "Mathematics"],
  ["SI 422", "Regression Analysis", "Department Elective", "Mathematics"],
  ["SI 424", "Statistical Inference", "Department Elective", "Mathematics"],
  ["SI 509", "Time Series Analysis", "Department Elective", "Mathematics"],
  ["SI 514", "Statistical modelling", "Department Elective", "Mathematics"],
  ["SC 631", "Games and Information", "Department Elective", "Mathematics"],
  ["CS 6106", "Statistical Learning Theory", "Department Elective", "Mathematics"],
  ["CS 767", "Theoretical Machine Learning", "Department Elective", "AI/ML"],
  ["CS 6007", "Multi-Agent Machine Learning", "Department Elective", "AI/ML"],
  ["PS 661", "Data Science for Policy Studies", "Institute Elective", ""],
  ["CS 725", "Foundations of Machine Learning", "SoftCore", "AI/ML Core"],
  ["CS 726", "Advanced Machine Learning => Probabilistic Foundations of AI", "SoftCore", "AI/ML Core"],
  ["CS 791", "Probabilistic Foundations of AI (formerly CS 726)", "SoftCore", "AI/ML Core"],
  ["EE 769", "Introduction to Machine Learning", "SoftCore", "AI/ML Core"],
  ["GNR 652", "Introduction to Machine Learning (GNR 652)", "SoftCore", "AI/ML Core"],
  ["CS 631", "Implementation Techniques for Relational Database Systems", "SoftCore", "Computing"],
  ["CS 632", "Advanced Database Management Systems", "SoftCore", "Computing"],
  ["CS 635", "Information Retrieval & Mining for Hypertext & the Web", "SoftCore", "Computing"],
  ["CS 6106", "Indexing and Retrieving Text and Graphs", "SoftCore", "Computing"],
  ["EE 635", "Applied Linear Algebra", "SoftCore", "Linear Algebra"],
  ["IE 614", "Linear Systems", "SoftCore", "Linear Algebra"],
  ["SC 625", "Systems Theory", "SoftCore", "Linear Algebra"],
  ["CL 603", "Optimization", "SoftCore", "Optimization"],
  ["CS 709", "Convex Optimization", "SoftCore", "Optimization"],
  ["EE 659", "A First Course in Optimization", "SoftCore", "Optimization"],
  ["EE 736", "Introduction to Stochastic Optimization", "SoftCore", "Optimization"],
  ["IE 501", "Optimization Models", "SoftCore", "Optimization"],
  ["IE 609", "Mathematical Optimisation Techniques", "SoftCore", "Optimization"],
  ["IE 716", "Integer Programming: Theory and Computations", "SoftCore", "Optimization"],
  ["IE 804", "Convex Analysis", "SoftCore", "Optimization"],
  ["SC 607", "Optimization", "SoftCore", "Optimization"],
  ["SI 416", "Optimization", "SoftCore", "Optimization"],
  ["BB 621", "Biostatistics", "SoftCore", "Probability & Statistics"],
  ["CL 672", "Applied Multivariate Statistics in Chemical Engineering", "SoftCore", "Probability & Statistics"],
  ["EE 325", "Probability and Random Processes", "SoftCore", "Probability & Statistics"],
  ["EE 601", "Statistical Signal Analysis", "SoftCore", "Probability & Statistics"],
  ["IE 621", "Probability and Stochastic Processes I", "SoftCore", "Probability & Statistics"],
  ["SC 629", "Introduction to Probability and Random Processes", "SoftCore", "Probability & Statistics"],
  ["CS 794", "Systems for Machine Learning", "", "Computing"],
  ["CS 6103", "Human-Centered AI: From Learning Models to Responsible Systems", "Department Elective", ""],
];

export const COURSE_LIST: CourseListEntry[] = RAW_ENTRIES.map(([code, name, role, area]) => ({
  code,
  name,
  role,
  area,
}));

export const normCourseCode = (code: string) => code.replace(/\s+/g, "").toUpperCase();

export const COURSE_LIST_BY_CODE = (() => {
  const m = new Map<string, CourseListEntry[]>();
  for (const e of COURSE_LIST) {
    const k = normCourseCode(e.code);
    m.set(k, [...(m.get(k) ?? []), e]);
  }
  return m;
})();

export const LIST_ROLES = [...new Set(COURSE_LIST.map((e) => e.role).filter(Boolean))].sort();
export const LIST_AREAS = [...new Set(COURSE_LIST.map((e) => e.area).filter(Boolean))].sort();

export function matchesCourseList(code: string, listFilter: string, customCodes: Set<string>): boolean {
  if (!listFilter) return true;
  const k = normCourseCode(code);
  if (listFilter === "custom") return customCodes.size === 0 || customCodes.has(k);
  const entries = COURSE_LIST_BY_CODE.get(k);
  if (!entries?.length) return false;
  if (listFilter === "all") return true;
  if (listFilter.startsWith("role:")) return entries.some((e) => e.role === listFilter.slice(5));
  if (listFilter.startsWith("area:")) return entries.some((e) => e.area === listFilter.slice(5));
  return true;
}

export function courseListTags(code: string, listFilter: string): string[] {
  const entries = COURSE_LIST_BY_CODE.get(normCourseCode(code)) ?? [];
  const filtered = listFilter.startsWith("role:")
    ? entries.filter((e) => e.role === listFilter.slice(5))
    : listFilter.startsWith("area:")
      ? entries.filter((e) => e.area === listFilter.slice(5))
      : entries;
  return [...new Set(filtered.map((e) => [e.role, e.area].filter(Boolean).join(" · ")).filter(Boolean))];
}
